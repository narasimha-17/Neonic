/*
 * The data behind the BI tools: a made-up orders file with some mess in it, the pipeline steps that tidy it,
 * a small engine that turns a plain question into a grouping, and the grouping that the charts read.
 * Nothing here is real, and there is no AI model: every answer is worked out from the table with fixed rules.
 */

function random(seed) {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 2 ** 32;
  };
}

export const RAW_COLUMNS = ['order_id', 'date', 'channel', 'country', 'category', 'status', 'quantity', 'unit_price'];

const iso = (date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;

/* About 630 orders over the past year. Some channels are in the wrong case, some countries are blank, and 30 rows are repeated. */
export function rawOrders(today = new Date()) {
  const next = random(777);
  const pickBy = (weights) => {
    let roll = next();
    for (let i = 0; i < weights.length; i += 1) { roll -= weights[i]; if (roll < 0) return i; }
    return weights.length - 1;
  };
  const channels = ['Online', 'Stores', 'Wholesale'];
  const countries = ['India', 'United States', 'United Kingdom', 'United Arab Emirates', 'Singapore', 'Germany', 'Brazil'];
  const categories = [['Electronics', 320], ['Home', 90], ['Fashion', 60], ['Grocery', 18], ['Sports', 75]];
  const statuses = ['Paid', 'Invoiced', 'Cancelled'];
  const start = new Date(today.getFullYear(), today.getMonth(), today.getDate());

  const rows = Array.from({ length: 600 }, (_, i) => {
    const date = new Date(start);
    date.setDate(date.getDate() - Math.floor(next() * 365));
    let channel = channels[pickBy([0.43, 0.275, 0.295])];
    let country = countries[pickBy([0.31, 0.19, 0.11, 0.08, 0.07, 0.13, 0.11])];
    const [category, base] = categories[pickBy([0.2, 0.22, 0.22, 0.2, 0.16])];
    let status = statuses[pickBy([0.93, 0.05, 0.02])];
    let roll = next();
    if (roll < 0.2) channel = channel.toLowerCase(); else if (roll < 0.28) channel = `${channel} `; else if (roll < 0.34) channel = channel.toUpperCase();
    roll = next();
    if (roll < 0.15) country = country.toLowerCase(); else if (roll < 0.19) country = '';
    if (next() < 0.1) status = status.toLowerCase();
    return {
      order_id: `ORD-${1000 + i}`,
      date: iso(date),
      channel,
      country,
      category,
      status,
      quantity: 1 + Math.floor(next() * 6),
      unit_price: Math.round(base * (0.8 + next() * 0.5))
    };
  });
  rows.sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
  for (let k = 0; k < 30; k += 1) rows.push({ ...rows[Math.floor(next() * 600)] });
  return rows;
}

/* ---------- Columns ---------- */

const blank = (value) => value === null || value === undefined || (typeof value === 'string' && value.trim() === '');

/* number, date (YYYY-MM-DD) or text, judged from the values. */
export function kindsOf(table) {
  const kinds = {};
  table.columns.forEach((column) => {
    let number = true;
    let date = true;
    let seen = 0;
    for (const row of table.rows.slice(0, 300)) {
      const value = row[column];
      if (blank(value)) continue;
      seen += 1;
      if (typeof value !== 'number') number = false;
      if (!(typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value))) date = false;
    }
    kinds[column] = !seen ? 'text' : number ? 'number' : date ? 'date' : 'text';
  });
  return kinds;
}

const distinct = (table, column) => [...new Set(table.rows.map((row) => row[column]).filter((value) => !blank(value)))];

export const AGGS = [['sum', 'Sum'], ['avg', 'Average'], ['count', 'Count'], ['max', 'Highest'], ['min', 'Lowest']];

function aggregate(values, agg) {
  if (agg === 'count') return values.length;
  if (!values.length) return 0;
  if (agg === 'sum') return values.reduce((a, b) => a + b, 0);
  if (agg === 'avg') return values.reduce((a, b) => a + b, 0) / values.length;
  if (agg === 'max') return Math.max(...values);
  return Math.min(...values);
}

const nice = (value) => Math.round(value * 100) / 100;
const title = (text) => text.replace(/_/g, ' ').replace(/^./, (c) => c.toUpperCase());

function need(table, column) {
  if (!table.columns.includes(column)) throw new Error(`There is no “${column}” column at this step.`);
}

const caseOf = (text, mode) => {
  if (typeof text !== 'string') return text;
  const trimmed = text.trim();
  if (mode === 'lower') return trimmed.toLowerCase();
  if (mode === 'upper') return trimmed.toUpperCase();
  if (mode === 'title') return trimmed.toLowerCase().replace(/(^|\s)\S/g, (c) => c.toUpperCase());
  return trimmed;
};

const dateParts = (text) => {
  const [y, m, d] = String(text).split('-').map(Number);
  return { y, m, d, date: new Date(y, m - 1, d) };
};

/* ---------- Pipeline steps ---------- */

/*
 * Each step type says how to build its settings fields and how to change a table. `apply` returns the new table and a
 * one-line note about what it did, or throws when a column it needs isn't there.
 */
