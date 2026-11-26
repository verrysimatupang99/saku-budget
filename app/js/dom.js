export function escapeHtml(value) {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

export function renderHtml(element, html) {
  element.innerHTML = html;
}

export function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

export function sumBy(items, pick) {
  return items.reduce((total, item) => total + (Number(pick(item)) || 0), 0);
}

export function groupBy(items, pick) {
  const groups = new Map();
  for (const item of items) {
    const key = pick(item);
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(item);
  }
  return groups;
}

export function showToast(message) {
  document.querySelectorAll('.toast').forEach((node) => node.remove());
  const toast = document.createElement('div');
  toast.className = 'toast';
  toast.setAttribute('role', 'status');
  toast.textContent = message;
  document.body.append(toast);
  window.setTimeout(() => toast.remove(), 3600);
}

export function numberFromInput(value, fallback = 0) {
  const cleaned = String(value ?? '').replace(/[^0-9.-]/g, '');
  const number = Number(cleaned);
  return Number.isFinite(number) ? Math.max(0, Math.round(number)) : fallback;
}

export function cssClassForPercent(percent) {
  if (percent > 1) return 'over';
  if (percent >= 0.82) return 'hot';
  return '';
}
