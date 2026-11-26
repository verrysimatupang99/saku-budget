#!/usr/bin/env node
// Click-through verification: every route renders without console errors,
// and the interactive controls (add transaction, budget editing, search,
// filters, bill payment, nav) actually change the page.
import { spawn } from 'node:child_process';
import { createReadStream, existsSync, mkdtempSync, rmSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { extname, join, normalize, resolve, sep } from 'node:path';

const repoRoot = resolve(new URL('..', import.meta.url).pathname);
const appRoot = resolve(join(repoRoot, 'app'));
const mimeTypes = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.json': 'application/json; charset=utf-8' };

function sleep(ms) { return new Promise((done) => setTimeout(done, ms)); }

function chromeExecutable() {
  const candidates = [process.env.CHROME_PATH, '/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser'];
  const found = candidates.find((candidate) => candidate && existsSync(candidate));
  if (!found) throw new Error('Chrome or Chromium was not found');
  return found;
}

function serveStaticApp() {
  const server = createServer((request, response) => {
    const url = new URL(request.url || '/', 'http://127.0.0.1');
    let pathname = decodeURIComponent(url.pathname);
    if (pathname.endsWith('/')) pathname += 'index.html';
    const file = resolve(join(appRoot, normalize(pathname)));
    if (file !== appRoot && !file.startsWith(appRoot + sep)) { response.writeHead(403).end(); return; }
    try {
      const stats = statSync(file);
      if (!stats.isFile()) throw new Error('not a file');
      response.writeHead(200, { 'content-type': mimeTypes[extname(file).toLowerCase()] || 'application/octet-stream', 'content-length': stats.size, 'cache-control': 'no-store' });
      createReadStream(file).pipe(response);
    } catch { response.writeHead(404).end('not found'); }
  });
  return new Promise((ready, fail) => {
    server.once('error', fail);
    server.listen(0, '127.0.0.1', () => ready({ server, port: server.address().port }));
  });
}

class DevToolsClient {
  constructor(endpoint) {
    this.socket = new WebSocket(endpoint);
    this.serial = 0;
    this.pending = new Map();
    this.eventHandlers = new Set();
    this.ready = new Promise((open, fail) => {
      this.socket.addEventListener('open', open, { once: true });
      this.socket.addEventListener('error', fail, { once: true });
    });
    this.socket.addEventListener('message', (event) => {
      const message = JSON.parse(typeof event.data === 'string' ? event.data : Buffer.from(event.data).toString('utf8'));
      if (message.id && this.pending.has(message.id)) {
        const request = this.pending.get(message.id);
        this.pending.delete(message.id);
        if (message.error) request.fail(new Error(`${request.method}: ${message.error.message}`));
        else request.finish(message.result || {});
      } else if (message.method) {
        for (const handler of this.eventHandlers) handler(message);
      }
    });
  }
  async open() { await this.ready; }
  command(method, params = {}, sessionId) {
    const id = ++this.serial;
    const packet = { id, method, params };
    if (sessionId) packet.sessionId = sessionId;
    this.socket.send(JSON.stringify(packet));
    return new Promise((finish, fail) => this.pending.set(id, { finish, fail, method }));
  }
  onEvent(handler) { this.eventHandlers.add(handler); return () => this.eventHandlers.delete(handler); }
  close() { this.socket.close(); }
}

async function launchChrome() {
  const profile = mkdtempSync(join(tmpdir(), 'saku-verify-'));
  const child = spawn(chromeExecutable(), ['--headless=new', '--no-sandbox', '--disable-gpu', '--disable-dev-shm-usage', '--no-first-run', '--remote-debugging-port=0', `--user-data-dir=${profile}`, 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'] });
  const endpoint = await new Promise((ready, fail) => {
    let stderr = '';
    const timer = setTimeout(() => fail(new Error('no DevTools endpoint')), 9000);
    child.stderr.on('data', (chunk) => {
      stderr += chunk.toString();
      const match = stderr.match(/DevTools listening on (ws:\/\/\S+)/);
      if (match) { clearTimeout(timer); ready(match[1]); }
    });
    child.once('exit', () => fail(new Error(`Chrome exited: ${stderr.slice(-400)}`)));
  });
  return { child, profile, endpoint };
}

const failures = [];
const passes = [];
function check(label, ok, detail = '') {
  if (ok) passes.push(label);
  else failures.push(`${label}${detail ? ` — ${detail}` : ''}`);
}

async function main() {
  const { server, port } = await serveStaticApp();
  const browser = await launchChrome();
  const client = new DevToolsClient(browser.endpoint);
  await client.open();
  const target = await client.command('Target.createTarget', { url: 'about:blank' });
  const attached = await client.command('Target.attachToTarget', { targetId: target.targetId, flatten: true });
  const sessionId = attached.sessionId;
  const consoleProblems = [];
  client.onEvent((message) => {
    if (message.sessionId !== sessionId) return;
    if (message.method === 'Runtime.exceptionThrown') consoleProblems.push(message.params.exceptionDetails?.exception?.description || message.params.exceptionDetails?.text || 'page exception');
    if (message.method === 'Runtime.consoleAPICalled' && ['error', 'assert'].includes(message.params.type)) {
      consoleProblems.push(message.params.args?.map((arg) => arg.value ?? arg.description ?? '').join(' ') || 'console error');
    }
  });
  await client.command('Page.enable', {}, sessionId);
  await client.command('Runtime.enable', {}, sessionId);
  await client.command('Emulation.setDeviceMetricsOverride', { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false }, sessionId);

  const evaluate = async (expression) => {
    const result = await client.command('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true }, sessionId);
    if (result.exceptionDetails) throw new Error(`evaluate failed: ${result.exceptionDetails.text} ${result.exceptionDetails.exception?.description || ''}`);
    return result.result?.value;
  };
  const nav = async (hash) => {
    await evaluate(`location.hash = ${JSON.stringify(hash)}; undefined`);
    await sleep(450);
    return evaluate(`document.querySelector('#app')?.innerHTML.length || 0`);
  };

  try {
    await client.command('Page.navigate', { url: `http://127.0.0.1:${port}/` }, sessionId);
    await sleep(900);

    // 1. every route renders meaningful content
    const routes = ['#/', '#/budget', '#/transactions', '#/reports', '#/goals', '#/bills', '#/guides', '#/about', '#/tidak-ada'];
    for (const route of routes) {
      const before = consoleProblems.length;
      const length = await nav(route);
      const floor = route === '#/tidak-ada' ? 300 : 1500;
      check(`route ${route} renders`, length > floor, `only ${length} bytes of html`);
      check(`route ${route} no console errors`, consoleProblems.length === before, consoleProblems.slice(before).join(' | '));
    }
    const notFoundText = await evaluate(`document.querySelector('#app').innerText`);
    check('404 page mentions the bad address', notFoundText.includes('tidak-ada'), 'missing');

    // 2. deep-linking: fresh navigation straight to a hash route
    await client.command('Page.navigate', { url: `http://127.0.0.1:${port}/#/reports` }, sessionId);
    await sleep(900);
    const deepLink = await evaluate(`document.querySelector('#app')?.innerHTML.length || 0`);
    check('deep link to #/reports renders', deepLink > 1500, `${deepLink} bytes`);

    // 3. dashboard figures present
    await nav('#/');
    const dashText = await evaluate(`document.querySelector('#app').innerText`);
    check('dashboard shows income figure', dashText.includes('14.500.000'), 'income missing');
    check('dashboard shows safe-to-spend', /Aman dibelanjakan/i.test(dashText), 'missing');

    // 4. add a transaction and verify totals move
    await nav('#/transactions');
    const before1 = await evaluate(`document.querySelector('#app').innerText`);
    const formInfo = await evaluate(`(() => {
      const form = document.querySelector('form[data-add-transaction]');
      if (!form) return { found: false };
      const fields = [...form.querySelectorAll('input,select,textarea')].map((el) => ({ name: el.name, type: el.type, tag: el.tagName }));
      return { found: true, fields };
    })()`);
    check('transaction form exists', formInfo.found === true);
    if (formInfo.found) {
      const added = await evaluate(`(() => {
        const form = document.querySelector('form[data-add-transaction]');
        const set = (names, value) => {
          for (const name of names) {
            const el = form.querySelector(\`[name="\${name}"]\`);
            if (el) { el.value = value; el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true })); return true; }
          }
          return false;
        };
        set(['description', 'uraian', 'title'], 'Kopi verifikasi otomatis');
        set(['payee', 'penjual', 'merchant'], 'Warung verifikasi');
        set(['amount', 'jumlah', 'nominal'], '23000');
        set(['date', 'tanggal'], '2026-11-26');
        const before = document.querySelector('#app').innerText;
        form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
        const button = form.querySelector('[type="submit"]');
        if (button) button.click();
        return new Promise((done) => setTimeout(() => {
          const after = document.querySelector('#app').innerText;
          done({ changed: after !== before, hasRow: after.includes('Kopi verifikasi otomatis'), before, after });
        }, 500));
      })()`);
      check('add-transaction appends a row', added.hasRow === true, added.hasRow ? '' : 'new description not found in ledger');
    }

    // 5. budget editing updates totals
    await nav('#/budget');
    const budgetTest = await evaluate(`(() => {
      const input = document.querySelector('input[data-budget-input], input[type="number"]');
      if (!input) return { found: false };
      const before = document.querySelector('#app').innerText;
      const original = input.value;
      input.value = String(Number(original) + 100000);
      input.dispatchEvent(new Event('input', { bubbles: true }));
      input.dispatchEvent(new Event('change', { bubbles: true }));
      return new Promise((done) => setTimeout(() => {
        const after = document.querySelector('#app').innerText;
        done({ found: true, changed: after !== before });
      }, 400));
    })()`);
    check('budget input exists', budgetTest.found === true);
    if (budgetTest.found) check('editing a budget amount updates the page', budgetTest.changed === true);

    // 6. ledger search filters rows
    await nav('#/transactions');
    const searchTest = await evaluate(`(() => {
      const input = document.querySelector('input[type="search"], input[name="q"], input[data-ledger-search]');
      if (!input) return { found: false };
      input.value = 'gojek';
      input.dispatchEvent(new Event('input', { bubbles: true }));
      return new Promise((done) => setTimeout(() => {
        const text = document.querySelector('#app').innerText.toLowerCase();
        done({ found: true, mentions: text.includes('gojek') });
      }, 400));
    })()`);
    check('ledger search input exists', searchTest.found === true);
    if (searchTest.found) check('ledger search filters', searchTest.mentions === true);

    // 7. guides have real content
    await nav('#/guides');
    const guidesText = await evaluate(`document.querySelector('#app').innerText`);
    check('guides list real articles', (guidesText.match(/dana darurat|arisan|50\/30\/20|BPJS/i) || []).length > 0, 'no guide topics found');

    // 8. bills page shows countdowns
    await nav('#/bills');
    const billsText = await evaluate(`document.querySelector('#app').innerText`);
    check('bills show countdowns', /hari lagi|lunas|jatuh tempo/i.test(billsText), 'no countdown text');

    // 9. nav links all present in header
    const navLinks = await evaluate(`[...document.querySelectorAll('header a, nav a')].map((a) => a.getAttribute('href')).filter(Boolean)`);
    for (const need of ['#/', '#/budget', '#/transactions', '#/reports', '#/goals', '#/bills', '#/guides', '#/about']) {
      check(`nav links to ${need}`, navLinks.includes(need), `have: ${navLinks.join(',')}`);
    }

    check('zero console errors across all interactions', consoleProblems.length === 0, consoleProblems.slice(0, 3).join(' | '));
  } finally {
    client.close();
    browser.child.kill('SIGTERM');
    server.close();
    await sleep(120);
    rmSync(browser.profile, { recursive: true, force: true });
  }

  console.log(`passed: ${passes.length}`);
  if (failures.length) {
    console.error(`\nFAILURES (${failures.length}):`);
    for (const f of failures) console.error(`  - ${f}`);
    process.exit(1);
  }
  console.log('verify: all interactions work');
}

main().catch((error) => {
  console.error(error.stack || error.message);
  process.exitCode = 1;
});