export const STEP_TYPES = {
  dedupe: {
    label: 'Remove duplicates', icon: 'layers', help: 'Keep the first row for each value',
    make: (cols) => ({ column: cols.includes('order_id') ? 'order_id' : '*' }),
    fields: ({ cols }) => [{ key: 'column', label: 'Match on', kind: 'select', options: [['*', 'The whole row'], ...cols.map((c) => [c, c])] }],
    apply(table, p) {
      if (p.column !== '*') need(table, p.column);
      const seen = new Set();
      const rows = table.rows.filter((row) => {
        const key = p.column === '*' ? JSON.stringify(table.columns.map((c) => row[c])) : String(row[p.column]);
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
      });
      const gone = table.rows.length - rows.length;
      return { table: { ...table, rows }, note: gone ? `Removed ${gone} repeated row${gone === 1 ? '' : 's'}.` : 'No repeated rows found.' };
    }
  },
  clean: {
    label: 'Tidy text', icon: 'wand', help: 'Trim spaces and fix the letter case',
    make: (cols) => ({ column: cols[0] || '', mode: 'title' }),
    fields: ({ cols, kinds }) => [
      { key: 'column', label: 'Column', kind: 'select', options: cols.filter((c) => kinds[c] === 'text').map((c) => [c, c]) },
      { key: 'mode', label: 'Make it', kind: 'select', options: [['title', 'Title Case'], ['lower', 'lower case'], ['upper', 'UPPER CASE'], ['trim', 'Only trim spaces']] }
    ],
    apply(table, p) {
      need(table, p.column);
      let changed = 0;
      const rows = table.rows.map((row) => {
        const next = caseOf(row[p.column], p.mode);
        if (next === row[p.column]) return row;
        changed += 1;
        return { ...row, [p.column]: next };
      });
      return { table: { ...table, rows }, note: changed ? `Fixed ${changed} value${changed === 1 ? '' : 's'}.` : 'Nothing needed fixing.' };
    }
  },
  fill: {
    label: 'Fill blanks', icon: 'pen', help: 'Put a value where a cell is empty',
    make: (cols) => ({ column: cols.includes('country') ? 'country' : cols[0] || '', value: 'Unknown' }),
    fields: ({ cols }) => [
      { key: 'column', label: 'Column', kind: 'select', options: cols.map((c) => [c, c]) },
      { key: 'value', label: 'Fill with', kind: 'text' }
    ],
    apply(table, p) {
      need(table, p.column);
      const asNumber = p.value !== '' && !Number.isNaN(Number(p.value)) && table.rows.some((row) => typeof row[p.column] === 'number');
      let filled = 0;
      const rows = table.rows.map((row) => {
        if (!blank(row[p.column])) return row;
        filled += 1;
        return { ...row, [p.column]: asNumber ? Number(p.value) : p.value };
      });
      return { table: { ...table, rows }, note: filled ? `Filled ${filled} blank${filled === 1 ? '' : 's'}.` : 'No blanks found.' };
    }
  },
  filter: {
    label: 'Filter rows', icon: 'search', help: 'Keep only the rows that match',
    make: (cols) => ({ column: cols.includes('status') ? 'status' : cols[0] || '', op: 'is not', value: 'Cancelled' }),
    fields: ({ cols }) => [
      { key: 'column', label: 'Column', kind: 'select', options: cols.map((c) => [c, c]) },
      { key: 'op', label: 'Keep rows that are', kind: 'select', options: [['is', 'equal to'], ['is not', 'not equal to'], ['contains', 'containing'], ['>', 'greater than'], ['<', 'less than']] },
      { key: 'value', label: 'Value', kind: 'text' }
    ],
    apply(table, p) {
      need(table, p.column);
      const want = String(p.value).trim().toLowerCase();
      const keep = (cell) => {
        const text = String(cell ?? '').trim().toLowerCase();
        if (p.op === 'is') return text === want;
        if (p.op === 'is not') return text !== want;
        if (p.op === 'contains') return text.includes(want);
        const a = Number(cell);
        const b = Number(p.value);
        if (Number.isNaN(a) || Number.isNaN(b)) return false;
        return p.op === '>' ? a > b : a < b;
      };
      const rows = table.rows.filter((row) => keep(row[p.column]));
      const gone = table.rows.length - rows.length;
      return { table: { ...table, rows }, note: `Kept ${rows.length} row${rows.length === 1 ? '' : 's'}, dropped ${gone}.` };
    }
  },
  calc: {
    label: 'Add a column', icon: 'plus', help: 'Work out a new column from two others',
    make: (cols) => ({ name: 'revenue', a: cols.includes('quantity') ? 'quantity' : cols[0] || '', op: '×', b: cols.includes('unit_price') ? 'unit_price' : '(number)', n: 1 }),
    fields: ({ cols, kinds }) => {
      const numbers = cols.filter((c) => kinds[c] === 'number');
      return [
        { key: 'name', label: 'New column', kind: 'text' },
        { key: 'a', label: 'First', kind: 'select', options: numbers.map((c) => [c, c]) },
        { key: 'op', label: 'Then', kind: 'select', options: [['×', '× times'], ['+', '+ plus'], ['−', '− minus'], ['÷', '÷ divided by']] },
        { key: 'b', label: 'Second', kind: 'select', options: [['(number)', 'A number…'], ...numbers.map((c) => [c, c])] },
        { key: 'n', label: 'Number', kind: 'number', when: (p) => p.b === '(number)' }
      ];
    },
    apply(table, p) {
      const name = String(p.name || '').trim();
      if (!name) throw new Error('Give the new column a name.');
      need(table, p.a);
      if (p.b !== '(number)') need(table, p.b);
      const rows = table.rows.map((row) => {
        const a = Number(row[p.a]);
        const b = p.b === '(number)' ? Number(p.n) : Number(row[p.b]);
        let value = '';
        if (!Number.isNaN(a) && !Number.isNaN(b)) {
          if (p.op === '×') value = a * b; else if (p.op === '+') value = a + b; else if (p.op === '−') value = a - b; else value = b === 0 ? '' : a / b;
          if (value !== '') value = nice(value);
        }
        return { ...row, [name]: value };
      });
      return { table: { columns: table.columns.includes(name) ? table.columns : [...table.columns, name], rows }, note: `${table.columns.includes(name) ? 'Recalculated' : 'Added'} “${name}”.` };
    }
  },
  datepart: {
    label: 'Split a date', icon: 'calendar', help: 'Make a month, year or weekday column from a date',
    make: (cols) => ({ column: cols.includes('date') ? 'date' : cols[0] || '', part: 'month', name: 'month' }),
    fields: ({ cols, kinds }) => [
      { key: 'column', label: 'Date column', kind: 'select', options: cols.filter((c) => kinds[c] === 'date').map((c) => [c, c]) },
      { key: 'part', label: 'Take the', kind: 'select', options: [['month', 'Month'], ['year', 'Year'], ['weekday', 'Weekday']] },
      { key: 'name', label: 'New column', kind: 'text' }
    ],
    apply(table, p) {
      need(table, p.column);
      const name = String(p.name || p.part).trim() || p.part;
      const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
      const rows = table.rows.map((row) => {
        if (blank(row[p.column])) return { ...row, [name]: '' };
        const { y, m, date } = dateParts(row[p.column]);
        return { ...row, [name]: p.part === 'year' ? String(y) : p.part === 'weekday' ? days[date.getDay()] : `${y}-${String(m).padStart(2, '0')}` };
      });
      return { table: { columns: table.columns.includes(name) ? table.columns : [...table.columns, name], rows }, note: `Added “${name}” (${p.part}).` };
    }
  },
  group: {
    label: 'Group & total', icon: 'columns', help: 'One row per group, with a sum, average or count',
    make: (cols) => ({ by: cols.includes('channel') ? 'channel' : cols[0] || '', measure: cols.includes('revenue') ? 'revenue' : '', agg: 'sum' }),
    fields: ({ cols, kinds }) => [
      { key: 'by', label: 'Group by', kind: 'select', options: cols.map((c) => [c, c]) },
      { key: 'agg', label: 'Work out the', kind: 'select', options: AGGS.map(([id, text]) => [id, text.toLowerCase()]) },
      { key: 'measure', label: 'Of', kind: 'select', options: cols.filter((c) => kinds[c] === 'number').map((c) => [c, c]), when: (p) => p.agg !== 'count' }
    ],
    apply(table, p) {
      need(table, p.by);
      if (p.agg !== 'count') need(table, p.measure);
      const groups = new Map();
      table.rows.forEach((row) => {
        const key = blank(row[p.by]) ? '(blank)' : row[p.by];
        if (!groups.has(key)) groups.set(key, []);
        groups.get(key).push(p.agg === 'count' ? 1 : Number(row[p.measure]) || 0);
      });
      const out = p.agg === 'count' ? 'count' : `${p.agg}_${p.measure}`;
      const rows = [...groups].map(([key, values]) => ({ [p.by]: key, [out]: nice(aggregate(values, p.agg)) }));
      return { table: { columns: [p.by, out], rows }, note: `${rows.length} group${rows.length === 1 ? '' : 's'}.` };
    }
  },
  sort: {
    label: 'Sort', icon: 'up', help: 'Put the rows in order',
    make: (cols) => ({ column: cols.includes('date') ? 'date' : cols[0] || '', dir: 'asc' }),
    fields: ({ cols }) => [
      { key: 'column', label: 'Sort by', kind: 'select', options: cols.map((c) => [c, c]) },
      { key: 'dir', label: 'Order', kind: 'select', options: [['asc', 'Smallest first'], ['desc', 'Largest first']] }
    ],
    apply(table, p) {
      need(table, p.column);
      const sign = p.dir === 'desc' ? -1 : 1;
      const rows = [...table.rows].sort((a, b) => {
        const x = a[p.column];
        const y = b[p.column];
        if (typeof x === 'number' && typeof y === 'number') return (x - y) * sign;
        return String(x).localeCompare(String(y), undefined, { numeric: true }) * sign;
      });
      return { table: { ...table, rows }, note: `Sorted by ${p.column}.` };
    }
  },
  limit: {
    label: 'Keep first rows', icon: 'tasks', help: 'Keep only the first rows',
    make: () => ({ n: 100 }),
    fields: () => [{ key: 'n', label: 'How many', kind: 'number' }],
    apply(table, p) {
      const n = Math.max(0, Math.floor(Number(p.n)) || 0);
      return { table: { ...table, rows: table.rows.slice(0, n) }, note: `Kept the first ${Math.min(n, table.rows.length)}.` };
    }
  },
  rename: {
    label: 'Rename a column', icon: 'doc', help: 'Give a column a new name',
    make: (cols) => ({ from: cols[0] || '', to: '' }),
    fields: ({ cols }) => [
      { key: 'from', label: 'Column', kind: 'select', options: cols.map((c) => [c, c]) },
      { key: 'to', label: 'New name', kind: 'text' }
    ],
    apply(table, p) {
      need(table, p.from);
      const to = String(p.to || '').trim();
      if (!to) throw new Error('Type the new name.');
      if (to !== p.from && table.columns.includes(to)) throw new Error(`There is already a “${to}” column.`);
      return {
        table: { columns: table.columns.map((c) => (c === p.from ? to : c)), rows: table.rows.map((row) => { const copy = { ...row, [to]: row[p.from] }; if (to !== p.from) delete copy[p.from]; return copy; }) },
        note: `“${p.from}” is now “${to}”.`
      };
    }
  },
  drop: {
    label: 'Remove a column', icon: 'close', help: 'Leave a column out',
    make: (cols) => ({ column: cols[0] || '' }),
    fields: ({ cols }) => [{ key: 'column', label: 'Column', kind: 'select', options: cols.map((c) => [c, c]) }],
    apply(table, p) {
      need(table, p.column);
      return { table: { columns: table.columns.filter((c) => c !== p.column), rows: table.rows.map((row) => { const copy = { ...row }; delete copy[p.column]; return copy; }) }, note: `Left out “${p.column}”.` };
    }
  }
};

