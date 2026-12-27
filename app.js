import { validateBatch, exportCsv, MAX_LINES, MAX_INPUT_LENGTH, NOT_ENCODED } from './validator.js';
const $ = id => document.getElementById(id);
const input = $('identifiers'), form = $('checker-form'), frame = input.closest('.textarea-frame');
const tabs = [...document.querySelectorAll('[data-filter]')];
const PAGE_SIZE = 50;
const examples = [
  'L17110MH1973PLC019786', 'U72900KA2020PTC123456', 'U74999TG2022OPC123456',
  'AAA-1234', 'U12345ZZ2020PTC123456', 'ABC1234', 'L12345MH2099PLC123456'
].join('\n');
let rows = [], filter = 'all', page = 1, lastChecked = null;
const number = n => n.toLocaleString('en-IN');
function showError(message = '') {
  $('input-error').textContent = message;
  $('input-error').hidden = !message;
  frame.classList.toggle('invalid', !!message);
  input.setAttribute('aria-invalid', String(Boolean(message)));
}
function updateCount() {
  const lines = input.value.split(/\r\n|\n|\r/);
  const count = lines.filter(s => s.trim()).length;
  // Keep the editor's line-number gutter aligned with the input. Limit its
  // size for oversized input; validation still reports the actual batch limit.
  $('line-numbers').textContent = Array.from({length: Math.min(MAX_LINES + 1, Math.max(7, lines.length))}, (_, i) => i + 1).join('\n');
  $('line-numbers').style.transform = `translateY(-${input.scrollTop}px)`;
  $('line-count').textContent = `${number(count)} identifier${count === 1 ? '' : 's'}`;
  if (count > MAX_LINES || input.value.length > MAX_INPUT_LENGTH) showError('This batch is too large. Split your input into batches of up to 10,000 identifiers.');
  else showError();
  // Never export results that no longer match the input.
  $('export').disabled = lastChecked !== null && input.value !== lastChecked;
  if (lastChecked !== null && input.value !== lastChecked) {
    $('result-subtitle').textContent = 'Input changed. Check again to refresh the results.';
  } else if (lastChecked !== null) {
    $('result-subtitle').textContent = 'Format checks and decoded details for your input.';
  }
}
function node(tag, className, text) {
  const el = document.createElement(tag);
  if (className) el.className = className;
  if (text !== undefined) el.textContent = text;
  return el;
}
function cell(tr, label, value, className) {
  const td = node('td'); td.dataset.label = label;
  if (value instanceof Node) td.append(value);
  else td.append(node('span', className, value ?? '—'));
  tr.append(td); return td;
}
function makeRow(r) {
  const tr = node('tr'), id = node('div');
  id.append(node('span', 'identifier', r.id.length > 180 ? r.id.slice(0, 177) + '…' : r.id), node('span', 'row-meta', `Line ${r.line}` + (r.input !== r.id ? ' · Case normalized' : '')));
  cell(tr, 'Identifier', id);
  const info = node('div');
  info.append(node('span', 'status ' + (r.valid ? 'valid' : 'invalid'), r.valid ? '✓ Valid' : '× Invalid'), node('span', 'row-meta', r.kind));
  cell(tr, 'Status', info);
  for (const [label, value] of [['Listing', r.listing], ['State', r.state], ['Year', r.year]]) {
    cell(tr, label, r.valid ? value : '—', r.valid && value === NOT_ENCODED ? 'not-encoded' : '');
  }
  if (r.valid) {
    const type = node('div'); type.append(node('span', '', r.companyType));
    if (r.kind === 'Company') type.append(node('span','row-meta', `${r.typeCode} · Industry ${r.industryCode} · ROC ${r.registration}`));
    cell(tr, 'Company type', type);
  } else {
    const list = node('ul', 'errors');
    for (const message of r.errors) list.append(node('li', '', message));
    cell(tr, 'Issues', list);
  }
  return tr;
}
function renderPage() {
  const chosen = rows.filter(r => filter === 'all' || (filter === 'valid' ? r.valid : !r.valid));
  const pages = Math.max(1, Math.ceil(chosen.length / PAGE_SIZE));
  page = Math.min(pages, Math.max(1, page));
  const start = (page - 1) * PAGE_SIZE, end = Math.min(start + PAGE_SIZE, chosen.length);
  const fragment = document.createDocumentFragment();
  chosen.slice(start, end).forEach(r => fragment.append(makeRow(r)));
  $('result-rows').replaceChildren(fragment);
  $('no-filter').hidden = chosen.length !== 0;
  $('page-label').textContent = chosen.length ? `Showing ${number(start + 1)}–${number(end)} of ${number(chosen.length)}` : '0 results';
  $('pagination').hidden = pages === 1;
  $('page-number').textContent = `Page ${page} of ${pages}`;
  $('prev').disabled = page === 1; $('next').disabled = page === pages;
  for (const tab of tabs) tab.setAttribute('aria-pressed', String(tab.dataset.filter === filter));
}
function renderResults() {
  const valid = rows.filter(r => r.valid).length, invalid = rows.length - valid;
  $('empty').hidden = rows.length > 0; $('results-body').hidden = rows.length === 0;
  $('export').hidden = rows.length === 0;
  $('result-subtitle').textContent = rows.length ? 'Format checks and decoded details for your input.' : 'Review the validity and details of each identifier.';
  $('total-stat').textContent = number(rows.length); $('valid-stat').textContent = number(valid);
  $('invalid-stat').textContent = number(invalid);
  $('all-count').textContent = number(rows.length); $('valid-count').textContent = number(valid); $('invalid-count').textContent = number(invalid);
  $('announcement').textContent = `${number(rows.length)} identifier${rows.length === 1 ? '' : 's'} checked: ${valid} valid, ${invalid} invalid.`;
  filter = 'all'; page = 1; renderPage();
}
input.addEventListener('input', updateCount);
input.addEventListener('scroll', () => {
  $('line-numbers').style.transform = `translateY(-${input.scrollTop}px)`;
});
$('example').addEventListener('click', () => { input.value = examples; updateCount(); input.focus(); });
$('clear').addEventListener('click', () => { input.value = ''; rows = []; lastChecked = null; updateCount(); renderResults(); input.focus(); });
form.addEventListener('submit', e => {
  e.preventDefault();
  try {
    const nextRows = validateBatch(input.value);
    if (!nextRows.length) { showError('Enter at least one CIN or LLPIN to get started.'); input.focus(); return; }
    showError(); rows = nextRows; lastChecked = input.value; $('export').disabled = false; renderResults();
    $('results').scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
  } catch (error) { showError(error.message); input.focus(); }
});
tabs.forEach(tab => tab.addEventListener('click', () => { filter = tab.dataset.filter; page = 1; renderPage(); }));
$('prev').addEventListener('click', () => { page--; renderPage(); });
$('next').addEventListener('click', () => { page++; renderPage(); });
$('export').addEventListener('click', () => {
  const blob = new Blob(['\uFEFF', exportCsv(rows)], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob), a = document.createElement('a');
  a.href = url; a.download = 'cin-check-results.csv'; document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
});
updateCount();
