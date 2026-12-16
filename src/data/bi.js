/*
 * Sample numbers for the Neonic BI preview. Nothing here is real: a seeded generator makes the same series every
 * time, and every figure on the page (totals, shares, tables) is worked out from it so they always agree.
 */

export const channels = [
  { id: 'online', name: 'Online', share: 0.432 },
  { id: 'stores', name: 'Stores', share: 0.275 },
  { id: 'wholesale', name: 'Wholesale', share: 0.293 }
];

export const periods = [
  { id: 'daily', label: 'Daily', points: 30, mean: 520, tooltipDate: { day: 'numeric', month: 'long', year: 'numeric' }, axisDate: { day: 'numeric', month: 'short' } },
  { id: 'weekly', label: 'Weekly', points: 26, mean: 3600, tooltipDate: { day: 'numeric', month: 'long', year: 'numeric' }, axisDate: { day: 'numeric', month: 'short' } },
  { id: 'monthly', label: 'Monthly', points: 12, mean: 15300, tooltipDate: { month: 'long', year: 'numeric' }, axisDate: { month: 'short' } },
  { id: 'annually', label: 'Annually', points: 6, mean: 184000, tooltipDate: { year: 'numeric' }, axisDate: { year: 'numeric' } }
];

export const countries = [
  { code: 'IN', name: 'India', share: 0.312 },
  { code: 'US', name: 'United States', share: 0.187 },
  { code: 'GB', name: 'United Kingdom', share: 0.105 },
  { code: 'AE', name: 'United Arab Emirates', share: 0.079 },
  { code: 'SG', name: 'Singapore', share: 0.061 },
  { code: '', name: 'Other', share: 0.256 }
];

/* Of every order: paid, waiting on an invoice, or cancelled. */
export const payments = [
  { id: 'paid', name: 'Payment received', share: 0.946 },
  { id: 'invoiced', name: 'Invoice created', share: 0.051 },
  { id: 'cancelled', name: 'Cancelled', share: 0.003 }
];

function random(seed) {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 2 ** 32;
  };
}

/* Whole numbers that add back up to the total. */
export function split(total, shares) {
  const parts = shares.map((share) => Math.floor(total * share));
  parts[parts.length - 1] += total - parts.reduce((sum, part) => sum + part, 0);
  return parts;
}

function dateAt(period, back, today) {
  const date = new Date(today);
  if (period === 'daily') date.setDate(date.getDate() - back);
  else if (period === 'weekly') date.setDate(date.getDate() - back * 7);
  else if (period === 'monthly') { date.setDate(1); date.setMonth(date.getMonth() - back); }
  else { date.setMonth(0, 1); date.setFullYear(date.getFullYear() - back); }
  return date;
}

/* Orders over time for one period, oldest first, each point split by channel. */
export function seriesFor(periodId, today = new Date()) {
  const period = periods.find((item) => item.id === periodId);
  const next = random(periods.indexOf(period) * 7919 + 41);
  const start = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  return Array.from({ length: period.points }, (_, i) => {
    const age = period.points - 1 - i;
    const progress = i / (period.points - 1);
    const wave = Math.sin(progress * Math.PI * 2.4 + 0.6) * 0.16;
    const value = Math.round(period.mean * (0.82 + progress * 0.36 + wave + (next() - 0.5) * 0.18));
    const weights = channels.map((channel) => channel.share * (1 + (next() - 0.5) * 0.16));
    const sum = weights.reduce((a, b) => a + b, 0);
    const date = dateAt(periodId, age, start);
    return {
      date,
      value,
      parts: split(value, weights.map((weight) => weight / sum)),
      label: date.toLocaleDateString('en-GB', period.axisDate).toUpperCase(),
      full: date.toLocaleDateString('en-GB', period.tooltipDate)
    };
  });
}

/* Repeat-buyer blocks for the cohort chart: per month, new buyers, loyal buyers and lapsed ones. */
export function cohorts(months) {
  const next = random(2024 + months);
  return Array.from({ length: months }, () => ({
    first: 3 + Math.floor(next() * 9),
    loyal: 2 + Math.floor(next() * 6),
    lapsed: 1 + Math.floor(next() * 6)
  }));
}

export const csvOf = (series) => ['date,orders,online,stores,wholesale', ...series.map((point) => [point.date.toISOString().slice(0, 10), point.value, ...point.parts].join(','))].join('\n');