export const STEP_ORDER = ['dedupe', 'clean', 'fill', 'filter', 'calc', 'datepart', 'group', 'sort', 'limit', 'rename', 'drop'];

let counter = 0;
export const uid = () => `s${Date.now().toString(36)}${(counter++).toString(36)}`;
export const makeStep = (type, cols, over = {}) => ({ id: uid(), type, on: true, p: { ...STEP_TYPES[type].make(cols), ...over } });

export const defaultSteps = () => [
  makeStep('dedupe', RAW_COLUMNS, { column: 'order_id' }),
  makeStep('clean', RAW_COLUMNS, { column: 'channel', mode: 'title' }),
  makeStep('clean', RAW_COLUMNS, { column: 'country', mode: 'title' }),
  makeStep('clean', RAW_COLUMNS, { column: 'status', mode: 'title' }),
  makeStep('fill', RAW_COLUMNS, { column: 'country', value: 'Unknown' }),
  makeStep('calc', RAW_COLUMNS, { name: 'revenue', a: 'quantity', op: '×', b: 'unit_price', n: 1 }),
  makeStep('datepart', RAW_COLUMNS, { column: 'date', part: 'month', name: 'month' })
];

/* Runs the steps in order. A step that can't run says why and passes the table through unchanged. */
export function runPipeline(raw, steps) {
  let table = { columns: RAW_COLUMNS, rows: raw };
  const nodes = steps.map((step) => {
    const before = table;
    const kinds = kindsOf(before);
    const node = { id: step.id, columns: before.columns, kinds, rowsIn: before.rows.length };
    if (!step.on) {
      node.skipped = true;
    } else {
      try {
        const result = STEP_TYPES[step.type].apply(before, step.p);
        table = result.table;
        node.note = result.note;
      } catch (error) {
        node.error = error.message;
      }
    }
    node.rowsOut = table.rows.length;
    node.outColumns = table.columns;
    node.preview = table.rows.slice(0, 8);
    node.before = before;
    node.after = table;
    return node;
  });
  return { nodes, table, sourceKinds: kindsOf({ columns: RAW_COLUMNS, rows: raw }) };
}

