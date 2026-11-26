import { startRouter, navigateTo } from './router.js';
import { escapeHtml } from './dom.js';

export function setupMobileNavigation() {
  const toggle = document.getElementById('nav-toggle');
  const nav = document.getElementById('primary-nav');
  if (!toggle || !nav) return;
  const close = () => {
    document.body.classList.remove('nav-open');
    toggle.setAttribute('aria-expanded', 'false');
  };
  toggle.addEventListener('click', () => {
    const open = !document.body.classList.contains('nav-open');
    document.body.classList.toggle('nav-open', open);
    toggle.setAttribute('aria-expanded', String(open));
  });
  nav.addEventListener('click', (event) => {
    if (event.target.closest('a')) close();
  });
  window.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') close();
  });
}

export function setupGlobalSearch() {
  const form = document.getElementById('site-search');
  const input = document.getElementById('global-search-input');
  if (!form || !input) return;
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const query = input.value.trim();
    navigateTo(query ? `/transactions?q=${encodeURIComponent(query)}` : '/transactions');
  });
}

export function markActiveNav(route, resolved) {
  const active = resolved.name === 'dashboard' ? 'dashboard' : route.key;
  document.querySelectorAll('[data-nav]').forEach((link) => {
    if (link.dataset.nav === active) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  });
}

export function renderRouteError(outlet, error) {
  outlet.innerHTML = `
    <section class="panel not-found">
      <div class="code">!</div>
      <h1 class="serif">Halaman tidak bisa dimuat</h1>
      <p class="muted">${escapeHtml(error?.message || 'Terjadi kesalahan yang tidak dikenal.')}</p>
      <p><a class="button" href="#/">Kembali ke dasbor</a></p>
    </section>`;
}

export function bootSakuApp() {
  const outlet = document.getElementById('app');
  if (!outlet) return;
  setupMobileNavigation();
  setupGlobalSearch();
  startRouter({
    outlet,
    onBeforeRender(route, resolved) {
      markActiveNav(route, resolved);
      window.scrollTo(0, 0);
    },
    onAfterRender(route, resolved, error) {
      if (error) renderRouteError(outlet, error);
      const input = document.getElementById('global-search-input');
      if (input && route.key !== 'transactions') input.value = '';
    },
  });
}

bootSakuApp();
