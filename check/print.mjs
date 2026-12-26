// Prints Markdown to PDF in many ways and looks for empty sheets and lost text.
// npm run build, npx astro preview, then: node check/print.mjs [address] [folder for the PDFs]
import { writeFile } from 'node:fs/promises';
import { chromium } from 'playwright';
import { getDocument, OPS } from 'pdfjs-dist/legacy/build/pdf.mjs';

const [base = 'http://localhost:4321', folder] = process.argv.slice(2);
const para = 'Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore. '.repeat(5);
const LAST = 'The very last words';
const TEXTS = {
  sample: null,
  long: `# Long\n\n${Array.from({ length: 30 }, (_, i) => `## Part ${i}\n\n${para}`).join('\n\n')}\n\n${LAST}`,
  'tall diagram': `\`\`\`mermaid\ngraph TD\n${Array.from({ length: 14 }, (_, i) => `N${i}[Step ${i}] --> N${i + 1}[Step ${i + 1}]`).join('\n')}\n\`\`\`\n\n${LAST}`,
  'long code': `\`\`\`\n${'one line\n'.repeat(120)}${LAST}\n\`\`\``,
  'long table': `| A | B |\n|---|---|\n${'| one | two |\n'.repeat(80)}\n${LAST}`,
  'a break first': `---pagebreak---\n\n# A\n\n---pagebreak---\n\n${LAST}`,
  'a break last': `# A\n\n${LAST}\n\n---pagebreak---\n`,
  'broken diagram': `# A\n\n\`\`\`mermaid\ngraph TD\nA[[-->\n\`\`\`\n\n${LAST}`,
};
const edge = { margin: { top: '10mm', right: '10mm', bottom: '10mm', left: '10mm' } };
const WAYS = {
  button: { button: true, preferCSSPageSize: true },
  menu: { preferCSSPageSize: true },
  'Letter in the printer': { format: 'Letter' },
  // Some browsers do not read @page: paper and margins are then the printer's own.
  'A4, no @page': { deaf: true, format: 'A4', ...edge },
  'Letter, no @page': { deaf: true, format: 'Letter', ...edge },
};
const browser = await chromium.launch();
const jobs = Object.entries(TEXTS).flatMap(([name, text]) => [1300, 390].map((width) => [name, text, width]));
const lines = await Promise.all(jobs.map(async ([name, text, width]) => {
  const page = await browser.newPage({ viewport: { width, height: 800 } });
  await page.addInitScript(() => { window.print = () => {}; });
  await page.route(/googletagmanager/, (r) => r.abort());
  await page.goto(`${base}/md2pdf/`);
  if (text) await page.fill('#editor', text);
  await page.waitForTimeout(3000);
  const out = [];
  for (const [way, { button, deaf, ...options }] of Object.entries(WAYS)) {
    if (button) { await page.click('#export-btn'); await page.waitForTimeout(800); }
    if (deaf) await page.evaluate(() => document.querySelectorAll('head style').forEach((s) => { if (s.textContent.startsWith('@page')) s.remove(); }));
    const pdf = await page.pdf(options);
    if (folder) await writeFile(`${folder}/${name}-${width}-${way}.pdf`.replaceAll(' ', '_'), pdf);
    const doc = await getDocument({ data: new Uint8Array(pdf), verbosity: 0 }).promise;
    const sheets = [];
    let all = '';
    for (let i = 1; i <= doc.numPages; i++) {
      const sheet = await doc.getPage(i);
      const words = (await sheet.getTextContent()).items.map((t) => t.str).join('');
      const pictures = (await sheet.getOperatorList()).fnArray.includes(OPS.paintImageXObject);
      all += words;
      sheets.push(words.trim() || pictures ? words.trim().length : 'EMPTY');
    }
    const bad = sheets.includes('EMPTY') || (text && !all.includes(LAST)) || all.includes('Get in touch') || all.includes('Why Use');
    out.push(`${bad ? 'BAD ' : 'ok  '} ${name}, ${width} px, ${way}: ${sheets.join(' ')}`);
  }
  await page.close();
  return out;
}));
await browser.close();
console.log(lines.flat().join('\n'));
const bad = lines.flat().filter((l) => l.startsWith('BAD')).length;
console.log(bad ? `${bad} went wrong` : 'No empty sheets and no lost text');
process.exitCode = bad ? 1 : 0;
