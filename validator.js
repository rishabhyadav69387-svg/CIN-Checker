// CIN and LLPIN format validation, independent of the browser UI.
// Sources and the scope of these checks are documented in README.md.
export const STATES = Object.freeze({
  AN: 'Andaman & Nicobar Islands', AP: 'Andhra Pradesh', AR: 'Arunachal Pradesh',
  AS: 'Assam', BR: 'Bihar', CH: 'Chandigarh', CT: 'Chhattisgarh', CG: 'Chhattisgarh',
  DN: 'Dadra & Nagar Haveli', DH: 'Dadra & Nagar Haveli', DD: 'Daman & Diu',
  DL: 'Delhi', GA: 'Goa', GJ: 'Gujarat', HR: 'Haryana', HP: 'Himachal Pradesh',
  JK: 'Jammu & Kashmir', JH: 'Jharkhand', KA: 'Karnataka', KL: 'Kerala',
  LA: 'Ladakh', LH: 'Ladakh', LD: 'Lakshadweep', MP: 'Madhya Pradesh',
  MH: 'Maharashtra', PN: 'Maharashtra', MN: 'Manipur', ML: 'Meghalaya', MZ: 'Mizoram', NL: 'Nagaland',
  OR: 'Odisha', OD: 'Odisha', PB: 'Punjab', PY: 'Puducherry', RJ: 'Rajasthan',
  SK: 'Sikkim', TN: 'Tamil Nadu', TZ: 'Tamil Nadu', TG: 'Telangana', TS: 'Telangana', TR: 'Tripura',
  UP: 'Uttar Pradesh', UR: 'Uttarakhand', UK: 'Uttarakhand', UT: 'Uttarakhand', WB: 'West Bengal'
});
export const COMPANY_TYPES = Object.freeze({
  PLC: 'Public Limited Company', PTC: 'Private Limited Company', OPC: 'One Person Company',
  GOI: 'Government of India Company', SGC: 'State Government Company',
  NPL: 'Not-for-Profit / Section 8 Company', FLC: 'Public Limited Company (FLC)',
  FTC: 'Foreign Company Subsidiary (Private)', GAP: 'General Association (Public)',
  GAT: 'General Association (Private)', ULL: 'Unlimited Liability (Public)', ULT: 'Unlimited Liability (Private)'
});
export const MAX_LINES = 10000;
export const MAX_INPUT_LENGTH = 2000000;
export const MIN_YEAR = 1800; // Conservative plausibility bound; not an MCA registration rule.
export const NOT_ENCODED = 'Not encoded';
const own = (map, key) => Object.hasOwn(map, key);

