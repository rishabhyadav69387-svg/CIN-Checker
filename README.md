# CINcheck · CIN & LLPIN Checker

**[Open the live checker on Vercel](https://cin-checker-five.vercel.app/)** · [Format guide](https://cin-checker-five.vercel.app/#format-guide) · [FAQs](https://cin-checker-five.vercel.app/#faq)

Check a mixed list of Indian company and LLP identifiers in your browser. CINcheck explains errors by line, decodes valid CINs and exports the complete batch to CSV. No sign-in or API key is required.

**A valid format does not prove registration or active status.** Confirm official records with the [Ministry of Corporate Affairs](https://www.mca.gov.in/).

## Try a batch

Paste these three lines into the checker and select **Check identifiers**. You can also select **Load sample**.

```text
L17110MH1973PLC019786
AAA-1234
U12345ZZ2020PTC123456
```

| Line | Expected result |
| --- | --- |
| 1 | Valid CIN · Listed public limited company · Maharashtra · 1973 |
| 2 | Valid LLPIN · The number does not encode state, incorporation year or listing status |
| 3 | Invalid CIN · Unrecognized state code `ZZ` |

Select **Invalid** to find entries to correct. **Download CSV** exports every result, including rows outside the current filter or page.

## How validation works

The checker trims each line, converts lowercase ASCII letters to uppercase and skips blank lines. It keeps duplicates and original line numbers so you can match errors to your source file.

| CIN segment | Example | Meaning |
| --- | --- | --- |
| 1 | `L` | Listed (`L`) or unlisted (`U`) |
| 2–6 | `17110` | Industry code |
| 7–8 | `MH` | State or union territory |
| 9–12 | `1973` | Incorporation year |
| 13–15 | `PLC` | Company type |
| 16–21 | `019786` | Registration number |

An LLPIN consists of three ASCII letters, a hyphen and four digits. For malformed entries, the checker uses length and character patterns to choose the most relevant error messages.

- **Limits** — Up to 10,000 nonempty lines and 2,000,000 characters per batch. Larger batches trigger an error without truncating the input.
- **Scope** — Years from 1800 through the current year pass a plausibility check. The lower bound is a project decision. The checker does not verify industry code assignments or issued registration numbers.
- **Privacy** — Validation and CSV generation run locally. The app renders input as text and guards against spreadsheet formula prefixes in CSV exports.
- **Performance** — Processing time and memory scale linearly with input size. The page renders up to 50 results at once.

## Run locally

Use Node.js 18 or newer and Python 3. The project has no external npm dependencies.

```bash
git clone https://github.com/rishabhyadav69387-svg/CIN-Checker.git
cd CIN-Checker
npm test
npm run build
python3 -m http.server 8000 --directory dist
```

Open [localhost:8000](http://localhost:8000/). On Windows, use `py -m http.server 8000 --directory dist` if Python is installed through the Windows launcher. Run the build again after editing the source files.

## Deployment

The public site runs at [cin-checker-five.vercel.app](https://cin-checker-five.vercel.app/). To deploy a copy on Vercel, import the repository, use `npm run build` as the build command and set the output directory to `dist`. No environment variables are required.

## Project structure

| Path | Purpose |
| --- | --- |
| `index.html` | Input form, results, format guide and FAQs |
| `styles.css`, `results.css` | Responsive layouts and result cards |
| `validator.js` | Format checks, code tables, batch limits and CSV serialization |
| `app.js` | Input handling, filters, pagination, downloads and sharing |
| `tests/validator.test.js` | Automated checks using the Node.js test runner |
| `build.js` | Copies static files into `dist/` |
| `ai-chats/` | Submission folder for original AI chat exports |

## Research and validation decisions

- Government of Delhi, Annual Survey of Industries manual (section 3.3.3, PDF pages 23–24, CIN segments and ownership codes): https://des.delhi.gov.in/sites/default/files/DES/generic_multiple_files/asi_manual_2022-23.pdf#page=23
- Ministry of Corporate Affairs, LLP Form 3 FAQs (LLPIN example, distinguishes CIN/LLPIN from other identifiers): https://mca.gov.in/content/mca/global/en/help-faq/faqs/e-filing2/revised-filing-steps-faqs-of-form-3-llp.html
- MCA monthly bulletin list of state abbreviations (including TS, CG, OD, UK, DH, LA): https://www.mca.gov.in/bin/dms/getdocument?mds=txTYdsRdDC%252BtNEfohyF1SQ%253D%253D&type=open#page=23
- State codes commonly encountered in CINs (including TG, CT, OR, UR, DN) and company codes, supplementary reference: https://ofinlegal.com/tools-calculators/cin-llpin-lookup/
- Alternative Uttarakhand UT code: https://learn.cspratik.com/docs/other-resources/state-codes-cin-format/
- Government of Ladakh enterprise published an actual LH CIN: https://cdnbbsr.s3waas.gov.in/s395192c98732387165bf8e396c0f2dad2/uploads/2026/10/202610291816992114.pdf

- Pune (`PN`, Maharashtra) appears in [Bajaj Auto's published results](https://www.bajajauto.com/-/media/images/bajajauto/media-kit/press-release/disclosures/disclosures-_-exchange-intimations/2022-2023/balresults31032022.pdf).
- Coimbatore (`TZ`, Tamil Nadu) appears in [LMW's CIN change notice](https://www.lmwglobal.com/investors/leadership/board-of-directors.html).

State validation accepts the reported abbreviations plus common CIN variants to avoid falsely rejecting older records. There is no claim that every supported alias is a currently issued CIN code. Historical territorial codes retain their legacy geographic names. FLC is described differently in two government references (financial lease as public limited versus public limited foreign company). The UI conservatively decodes it to public limited, keeping the FLC code visible. The map is easy to maintain if further official data becomes available.

## Credits

Built with ChatGPT assistance for the FileSure take-home project. CINcheck is an independent format checker.

- [DM Sans license](fonts/OFL.txt)
- [Glass office towers on Unsplash](https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?w=1900&q=82) · [Unsplash License](https://unsplash.com/license). Served locally from towers.jpg.
