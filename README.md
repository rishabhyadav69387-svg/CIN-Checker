# CIN Checker

[Open the live checker](https://cin-checker-rishabh.foldedcouch128.chatgpt.site)

A browser-only bulk format checker for Indian Corporate Identity Numbers (CINs) and Limited Liability Partnership Identification Numbers (LLPINs). Built for the FileSure take-home project. No accounts, server, API keys, or databases are required.

## Run locally

Use Node.js 18+ (for testing/building) and Python 3 (for the optional local web server).

```bash
npm test
python3 -m http.server 8000
```

Open http://localhost:8000. Do not double-click index.html: ES modules need HTTP serving. In VS Code you can instead use a local static-server extension.

## Deployment

The root `index.html`, `styles.css`, `app.js`, and `validator.js` are the actual static site. GitHub Pages can deploy from the root of the main branch. For Netlify or Vercel, use build command `npm run build` and output directory `dist` (no external packages needed).

## What it does

- Paste a mixed list, one CIN or LLPIN per line. Leading/trailing whitespace and ASCII lowercase are normalized.
- Ignore blank lines; preserve original line numbers and duplicate entries.
- Validate each field independently and report multiple actionable errors.
- Decode CIN listing flag, industry code, state, incorporation year, company type and registration number.
- For an LLPIN, show the entity type and explicitly mark listing, state, and incorporation year as not encoded.
- Display summary counts, filter by valid/invalid, page through 50 rows at a time, and export all results to CSV.
- Accept up to 10,000 nonempty rows or 2,000,000 characters; reject larger batches rather than truncating.
- Data is processed locally in browser memory; output text uses DOM textContent and CSV formula prefixes are neutralized.

## Code structure

| File | Responsibility |
|---|---|
| index.html | Accessible document structure and form |
| styles.css | Responsive layout, desktop table and mobile result cards |
| validator.js | Pure validation functions, lookup maps, limits and CSV serialization |
| app.js | Form, UI state, result rendering, filters, pagination, CSV download |
| tests/validator.test.js | Node's built-in test runner |
| build.js | Copy static assets to dist for deployment |
| ai-chats/ | Place actual unedited exported AI conversations here |

## Visual asset

The centered bulk editor uses a blue and white palette with a yellow heading accent. The guide and FAQs follow the results. DM Sans is bundled locally under the license in fonts/OFL.txt. Include results.css and fonts/ when deploying from the root.

## Algorithm

For a CIN, the 0-based slices are `[0,1)`, `[1,6)`, `[6,8)`, `[8,12)`, `[12,15)`, and `[15,21)`. Each has a character/length check; state/type maps supply human-readable names. The year must have four digits, and the checker considers 1800–current year plausible. This lower bound is a conservative project policy, **not a statutory rule**. We do not check NIC membership or whether the serial number was assigned. The LLPIN pattern is exactly three ASCII letters, a hyphen and four digits; the incorrect-field messages are separate checks.

CIN and LLPIN recognition is heuristic for malformed values: a long or CIN-like entry is interpreted as a candidate CIN, a short letter/hyphen candidate as an LLPIN. Ambiguous inputs receive format guidance. A format check cannot establish existence, active status, or official registration. The app does not impose unsupported cross-field restrictions between listing flag and legal company type.

Time complexity O(n) in total input characters, storage O(n), with a maximum of 50 result rows in the DOM. All checks run client-side.

## Research and validation decisions

- Government of Delhi, Annual Survey of Industries manual (CIN segments and ownership codes): https://des.delhi.gov.in/sites/default/files/DES/generic_multiple_files/asi_manual_2022-23.pdf#page=23
- Financial Intelligence Unit – India, FINGate 2.0 reporting manual (CIN structure and ownership type codes): https://www.fiuindia.gov.in/pdfs/quicklinks/User_Manual_Reports_FINGate_Portal.pdf#page=70
- Ministry of Corporate Affairs, LLP Form 3 FAQs (LLPIN example, distinguishes CIN/LLPIN from other identifiers): https://mca.gov.in/content/mca/global/en/help-faq/faqs/e-filing2/revised-filing-steps-faqs-of-form-3-llp.html
- MCA monthly bulletin list of state abbreviations (including TS, CG, OD, UK, DH, LA): https://www.mca.gov.in/bin/dms/getdocument?mds=txTYdsRdDC%252BtNEfohyF1SQ%253D%253D&type=open#page=23
- State codes commonly encountered in CINs (including TG, CT, OR, UR, DN) and company codes, supplementary reference: https://ofinlegal.com/tools-calculators/cin-llpin-lookup/
- Alternative Uttarakhand UT code: https://learn.cspratik.com/docs/other-resources/state-codes-cin-format/
- Government of Ladakh enterprise published an actual LH CIN: https://cdnbbsr.s3waas.gov.in/s395192c98732387165bf8e396c0f2dad2/uploads/2026/10/202610291816992114.pdf

State validation accepts the reported abbreviations plus common CIN variants to avoid falsely rejecting older records. There is no claim that every supported alias is a currently issued CIN code. Historical territorial codes retain their legacy geographic names. FLC is described differently in two government references (financial lease as public limited versus public limited foreign company). The UI conservatively decodes it to public limited, keeping the FLC code visible. The map is easy to maintain if further official data becomes available.

## Test it yourself

Paste the following mixed batch, then check valid/invalid filter and download CSV:

```
L17110MH1973PLC019786
U74999LH2021GOI011282
aaa-1234
U12345ZZ2020PTC123456
AAA1234
U12345MH2099PTC123456
```

The first three should be valid formats; the last three should return useful errors. Test empty input, mobile width, a 10,000-line batch, duplicate lines, and a year beyond the current year. Verify the results yourself before submitting.

## Development

Built with ChatGPT assistance for the FileSure take-home project. This is an independent format checker. It does not query MCA records.

## Background photo

[Glass office towers on Unsplash](https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?w=1900&q=82) · [Unsplash License](https://unsplash.com/license). Served locally from towers.jpg.
