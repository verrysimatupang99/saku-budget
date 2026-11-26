export function parseRoute(hash = window.location.hash) {
  const raw = (hash || '#/').replace(/^#/, '') || '/';
  const [pathPart, queryPart = ''] = raw.split('?');
  const path = pathPart.startsWith('/') ? pathPart : `/${pathPart}`;
  const segments = path.split('/').filter(Boolean).map(decodeURIComponent);
  return {
    path,
    segments,
    query: new URLSearchParams(queryPart),
    key: segments[0] || 'dashboard',
    slug: segments[1] || '',
  };
}

export function navigateTo(path) {
  window.location.hash = path.startsWith('#') ? path : `#${path}`;
}

export function routeLoaders() {
  return {
    dashboard: () => import('./views/dashboard.js'),
    budget: () => import('./views/budget.js'),
    transactions: () => import('./views/transactions.js'),
    reports: () => import('./views/reports.js'),
    goals: () => import('./views/goals.js'),
    bills: () => import('./views/bills.js'),
    guides: () => import('./views/guides.js'),
    about: () => import('./views/about.js'),
    notFound: () => import('./views/not-found.js'),
  };
}

export function resolveRoute(route, loaders = routeLoaders()) {
  if (route.key === 'dashboard' && route.segments.length === 0) return { name: 'dashboard', load: loaders.dashboard };
  if (route.key === 'guides' && route.segments.length <= 2 && loaders.guides) return { name: 'guides', load: loaders.guides };
  if (loaders[route.key] && route.segments.length === 1) return { name: route.key, load: loaders[route.key] };
  return { name: 'notFound', load: loaders.notFound };
}

export function startRouter({ outlet, onBeforeRender, onAfterRender }) {
  const loaders = routeLoaders();
  let renderToken = 0;
  async function renderCurrentRoute() {
    const token = ++renderToken;
    const route = parseRoute();
    const resolved = resolveRoute(route, loaders);
    if (onBeforeRender) onBeforeRender(route, resolved);
    try {
      const module = await resolved.load();
      if (token !== renderToken) return;
      await module.renderView(outlet, { route });
      if (onAfterRender) onAfterRender(route, resolved, null);
    } catch (error) {
      console.error(error);
      if (onAfterRender) onAfterRender(route, resolved, error);
    }
  }
  window.addEventListener('hashchange', renderCurrentRoute);
  renderCurrentRoute();
  return { renderCurrentRoute };
}