/* ---------- The six stages of preparing data, and what each one found or did ---------- */

/* Which stage each step type belongs to. Profiling and validation have no steps: they look at the data. */
export const STAGES = [
  { id: 'profile', label: 'Data profiling', icon: 'search', blurb: 'Look at the raw file first: what is in it, what is missing, what repeats.', types: [] },
  { id: 'cleanse', label: 'Data cleansing', icon: 'wand', blurb: 'Fix mistakes: repeated rows, spelling and spaces, blank cells.', types: ['dedupe', 'clean', 'fill'] },
  { id: 'reduce', label: 'Data reduction', icon: 'funnel', blurb: 'Leave out what you don’t need: rows, columns.', types: ['filter', 'limit', 'drop'] },
  { id: 'transform', label: 'Data transformation', icon: 'columns', blurb: 'Reshape it: group and total, sort, rename.', types: ['group', 'sort', 'rename'] },
  { id: 'enrich', label: 'Data enrichment', icon: 'sparkle', blurb: 'Add what was missing: new columns worked out from the ones you have.', types: ['calc', 'datepart'] },
  { id: 'validate', label: 'Data validation', icon: 'tasks', blurb: 'Check the result before anyone draws a chart from it.', types: [] }
];

const sameCell = (a, b) => (a ?? '') === (b ?? '');

/* What one step did to the table it was given: rows left out, cells changed, columns added or left out. */
export function whatChanged(node) {
  const { before, after } = node;
  if (!before || !after || node.skipped || node.error) return { rowsIn: node.rowsIn, rowsOut: node.rowsOut, removed: [], removedCount: 0, cells: 0, examples: [], added: [], dropped: [] };
  const kept = new Set(after.rows);
  const added = after.columns.filter((c) => !before.columns.includes(c));
  const dropped = before.columns.filter((c) => !after.columns.includes(c));
  const sameShape = before.rows.length === after.rows.length && !added.length && !dropped.length;
  let removed = [];
  if (after.rows.length < before.rows.length && !added.length && !dropped.length) {
    removed = before.rows.filter((row) => !kept.has(row));
    if (removed.length !== before.rows.length - after.rows.length) removed = []; /* rows were rebuilt (a grouping): don't pretend to list them */
  }
  let cells = 0;
  const examples = [];
  if (sameShape) {
    before.rows.forEach((row, i) => {
      const next = after.rows[i];
      if (row === next) return;
      before.columns.forEach((c) => {
        if (!sameCell(row[c], next[c])) {
          cells += 1;
          if (examples.length < 6 && !examples.some((e) => e.column === c && e.from === row[c] && e.to === next[c])) examples.push({ id: row.order_id ?? `row ${i + 1}`, column: c, from: row[c], to: next[c] });
        }
      });
    });
  }
  return { rowsIn: before.rows.length, rowsOut: after.rows.length, removed: removed.slice(0, 6), removedCount: Math.max(0, before.rows.length - after.rows.length), cells, examples, added, dropped };
}