export function validateIdentifier(input, line = 1, currentYear = new Date().getFullYear()) {
  const original = String(input).trim();
  // ASCII-only case conversion avoids expanding non-ASCII glyphs into valid letters.
  const id = original.replace(/[a-z]/g, c => c.toUpperCase());
  const base = { line, input: original, id, kind: 'Unknown', valid: false, errors: [],
    listing: null, state: null, year: null, companyType: null, industryCode: null,
    registration: null, stateCode: null, typeCode: null };
  if (!id) return { ...base, errors: ['Empty identifier.'] };
  // Do not silently split spreadsheet rows and lose their source line numbers.
  if (/^(?:[A-Z]{3}-\d{4}|[LU]\d{5}[A-Z]{2}\d{4}[A-Z]{3}\d{6})[\s,;|]+(?:[A-Z]{3}-\d{4}|[LU]\d{5})/.test(id)) {
    return { ...base, errors: ['Multiple identifiers detected. Paste one identifier per line.'] };
  }
  const errors = [];
  if (/\s/.test(id)) errors.push('Remove internal spaces or tabs; use one identifier per line.');
  // LLP-like inputs (including missing hyphen) get a targeted format message.
  const separator = id.indexOf('-');
  const llpLike = id.length < 14 && (separator >= 0 || /^[A-Z]{3}[^A-Z]/.test(id) || /^[A-Z]{3,}\d{1,5}$/.test(id));
  const cinLike = id.length >= 14 || (/^[LU]\d/.test(id) && separator !== 3);
  if (/^[A-Z]{3}(?:-|\d+$)/.test(id) || (llpLike && !cinLike)) {
    // Split at the actual separator so one missing character doesn't shift every field.
    const prefix = id.slice(0, separator < 0 ? 3 : separator);
    const suffix = separator >= 0 ? id.slice(separator + 1)
      : id.slice(/^...\d/.test(id) ? 3 : 4);
    if (!/^[A-Z]{3}$/.test(prefix)) errors.push('LLPIN must start with exactly three English letters before the hyphen.');
    if (separator < 0) errors.push('LLPIN position 4 must be a hyphen (-).');
    if (!/^\d{4}$/.test(suffix)) errors.push('LLPIN must end with exactly four digits after the hyphen.');
    return { ...base, kind: 'LLP', valid: errors.length === 0, errors,
      listing: NOT_ENCODED, state: NOT_ENCODED, year: NOT_ENCODED,
      companyType: 'Limited Liability Partnership', registration: errors.length ? null : id.slice(4) };
  }
  if (!cinLike && !llpLike) {
    return { ...base, errors: [...errors, 'Unrecognized identifier. Expected a 21-character CIN or an LLPIN in the form AAA-1234.'] };
  }
  if (id.length !== 21) errors.push(`CIN must contain exactly 21 characters (found ${id.length}).`);
  if (!/^[LU]/.test(id)) errors.push('CIN position 1 must be L (listed) or U (unlisted).');
  const industry = id.slice(1, 6), stateCode = id.slice(6, 8), year = id.slice(8, 12);
  const typeCode = id.slice(12, 15), registration = id.slice(15, 21);
  if (!/^\d{5}$/.test(industry)) errors.push('Industry code (positions 2–6) must be five digits.');
  if (!/^[A-Z]{2}$/.test(stateCode)) errors.push('State code (positions 7–8) must be two letters.');
  else if (!own(STATES, stateCode)) errors.push(`Unknown state code "${stateCode}" (positions 7–8).`);
  if (!/^\d{4}$/.test(year)) errors.push('Incorporation year (positions 9–12) must be four digits.');
  else if (+year < MIN_YEAR || +year > currentYear) errors.push(`Incorporation year must be between ${MIN_YEAR} and ${currentYear} (found ${year}).`);
  if (!/^[A-Z]{3}$/.test(typeCode)) errors.push('Company type (positions 13–15) must be three letters.');
  else if (!own(COMPANY_TYPES, typeCode)) errors.push(`Unknown company type "${typeCode}" (positions 13–15).`);
  if (!/^\d{6}$/.test(registration)) errors.push('Registration number (positions 16–21) must be six digits.');
  // A syntactically correct listing flag is decoded, not treated as live exchange status.
  return { ...base, kind: 'Company', valid: errors.length === 0, errors,
    listing: id[0] === 'L' ? 'Listed' : id[0] === 'U' ? 'Unlisted' : null,
    industryCode: /^\d{5}$/.test(industry) ? industry : null,
    state: own(STATES, stateCode) ? STATES[stateCode] : null, stateCode,
    year: /^\d{4}$/.test(year) ? year : null,
    companyType: own(COMPANY_TYPES, typeCode) ? COMPANY_TYPES[typeCode] : null, typeCode,
    registration: /^\d{6}$/.test(registration) ? registration : null };
}

export function validateBatch(text, currentYear = new Date().getFullYear()) {
  if (text.length > MAX_INPUT_LENGTH) throw new Error('Input is too large. Please split it into smaller batches.');
  const rows = [];
  for (const [i, raw] of text.split(/\r\n|\n|\r/).entries()) {
    if (!raw.trim()) continue;
    if (rows.length === MAX_LINES) throw new Error(`Please enter no more than ${MAX_LINES.toLocaleString('en-IN')} identifiers per batch.`);
    rows.push(validateIdentifier(raw, i + 1, currentYear));
  }
  return rows;
}

// CSV quoting and formula-injection protection for user-supplied values.
const csvCell = value => {
  let s = String(value ?? '');
  if (/^[\s\u0000-\u001f]*[=+@-]/.test(s)) s = "'" + s;
  return '"' + s.replaceAll('"', '""') + '"';
};
export function exportCsv(rows) {
  return [
    ['Line', 'Input', 'Normalized identifier', 'Format status', 'Entity', 'Listing', 'State', 'Year', 'Company type', 'Industry code', 'Registration number', 'Errors'],
    ...rows.map(r => [r.line, r.input, r.id, r.valid ? 'Valid format' : 'Invalid format', r.kind,
      r.valid ? r.listing : '', r.valid ? r.state : '', r.valid ? r.year : '',
      r.valid ? r.companyType : '', r.valid ? r.industryCode : '', r.valid ? r.registration : '', r.errors.join('; ')])
  ].map((row, i) => row.map((v, c) =>
    // Industry code and registration number: keep leading zeros in spreadsheets (digits only).
    i && (c === 9 || c === 10) && /^\d+$/.test(v ?? '') ? `"=""${v}"""` : csvCell(v)
  ).join(',')).join('\r\n');
}
