export const chartColors = {
  ink: '#1d2722',
  mute: '#68756d',
  grid: 'rgba(88, 82, 64, .18)',
  accent: '#176f4b',
  accentDark: '#0e5137',
  accentMid: '#438761',
  accentLight: '#8bb79a',
  paper: '#fbf7ee',
  danger: '#a64232',
  warning: '#8c6114',
  neutral: '#b8aa8e',
};

export const donutPalette = ['#176f4b', '#438761', '#78a989', '#a9c9a5', '#d0dec4', '#8f8064', '#b7a77e', '#d6c9a5', '#6c7770', '#9aa69d'];

export function scaleLinear(domainMin, domainMax, rangeMin, rangeMax) {
  const span = domainMax - domainMin || 1;
  return (value) => rangeMin + ((value - domainMin) / span) * (rangeMax - rangeMin);
}

export function niceTicks(maxValue, count = 4) {
  const rough = maxValue / count;
  const power = 10 ** Math.floor(Math.log10(rough || 1));
  const multiples = [1, 2, 2.5, 5, 10];
  const step = multiples.find((multiple) => rough <= multiple * power) * power || power;
  const top = Math.ceil(maxValue / step) * step;
  const ticks = [];
  for (let value = 0; value <= top + step / 2; value += step) ticks.push(value);
  return { ticks, top };
}

export function axisMoney(value) {
  const abs = Math.abs(value);
  if (abs >= 1_000_000) return `${Number((value / 1_000_000).toFixed(1)).toString().replace('.', ',')} jt`;
  if (abs >= 1_000) return `${Math.round(value / 1_000)} rb`;
  return `${value}`;
}

export function pointPath(points) {
  return points.map((point, index) => `${index === 0 ? 'M' : 'L'}${point[0].toFixed(2)},${point[1].toFixed(2)}`).join(' ');
}

export function areaPath(points, baseline) {
  if (!points.length) return '';
  return `${pointPath(points)} L${points.at(-1)[0].toFixed(2)},${baseline} L${points[0][0].toFixed(2)},${baseline} Z`;
}