/* A look at a table: per column, how much is filled, how many different values, and what is odd about them. */
export function profile(table) {
  const kinds = kindsOf(table);
  const columns = table.columns.map((column) => {
    const values = table.rows.map((row) => row[column]);
    const filled = values.filter((v) => !blank(v));
    const text = filled.map((v) => String(v));
    const distinctCount = new Set(text).size;
    const spellings = new Set(text.map((v) => v.trim().toLowerCase())).size;
    const spaces = filled.filter((v) => typeof v === 'string' && v !== v.trim()).length;
    let range = '';
    if (kinds[column] === 'number' && filled.length) range = `${Math.min(...filled)} to ${Math.max(...filled)}`;
    else if (kinds[column] === 'date' && filled.length) { const sorted = [...text].sort(); range = `${sorted[0]} to ${sorted.at(-1)}`; }
    else if (filled.length) { const counts = new Map(); text.forEach((v) => counts.set(v.trim(), (counts.get(v.trim()) || 0) + 1)); range = [...counts].sort((a, b) => b[1] - a[1]).slice(0, 3).map(([v]) => v).join(', '); }
    return { column, kind: kinds[column], rows: values.length, blanks: values.length - filled.length, distinct: distinctCount, variants: Math.max(0, distinctCount - spellings), spaces, range };
  });
  const keyed = table.columns.includes('order_id') ? 'order_id' : null;
  const seen = new Set();
  let repeats = 0;
  table.rows.forEach((row) => {
    const key = keyed ? String(row[keyed]) : JSON.stringify(table.columns.map((c) => row[c]));
    if (seen.has(key)) repeats += 1; else seen.add(key);
  });
  const findings = [];
  if (repeats) findings.push(`${repeats} row${repeats === 1 ? ' repeats' : 's repeat'} ${keyed ? `an ${keyed} already seen` : 'an earlier row'}.`);
  columns.forEach((c) => {
    if (c.blanks) findings.push(`${c.column}: ${c.blanks} blank cell${c.blanks === 1 ? '' : 's'}.`);
    if (c.variants) findings.push(`${c.column}: the same value is written ${c.distinct} ways (${c.distinct - c.variants} really different), by letter case or spaces.`);
    else if (c.spaces) findings.push(`${c.column}: ${c.spaces} value${c.spaces === 1 ? ' has' : 's have'} spaces at the start or end.`);
  });
  return { columns, repeats, findings, rows: table.rows.length };
}

/* Checks on the finished table. Each one says what it looked at, so a pass or fail is never a mystery. */
export function validate(table, nodes) {
  const info = profile(table);
  const kinds = kindsOf(table);
  const failedSteps = nodes.filter((n) => n.error);
  const blankIn = info.columns.filter((c) => c.blanks);
  const spelling = info.columns.filter((c) => c.variants || c.spaces);
  const negatives = table.columns.filter((c) => kinds[c] === 'number' && table.rows.some((row) => typeof row[c] === 'number' && row[c] < 0));
  const dateBad = table.columns.filter((c) => kinds[c] === 'date' && table.rows.some((row) => !blank(row[c]) && Number.isNaN(Date.parse(row[c]))));
  const checks = [
    { label: 'Every step ran', ok: !failedSteps.length, detail: failedSteps.length ? `${failedSteps.length} step${failedSteps.length === 1 ? '' : 's'} stopped with an error. Fix it in the list below.` : 'No step stopped with an error.' },
    { label: 'There are rows to draw from', ok: table.rows.length > 0, detail: `${table.rows.length.toLocaleString('en-US')} rows in ${table.columns.length} columns.` },
    { label: table.columns.includes('order_id') ? 'No order appears twice' : 'No row appears twice', ok: info.repeats === 0, detail: info.repeats ? `${info.repeats} repeated row${info.repeats === 1 ? '' : 's'} found.` : 'No repeats found.' },
    { label: 'No blank cells', ok: !blankIn.length, detail: blankIn.length ? blankIn.map((c) => `${c.column} (${c.blanks})`).join(', ') : 'Every cell has a value.' },
    { label: 'Each word is spelled one way', ok: !spelling.length, detail: spelling.length ? spelling.map((c) => `${c.column}${c.variants ? ' (case)' : ' (spaces)'}`).join(', ') : 'No mixed letter case or stray spaces.' },
    { label: 'Dates are real dates', ok: !dateBad.length, detail: dateBad.length ? `Not a date in: ${dateBad.join(', ')}.` : kinds && Object.values(kinds).includes('date') ? 'Every date can be read.' : 'There is no date column left.' },
    { label: 'No negative numbers', ok: !negatives.length, detail: negatives.length ? `Found in: ${negatives.join(', ')}.` : 'All numbers are zero or more.' }
  ];
  return { checks, passed: checks.filter((c) => c.ok).length };
}

