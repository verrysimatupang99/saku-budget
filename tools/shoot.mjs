import { spawn } from 'node:child_process';
import { createReadStream, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { extname, join, normalize, resolve, sep } from 'node:path';

const repoRoot = resolve(new URL('..', import.meta.url).pathname);
const appRoot = resolve(join(repoRoot, 'app'));
const shotsFile = resolve(join(repoRoot, 'shots.json'));
const outputDir = resolve(process.argv[2] || join(repoRoot, 'screenshots'));
const mimeTypes = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
};

function sleep(ms) {
  return new Promise((done) => setTimeout(done, ms));
}

function chromeExecutable() {
  const candidates = [process.env.CHROME_PATH, '/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser'];
  const found = candidates.find((candidate) => candidate && existsSync(candidate));
  if (!found) throw new Error('Chrome or Chromium was not found');
  return found;
}

function serveStaticApp() {
  const server = createServer((request, response) => {
    const url = new URL(request.url || '/', 'http://127.0.0.1');
    let pathname;
    try {
      pathname = decodeURIComponent(url.pathname);
    } catch {
      response.writeHead(400).end('bad request');
      return;
    }
    if (pathname.endsWith('/')) pathname += 'index.html';
    const file = resolve(join(appRoot, normalize(pathname)));
    if (file !== appRoot && !file.startsWith(appRoot + sep)) {
      response.writeHead(403).end('forbidden');
      return;
    }
    try {
      const stats = statSync(file);
      if (!stats.isFile()) throw new Error('not a file');
      response.writeHead(200, { 'content-type': mimeTypes[extname(file).toLowerCase()] || 'application/octet-stream', 'content-length': stats.size, 'cache-control': 'no-store' });
      createReadStream(file).pipe(response);
    } catch {
      response.writeHead(404).end('not found');
    }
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
  async open() {
    await this.ready;
  }
  command(method, params = {}, sessionId) {
    const id = ++this.serial;
    const packet = { id, method, params };
    if (sessionId) packet.sessionId = sessionId;
    this.socket.send(JSON.stringify(packet));
    return new Promise((finish, fail) => this.pending.set(id, { finish, fail, method }));
  }
  onEvent(handler) {
    this.eventHandlers.add(handler);
    return () => this.eventHandlers.delete(handler);
  }
  close() {
    this.socket.close();
  }
}

async function launchChrome() {
  const profile = mkdtempSync(join(tmpdir(), 'saku-chrome-'));
  const child = spawn(chromeExecutable(), [
    '--headless=new',
    '--no-sandbox',
    '--disable-gpu',
    '--disable-dev-shm-usage',
    '--no-first-run',
    '--no-default-browser-check',
    '--hide-scrollbars',
    '--remote-debugging-port=0',
    `--user-data-dir=${profile}`,
    'about:blank',
  ], { stdio: ['ignore', 'ignore', 'pipe'] });
  const endpoint = await new Promise((ready, fail) => {
    let stderr = '';
    const timer = setTimeout(() => fail(new Error('Chrome did not publish its DevTools endpoint')), 9000);
    child.stderr.on('data', (chunk) => {
      stderr += chunk.toString();
      const match = stderr.match(/DevTools listening on (ws:\/\/\S+)/);
      if (match) {
        clearTimeout(timer);
        ready(match[1]);
      }
    });
    child.once('exit', () => fail(new Error(`Chrome exited before DevTools was ready: ${stderr.slice(-800)}`)));
  });
  return { child, profile, endpoint };
}

async function evaluate(client, sessionId, expression) {
  const result = await client.command('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true }, sessionId);
  return result.result?.value;
}

async function waitForRendered(client, sessionId, timeoutMs = 7000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    const ready = await evaluate(client, sessionId, `Boolean(document.querySelector('#app') && document.querySelector('#app').children.length && document.readyState !== 'loading')`);
    if (ready) return;
    await sleep(100);
  }
  throw new Error('the route did not render before the timeout');
}

async function captureAtQuality(client, sessionId, file, quality) {
  const image = await client.command('Page.captureScreenshot', { format: 'jpeg', quality, captureBeyondViewport: false, fromSurface: true }, sessionId);
  writeFileSync(file, Buffer.from(image.data, 'base64'));
  return statSync(file).size;
}

async function captureShot(client, serverPort, shot) {
  const target = await client.command('Target.createTarget', { url: 'about:blank' });
  const attached = await client.command('Target.attachToTarget', { targetId: target.targetId, flatten: true });
  const sessionId = attached.sessionId;
  const consoleProblems = [];
  const removeListener = client.onEvent((message) => {
    if (message.sessionId !== sessionId) return;
    if (message.method === 'Runtime.exceptionThrown') consoleProblems.push(message.params.exceptionDetails?.text || 'page exception');
    if (message.method === 'Runtime.consoleAPICalled' && ['error', 'assert'].includes(message.params.type)) {
      consoleProblems.push(message.params.args?.map((arg) => arg.value ?? arg.description ?? '').join(' ') || 'console error');
    }
  });
  try {
    await client.command('Page.enable', {}, sessionId);
    await client.command('Runtime.enable', {}, sessionId);
    await client.command('Emulation.setDeviceMetricsOverride', {
      width: shot.viewport.width,
      height: shot.viewport.height,
      deviceScaleFactor: 1,
      mobile: shot.viewport.width < 500,
    }, sessionId);
    await client.command('Page.navigate', { url: `http://127.0.0.1:${serverPort}/${shot.path}` }, sessionId);
    await waitForRendered(client, sessionId);
    await sleep(shot.settleMs ?? 650);
    const file = join(outputDir, shot.file);
    let quality = 84;
    let bytes = await captureAtQuality(client, sessionId, file, quality);
    while (bytes > 240 * 1024 && quality > 42) {
      quality -= 7;
      bytes = await captureAtQuality(client, sessionId, file, quality);
    }
    return { file, bytes, quality, problems: consoleProblems };
  } finally {
    removeListener();
    await client.command('Target.closeTarget', { targetId: target.targetId }).catch(() => {});
  }
}

async function main() {
  mkdirSync(outputDir, { recursive: true });
  const shots = JSON.parse(readFileSync(shotsFile, 'utf8'));
  const { server, port } = await serveStaticApp();
  const browser = await launchChrome();
  const client = new DevToolsClient(browser.endpoint);
  const results = [];
  let failed = false;
  try {
    await client.open();
    for (const shot of shots) {
      const result = await captureShot(client, port, shot);
      results.push(result);
      if (result.problems.length) failed = true;
      if (result.bytes > 256 * 1024) failed = true;
    }
  } finally {
    client.close();
    browser.child.kill('SIGTERM');
    server.close();
    await sleep(120);
    rmSync(browser.profile, { recursive: true, force: true });
  }
  for (const result of results) {
    console.log(`${result.file}  ${(result.bytes / 1024).toFixed(1)} KiB  q${result.quality}${result.problems.length ? `  console:${result.problems.join(' | ')}` : ''}`);
  }
  if (failed) process.exitCode = 1;
}

main().catch((error) => {
  console.error(error.stack || error.message);
  process.exitCode = 1;
});
