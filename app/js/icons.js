const paths = {
  ledger: '<path d="M5 3h12a2 2 0 0 1 2 2v14H7a2 2 0 0 1-2-2V3Z"/><path d="M8 7h7M8 11h7M8 15h4"/>',
  chart: '<path d="M4 18V6"/><path d="M4 18h16"/><path d="m6 14 4-4 3 3 5-6"/>',
  target: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="4"/><circle cx="12" cy="12" r="1" fill="currentColor"/>',
  calendar: '<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M8 3v4M16 3v4M4 10h16"/>',
  book: '<path d="M5 4h6a3 3 0 0 1 3 3v13H8a3 3 0 0 0-3 3V4Z"/><path d="M14 7a3 3 0 0 1 3-3h2v16h-5"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 10v6"/><circle cx="12" cy="7" r="1" fill="currentColor"/>',
  wallet: '<rect x="3" y="7" width="18" height="12" rx="3"/><path d="M3 11h18M16 15h2"/>',
  home: '<path d="m4 11 8-7 8 7"/><path d="M6 10v10h12V10"/>',
};

export function icon(name, label = '') {
  const aria = label ? `role="img" aria-label="${label}"` : 'aria-hidden="true"';
  return `<svg class="icon" width="18" height="18" viewBox="0 0 24 24" ${aria} fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${paths[name] ?? paths.info}</svg>`;
}