export function csvOfTable(table) {
  const cell = (value) => { const text = value === null || value === undefined ? '' : String(value); return /[",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text; };
  return [table.columns.join(','), ...table.rows.map((row) => table.columns.map((c) => cell(row[c])).join(','))].join('\n');
}

/* ---------- Chart grouping ---------- */

export const CHART_TYPES = [['column', 'Column'], ['bar', 'Bar'], ['line', 'Line'], ['area', 'Area'], ['donut', 'Donut'], ['pie', 'Pie'], ['funnel', 'Funnel'], ['treemap', 'Treemap'], ['waterfall', 'Waterfall'], ['card', 'Card'], ['table', 'Table']];
export const SORTS = [['auto', 'Automatic'], ['high', 'Largest first'], ['low', 'Smallest first'], ['label', 'By name or date']];

export const defaultConfig = () => ({ type: 'column', x: 'channel', y: 'revenue', agg: 'sum', split: '', sort: 'auto', limit: 12, avg: false, title: '', filters: [], palette: 'default', color: '' });

const matches = (row, filters) => filters.every((f) => {
  const value = row[f.column];
  if (f.startsWith) return typeof value === 'string' && value.startsWith(f.startsWith);
  return f.values.some((v) => String(value ?? '').trim().toLowerCase() === String(v).toLowerCase());
});

export const measureName = (cfg, table) => (cfg.y === '(count)' ? (table.columns.includes('order_id') ? 'Orders' : 'Rows') : cfg.agg === 'count' ? `Count of ${cfg.y}` : `${AGGS.find((a) => a[0] === cfg.agg)?.[1] ?? 'Sum'} of ${cfg.y.replace(/_/g, ' ')}`);

/* Groups the table by x (and by the split column), and works out one number per group. */
export function chartData(table, cfg) {
  const kinds = kindsOf(table);
  const need1 = (column, what) => (table.columns.includes(column) ? null : `There is no “${column}” column in the pipeline output, so the ${what} can’t be drawn. Pick another or change the pipeline.`);
  const countRows = cfg.y === '(count)';
  const problem = need1(cfg.x, 'X axis') || (!countRows && need1(cfg.y, 'measure')) || (cfg.split && need1(cfg.split, 'split'))
    || (!countRows && cfg.agg !== 'count' && kinds[cfg.y] !== 'number' ? `“${cfg.y}” isn’t a number column, so it can’t be ${cfg.agg === 'avg' ? 'averaged' : 'added up'}. Choose Count instead.` : null)
    || (cfg.filters || []).map((f) => need1(f.column, 'filter')).find(Boolean);
  if (problem) return { error: problem };

  const agg = countRows ? 'count' : cfg.agg;
  const rows = table.rows.filter((row) => matches(row, cfg.filters || []));
  const bucket = (row) => (blank(row[cfg.x]) ? '(blank)' : kinds[cfg.x] === 'date' ? String(row[cfg.x]).slice(0, 7) : String(row[cfg.x]));
  const measure = measureName(cfg, table);

  const cells = new Map();
  const totals = new Map();
  rows.forEach((row) => {
    const category = bucket(row);
    const series = cfg.split ? (blank(row[cfg.split]) ? '(blank)' : String(row[cfg.split])) : measure;
    const value = agg === 'count' ? 1 : Number(row[cfg.y]);
    if (Number.isNaN(value)) return;
    const key = `${category}\u0000${series}`;
    if (!cells.has(key)) cells.set(key, []);
    cells.get(key).push(value);
    totals.set(series, (totals.get(series) || 0) + value);
  });

  let names = [...totals].sort((a, b) => b[1] - a[1]).map(([name]) => name);
  const folded = new Set();
  if (cfg.split && names.length > 6) { names.slice(5).forEach((name) => folded.add(name)); names = [...names.slice(0, 5), 'Other']; }
  const categories = [...new Set([...cells.keys()].map((key) => key.split('\u0000')[0]))];
  const series = names.map((name) => ({
    name,
    values: categories.map((category) => {
      if (name === 'Other' && folded.size) {
        const list = [...folded].flatMap((f) => cells.get(`${category}\u0000${f}`) || []);
        return nice(aggregate(list, agg));
      }
      return nice(aggregate(cells.get(`${category}\u0000${name}`) || [], agg));
    })
  }));

  const everyValue = rows.map((row) => (agg === 'count' ? 1 : Number(row[cfg.y]))).filter((v) => !Number.isNaN(v));
  const overall = nice(aggregate(everyValue, agg));
  const order = categories.map((_, i) => i);
  const sums = categories.map((_, i) => series.reduce((s, item) => s + item.values[i], 0));
  const time = cfg.type === 'line' || cfg.type === 'area';
  /* Dates, months and years belong in time order, even in a column chart. */
  const temporal = kinds[cfg.x] === 'date' || (categories.length > 0 && categories.every((c) => /^\d{4}(-\d{2}(-\d{2})?)?$/.test(c)));
  const sort = cfg.sort === 'auto' ? (time || temporal ? 'label' : 'high') : cfg.sort;
  if (sort === 'high') order.sort((a, b) => sums[b] - sums[a]);
  else if (sort === 'low') order.sort((a, b) => sums[a] - sums[b]);
  else order.sort((a, b) => categories[a].localeCompare(categories[b], undefined, { numeric: true }));
  const limit = Number(cfg.limit) || 0;
  const kept = limit && order.length > limit ? (sort === 'label' && temporal ? order.slice(-limit) : order.slice(0, limit)) : order;

  return {
    categories: kept.map((i) => categories[i]),
    series: series.map((item) => ({ name: item.name, values: kept.map((i) => item.values[i]) })),
    measure,
    agg,
    overall,
    rowCount: rows.length,
    cut: order.length - kept.length,
    xKind: kinds[cfg.x]
  };
}

/* ---------- Plain-language questions ---------- */

const WORD_NUMBERS = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10 };
const MEASURE_WORDS = {
  revenue: ['revenue', 'sales', 'income', 'takings', 'turnover', 'order value', 'basket', 'spend', 'money'],
  quantity: ['quantity', 'units', 'items', 'qty'],
  unit_price: ['unit price', 'price', 'prices']
};
const DIM_WORDS = {
  channel: ['channel', 'channels'],
  country: ['country', 'countries', 'region', 'regions', 'market', 'markets'],
  category: ['category', 'categories', 'product', 'products', 'segment', 'segments'],
  status: ['status', 'statuses']
};
const TREND_WORDS = ['over time', 'trend', 'monthly', 'each month', 'per month', 'by month', 'month by month', 'growth'];

const plural = (word) => (word.endsWith('y') ? `${word.slice(0, -1)}ies` : `${word}s`);

export const SUGGESTIONS = [
  'Revenue by channel',
  'Top 5 countries by revenue',
  'Monthly revenue trend',
  'Average order value by category',
  'How many orders were cancelled?',
  'Online vs stores revenue'
];

/* Turns a question into a chart setup plus a plain answer, or says it couldn't tell. */
export function ask(question, table, source) {
  const kinds = kindsOf(table);
  const text = ` ${question.toLowerCase().replace(/canceled/g, 'cancelled').replace(/[?!.,;:]/g, ' ').replace(/\s+/g, ' ').trim()} `;
  const has = (word) => text.includes(` ${word} `);
  const hasAny = (words) => words.some(has);
  const numbers = table.columns.filter((c) => kinds[c] === 'number');
  const dates = table.columns.filter((c) => kinds[c] === 'date');
  const reading = [];

  /* A value that is in the original file but gone from the output (a step dropped it) is worth saying, not ignoring. */
  if (source) {
    const sourceKinds = kindsOf(source);
    for (const column of source.columns) {
      if (sourceKinds[column] !== 'text' || column === 'order_id') continue;
      const have = new Set(distinct(table, column).map((v) => String(v).trim().toLowerCase()));
      const values = new Set(source.rows.map((row) => String(row[column] ?? '').trim().toLowerCase()).filter((v) => v.length > 2));
      for (const value of values) {
        if (text.includes(` ${value} `) && !have.has(value)) {
          return { ok: false, message: `There’s no “${caseOf(value, 'title')}” in the ${column} column of the pipeline output right now, so there is nothing to count. A pipeline step may have taken those rows out. Check the Pipeline view.` };
        }
      }
    }
  }

  /* Measure */
  let y = null;
  let agg = null;
  const measureAt = (column) => {
    const words = [column.replace(/_/g, ' '), ...(MEASURE_WORDS[column] || [])];
    return Math.min(...words.map((w) => { const at = text.indexOf(` ${w} `); return at < 0 ? Infinity : at; }));
  };
  const found = numbers.map((c) => [c, measureAt(c)]).filter(([, at]) => at !== Infinity).sort((a, b) => a[1] - b[1]);
  if (found.length) y = found[0][0];
  if (!found.length) {
    for (const key of Object.keys(MEASURE_WORDS)) {
      if (!numbers.includes(key) && [key.replace(/_/g, ' '), ...MEASURE_WORDS[key]].some(has)) {
        return { ok: false, message: `I can’t find a “${key}” column in the pipeline output. Add it in Pipeline, or ask about something else.` };
      }
    }
  }
  const countWords = hasAny(['how many', 'number of', 'count', 'orders', 'order', 'rows', 'transactions', 'purchases']);
  if (!y && countWords) y = '(count)';
  if (!y) y = table.columns.includes('revenue') ? 'revenue' : '(count)';
  if (y !== '(count)' && /\b(how many|number of|count)\b/.test(text) && !found.length) y = '(count)';
  const wordedAgg = hasAny(['average', 'avg', 'mean', 'typical', 'per order', 'highest', 'largest', 'biggest', 'maximum', 'max', 'lowest', 'smallest', 'minimum', 'min']);
  if (hasAny(['average', 'avg', 'mean', 'typical', 'per order'])) agg = 'avg';
  else if (hasAny(['highest', 'largest', 'biggest', 'maximum', 'max'])) agg = 'max-or-rank';
  else if (hasAny(['lowest', 'smallest', 'minimum', 'min'])) agg = 'min-or-rank';
  if (y === '(count)') agg = 'count';

  /* Groups (a column, or the months of a date) */
  const dims = table.columns.filter((c) => kinds[c] === 'text' && distinct(table, c).length > 0 && distinct(table, c).length <= 40 && c !== 'order_id');
  const dimAt = (column) => {
    const words = [column, column.replace(/_/g, ' '), plural(column), ...(DIM_WORDS[column] || [])];
    return Math.min(...words.map((w) => { const at = text.indexOf(` ${w} `); return at < 0 ? Infinity : at; }));
  };
  let x = null;
  let xLabel = '';
  const foundDims = dims.map((c) => [c, dimAt(c)]).filter(([, at]) => at !== Infinity).sort((a, b) => a[1] - b[1]);
  if (foundDims.length) { x = foundDims[0][0]; xLabel = x.replace(/_/g, ' '); }
  const trend = hasAny(TREND_WORDS) || has('month') || has('months');
  if (!x && trend) {
    if (table.columns.includes('month')) { x = 'month'; xLabel = 'month'; } else if (dates.length) { x = dates[0]; xLabel = 'month'; }
  }
  if (!x && has('year') && table.columns.includes('year')) { x = 'year'; xLabel = 'year'; }

  /* Filters: any value from a text column that appears in the question, and a year */
  const filters = [];
  dims.forEach((column) => {
    const values = distinct(table, column).filter((v) => String(v).length > 2 && text.includes(` ${String(v).toLowerCase()} `));
    if (values.length) filters.push({ column, values });
  });
  const year = text.match(/ (20\d\d) /);
  if (year && dates.length) filters.push({ column: dates[0], values: [], startsWith: year[1] });

  /* Several values of the same column ("online vs stores") are a comparison, not a filter. */
  const multi = filters.find((f) => f.values.length > 1);
  if (!x && multi) { x = multi.column; xLabel = x.replace(/_/g, ' '); }

  /* Ranking words and "top N" */
  const top = text.match(/ (top|bottom|best|worst|first|lowest|highest|least) (\d+|one|two|three|four|five|six|seven|eight|nine|ten) /);
  const n = top ? (Number(top[2]) || WORD_NUMBERS[top[2]]) : null;
  const low = hasAny(['lowest', 'worst', 'bottom', 'least', 'smallest', 'fewest', 'weakest']);
  const high = hasAny(['highest', 'best', 'top', 'most', 'largest', 'biggest', 'strongest', 'leading']);
  const ranking = !!x && (!!top || low || high) && !trend;
  let limit = 12;
  if (ranking) limit = n || (/ (which|what) /.test(text) ? 1 : 5);

  if (!agg || agg === 'max-or-rank' || agg === 'min-or-rank') {
    if (ranking || x) agg = y === '(count)' ? 'count' : 'sum';
    else agg = agg === 'max-or-rank' ? 'max' : agg === 'min-or-rank' ? 'min' : y === '(count)' ? 'count' : 'sum';
  }

  /* Missing columns get a straight answer */
  const wanted = (column) => !table.columns.includes(column);
  if (y !== '(count)' && wanted(y)) return { ok: false, message: `I can’t find a “${y}” column in the pipeline output. Add it in Pipeline, or ask about something else.` };

  /* Nothing recognised at all */
  const understood = found.length || countWords || x || filters.length || wordedAgg || trend;
  if (!understood) {
    return { ok: false, message: `I couldn’t match that to your columns (${table.columns.join(', ')}). Try naming a measure and a column, like “revenue by country”, “top 3 categories by orders” or “how many orders were cancelled”.` };
  }

  /* Run it */
  const cfg = {
    type: trend ? 'line' : ranking || x ? (ranking ? 'bar' : 'column') : 'column',
    x: x || (dims.includes('channel') ? 'channel' : dims[0] || table.columns[0]),
    y,
    agg: y === '(count)' ? 'count' : agg === 'count' ? 'sum' : agg,
    split: '',
    sort: ranking ? (low && !high ? 'low' : 'high') : 'auto',
    limit: ranking ? limit : trend ? 0 : 12,
    avg: false,
    title: '',
    filters
  };
  if (filters.find((f) => f.values.length > 1) && x === filters.find((f) => f.values.length > 1).column) cfg.type = 'column';
  if (trend) cfg.limit = 0;

  const label = (column) => column.replace(/_/g, ' ');
  const measureLabel = y === '(count)' ? (table.columns.includes('order_id') ? 'orders' : 'rows') : label(y);
  const verb = cfg.agg === 'avg' ? (y === 'revenue' ? 'average order value' : `average ${measureLabel}${y === '(count)' ? '' : ' per row'}`) : cfg.agg === 'max' ? `highest ${measureLabel}` : cfg.agg === 'min' ? `lowest ${measureLabel}` : y === '(count)' ? measureLabel : `total ${measureLabel}`;

  reading.push(['Measure', y === '(count)' ? `count of ${measureLabel}` : `${cfg.agg === 'sum' ? 'sum' : cfg.agg === 'avg' ? 'average' : cfg.agg === 'max' ? 'highest' : 'lowest'} of ${label(y)}`]);
  if (x) reading.push(['Group by', trend && !foundDims.length ? 'month' : label(x)]);
  filters.forEach((f) => reading.push(['Only', f.startsWith ? `${label(f.column)} in ${f.startsWith}` : `${label(f.column)} = ${f.values.join(' or ')}`]));
  if (ranking) reading.push([low && !high ? 'Bottom' : 'Top', String(limit)]);

  const forWhat = filters.filter((f) => f.values.length === 1 || f.startsWith).map((f) => (f.startsWith ? `in ${f.startsWith}` : f.values[0])).join(', ');
  const fmt = (v) => (Number.isInteger(v) ? v.toLocaleString('en-US') : v.toLocaleString('en-US', { maximumFractionDigits: 2 }));
  const base = { ok: true, cfg, reading };

  if (!x) {
    const rows = table.rows.filter((row) => matches(row, filters));
    if (!rows.length) return { ok: false, message: `No rows match${forWhat ? ` “${forWhat}”` : ''}. Try another value.` };
    const values = y === '(count)' ? rows.map(() => 1) : rows.map((row) => Number(row[y])).filter((v) => !Number.isNaN(v));
    const result = nice(aggregate(values, y === '(count)' ? 'count' : cfg.agg));
    const answer = y === '(count)'
      ? `There ${result === 1 ? 'is' : 'are'} **${fmt(result)}** ${measureLabel}${forWhat ? ` (${forWhat})` : ''}.`
      : `The ${verb}${forWhat ? ` (${forWhat})` : ''} is **${fmt(result)}**, across ${rows.length.toLocaleString('en-US')} rows.`;
    return { ...base, scalar: result, answer };
  }

  const data = chartData(table, cfg);
  if (data.error) return { ok: false, message: data.error };
  if (!data.categories.length) return { ok: false, message: `No rows match${forWhat ? ` “${forWhat}”` : ''}. Try another value.` };
  const values = data.series[0].values;
  const labels = data.categories;
  const orderIdx = values.map((_, i) => i).sort((a, b) => values[b] - values[a]);
  const first = orderIdx[0];
  const last = orderIdx[orderIdx.length - 1];
  const everything = chartData(table, { ...cfg, limit: 0 });
  const whole = everything.error ? 0 : everything.series[0].values.reduce((a, b) => a + b, 0);
  const share = (v) => (whole > 0 && labels.length > 0 && (cfg.agg === 'sum' || cfg.agg === 'count') && everything.categories.length > 1 ? ` (${((v / whole) * 100).toFixed(1)}% of the total)` : '');
  let answer;
  if (trend) {
    const change = values.length > 1 && values[0] ? ((values.at(-1) - values[0]) / values[0]) * 100 : null;
    answer = `${verb[0].toUpperCase()}${verb.slice(1)} by month${forWhat ? ` (${forWhat})` : ''}: the busiest month is **${labels[first]}** at **${fmt(values[first])}**${change === null ? '' : `, and the last month is ${change >= 0 ? 'up' : 'down'} ${Math.abs(change).toFixed(1)}% on the first`}.`;
  } else if (ranking && limit === 1) {
    answer = `**${labels[0]}** is the ${low && !high ? 'lowest' : 'top'} ${xLabel} by ${measureLabel}${forWhat ? ` (${forWhat})` : ''}: **${fmt(values[0])}**${share(values[0])}.`;
  } else if (ranking) {
    answer = `${low && !high ? 'Bottom' : 'Top'} ${labels.length} ${plural(xLabel)} by ${verb}${forWhat ? ` (${forWhat})` : ''}: **${labels[0]}** ${low && !high ? 'is lowest' : 'leads'} with **${fmt(values[0])}**${share(values[0])}.`;
  } else if (labels.length === 1) {
    answer = `${verb[0].toUpperCase()}${verb.slice(1)} for ${labels[0]}${forWhat ? ` (${forWhat})` : ''}: **${fmt(values[0])}**.`;
  } else {
    answer = `${verb[0].toUpperCase()}${verb.slice(1)} by ${xLabel}${forWhat ? ` (${forWhat})` : ''}: **${labels[first]}** is highest at **${fmt(values[first])}**${share(values[first])}, and **${labels[last]}** is lowest at **${fmt(values[last])}**.`;
  }
  return { ...base, data, answer };
}
