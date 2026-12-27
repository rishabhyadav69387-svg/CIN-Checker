import test from 'node:test';
import assert from 'node:assert/strict';
import { validateIdentifier as v, validateBatch, exportCsv, STATES, COMPANY_TYPES, MAX_LINES, MAX_INPUT_LENGTH } from '../validator.js';

test('decodes the assignment example, preserving leading zeroes', () => {
  const r = v('L17110MH1973PLC019786');
  assert.equal(r.valid, true); assert.equal(r.kind, 'Company'); assert.equal(r.listing, 'Listed');
  assert.equal(r.state, 'Maharashtra'); assert.equal(r.year, '1973');
  assert.equal(r.companyType, 'Public Limited Company'); assert.equal(r.registration, '019786');
  assert.equal(r.industryCode, '17110');
});
test('private unlisted, OPC, government and not-for-profit', () => {
  for (const type of Object.keys(COMPANY_TYPES)) {
    const r = v('U12345TR2020' + type + '000123');
    assert.equal(r.valid, true, type); assert.equal(r.listing, 'Unlisted'); assert.equal(r.companyType, COMPANY_TYPES[type]);
  }
});
test('all supported state codes decode, including variants', () => {
  for (const code of Object.keys(STATES)) {
    const r = v('U12345' + code + '2020PTC123456');
    assert.equal(r.valid, true, code); assert.equal(r.state, STATES[code]);
  }
  assert.equal(v('U74999LH2021GOI011282').state, 'Ladakh');
});
test('normalizes ASCII lowercase and border whitespace only', () => {
  assert.equal(v('  l17110mh1973plc019786\t').id, 'L17110MH1973PLC019786');
  assert.equal(v('L17110 MH1973PLC019786').valid, false);
  assert.equal(v('U12345MK2020PTC123456').valid, false);
});
test('LLPIN reports non-encoded fields', () => {
  const r = v('aaa-1234'); assert.equal(r.valid, true); assert.equal(r.kind, 'LLP');
  assert.equal(r.listing, 'Not encoded'); assert.equal(r.state, 'Not encoded'); assert.equal(r.year, 'Not encoded');
  assert.equal(r.companyType, 'Limited Liability Partnership');
});
test('LLPIN missing hyphen, wrong letters, extra digits, wrong separator', () => {
  for (const id of ['AAA1234','AB1-1234','AAA-12345','AAA_1234','AAA-12A4','AA-1234','AAA--1234']) assert.equal(v(id).valid, false, id);
  assert.match(v('AAA1234').errors.join(' '), /hyphen/);
});
test('CIN missing/excess characters and bad listing flag', () => {
  assert.match(v('L17110MH1973PLC01978').errors.join(' '), /21 characters/);
  assert.match(v('L17110MH1973PLC0197867').errors.join(' '), /21 characters/);
  assert.match(v('X17110MH1973PLC019786').errors.join(' '), /position 1/);
});
test('unknown state and type produce distinct errors', () => {
  assert.match(v('U12345ZZ2020PTC123456').errors.join(' '), /Unknown state code/);
  assert.match(v('U12345MH2020XYZ123456').errors.join(' '), /Unknown company type/);
});
test('non-digit industry, year and registration return multiple actionable errors', () => {
  const r = v('U12A45MH20B0PTC123A56'); assert.equal(r.valid,false);
  for (const part of ['Industry code','Incorporation year','Registration number']) assert.ok(r.errors.some(e => e.includes(part)));
});
test('future and implausibly old years rejected; historical years accepted', () => {
  assert.equal(v('U12345MH2027PTC123456', 1, 2026).valid, false);
  assert.equal(v('U12345MH0000PTC123456', 1, 2026).valid, false);
  assert.equal(v('U12345MH1850PTC123456', 1, 2026).valid, true);
  assert.equal(v('U12345MH2026PTC123456', 1, 2026).valid, true);
});
test('empty, punctuation and unrecognized identifier', () => {
  assert.equal(v('   ').valid, false);
  assert.deepEqual(validateBatch('\n \t\n'), []);
  assert.equal(v('<script>alert(1)</script>').valid,false);
  assert.equal(v('123456').valid,false);
});
test('mixed newline styles, original line numbers, and duplicates', () => {
  const rows = validateBatch('AAA-1234\r\n\r\nL17110MH1973PLC019786\rAAA-1234');
  assert.deepEqual(rows.map(r => r.line), [1,3,4]); assert.equal(rows.length,3);
});
test('large batch supported without truncation; over-limit throws', () => {
  const input = Array(MAX_LINES).fill('AAA-1234').join('\n');
  assert.equal(validateBatch(input).length, MAX_LINES);
  assert.throws(() => validateBatch(input + '\nAAA-1234'), /10,000/);
  assert.throws(() => validateBatch('A'.repeat(MAX_INPUT_LENGTH+1)), /too large/);
});
test('CSV quoted values, formula-injection defense, invalid details not asserted', () => {
  const csv = exportCsv(validateBatch('AAA-1234\n=1+1\nU12345ZZ2020PTC123456'));
  assert.ok(csv.includes('"Not encoded"')); assert.ok(csv.includes('"\'=1+1"'));
  assert.ok(csv.includes('Unknown state code ""ZZ""'));
});
test('ordinary words are not reported as LLPs', () => {
  for (const word of ['hello', 'constructor']) assert.equal(v(word).kind, 'Unknown', word);
});
test('CSV keeps leading zeros in industry code and registration number', () => {
  const csv = exportCsv(validateBatch('U01110MH1973PTC019786'));
  assert.ok(csv.includes('"=""01110"""')); assert.ok(csv.includes('"=""019786"""'));
});
test('a missing or incorrect LLPIN hyphen does not invalidate four correct digits', () => {
  for (const id of ['AAA1234', 'AAA_1234', 'AAA/1234']) {
    const r = v(id);
    assert.equal(r.valid, false);
    assert.equal(r.errors.length, 1);
    assert.match(r.errors[0], /hyphen/);
  }
});
test('incorrect LLPIN prefixes are diagnosed independently of the suffix', () => {
  for (const id of ['L1A-1234', 'U12-1234', 'AB-1234', 'ABCD-1234']) {
    const r = v(id);
    assert.equal(r.kind, 'LLP');
    assert.equal(r.valid, false);
    assert.equal(r.errors.length, 1);
    assert.match(r.errors[0], /three English letters/);
  }
});
test('a shifted or repeated separator never produces a valid LLPIN', () => {
  for (const id of ['AAA--1234', 'A-AA1234', 'AAA-1234-', 'AAA-01234', 'AAA-123']) {
    assert.equal(v(id).valid, false, id);
  }
  assert.equal(v('AAA-0001').registration, '0001');
});

test('an overlong LLPIN suffix gets a digit-count error even at CIN length', () => {
  for (const id of ['AAA-1234567890', 'ABC-12345678901234567']) {
    const r = v(id);
    assert.equal(r.kind, 'LLP');
    assert.equal(r.valid, false);
    assert.equal(r.errors.length, 1);
    assert.match(r.errors[0], /four digits/);
  }
});
