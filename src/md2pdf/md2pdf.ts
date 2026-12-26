import { marked } from 'marked';

const byId = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const editor = byId<HTMLTextAreaElement>('editor');
const preview = byId('preview');
const target = byId('render-target');
const size = byId<HTMLSelectElement>('paper-size');
const fit = byId<HTMLInputElement>('fit-diagrams');

/** Millimetres. */
const SIZES = { a4: { name: 'A4', width: 210, height: 297 }, letter: { name: 'letter', width: 215.9, height: 279.4 } };
const MARGIN = 20;
const px = (mm: number) => (mm * 96) / 25.4;

// The paper for the printer. It is always here, so that the browser's own menu prints the same as the button.
const sheet = document.head.appendChild(document.createElement('style'));

const outer = (el: Element) => {
  const s = getComputedStyle(el);
  return (el as HTMLElement).offsetHeight + (parseFloat(s.marginTop) || 0) + (parseFloat(s.marginBottom) || 0);
};
const isBreak = (el?: Element) => !!el?.classList.contains('pagebreak');

/** Which blocks go on which page. A heading stays with what follows it. */
function split(room: number): Element[][] {
  const all = [...target.children];
  const pages: Element[][] = [];
  let page: Element[] = [];
  let used = 0;
  const turn = () => { pages.push(page); page = []; used = 0; };
  all.forEach((el, i) => {
    if (isBreak(el)) {
      // A break before anything else would only make an empty first page.
      if (page.length || pages.length) turn();
      return;
    }
    const height = outer(el);
    const next = /^H[1-6]$/.test(el.tagName) && all[i + 1] && !isBreak(all[i + 1]) ? outer(all[i + 1]) : 0;
    if (used > 0 && used + height + next > room) turn();
    page.push(el);
    used += height;
  });
  if (page.length || !pages.length) pages.push(page);
  return pages;
}

function show(pages: Element[][], width: number, height: number) {
  const room = preview.clientWidth - 40;
  const scale = Math.min(1, room / width);
  preview.replaceChildren(...pages.map((blocks, i) => {
    const paper = document.createElement('div');
    paper.className = 'paper md';
    paper.append(...blocks.map((b) => b.cloneNode(true)));
    const count = document.createElement('div');
    count.className = 'paper-count';
    count.textContent = `${i + 1} / ${pages.length}`;
    paper.append(count);
    Object.assign(paper.style, { width: `${width}px`, minHeight: `${height}px`, transform: `scale(${scale})`, marginTop: '20px', marginLeft: `${Math.max(0, (room - width * scale) / 2)}px` });
    return paper;
  }));
  // A scaled page still takes up its full height.
  for (const paper of preview.children as HTMLCollectionOf<HTMLElement>) paper.style.marginBottom = `${-paper.offsetHeight * (1 - scale)}px`;
}

let diagrams = 0;
let run = 0;
async function render() {
  const mine = ++run;
  const paper = SIZES[size.value as keyof typeof SIZES];
  const width = px(paper.width - 2 * MARGIN);
  const height = px(paper.height - 2 * MARGIN);
  sheet.textContent = `@page { size: ${paper.name}; margin: 0; }`;

  const html = (await marked.parse(editor.value))
    .replace(/<hr>\s*<p>\s*pagebreak---\s*<\/p>/gi, '<div class="pagebreak"></div>');
  if (mine !== run) return;
  target.style.width = `${width}px`;
  target.innerHTML = html;
  target.querySelectorAll('p, hr').forEach((el) => {
    if (!/^(---|\u2014)pagebreak(---|\u2014)$/i.test(el.textContent.trim())) return;
    const mark = document.createElement('div');
    mark.className = 'pagebreak';
    el.replaceWith(mark);
  });

  const nodes = [...target.querySelectorAll('pre > code.language-mermaid')].map((code) => {
    const box = document.createElement('div');
    box.className = 'mermaid';
    box.id = `mermaid-${diagrams++}`;
    box.textContent = code.textContent;
    code.parentElement!.replaceWith(box);
    return box;
  });
  if (nodes.length) {
    const { default: mermaid } = await import('mermaid');
    mermaid.initialize({ startOnLoad: false, theme: 'default' });
    // While somebody types a diagram it is often wrong. The rest of the page is shown all the same.
    await mermaid.run({ nodes, suppressErrors: true });
  }
  await Promise.all([...target.querySelectorAll('img')].map((i) => i.decode().catch(() => {})));
  if (mine !== run) return;

  const most = height * 0.85;
  target.querySelectorAll<SVGElement>('.mermaid svg[viewBox]').forEach((svg) => {
    svg.removeAttribute('height');
    svg.removeAttribute('width');
    Object.assign(svg.style, { width: '100%', height: 'auto', maxHeight: '' });
    if (fit.checked && svg.getBoundingClientRect().height > most) Object.assign(svg.style, { width: 'auto', maxHeight: `${most}px` });
  });
  show(split(height), px(paper.width), px(paper.height));
}

let timer = 0;
const soon = (ms: number) => { clearTimeout(timer); timer = window.setTimeout(render, ms); };
editor.addEventListener('input', () => soon(300));
window.addEventListener('resize', () => soon(200));
size.addEventListener('change', render);
fit.addEventListener('change', render);
byId('export-btn').addEventListener('click', async () => { clearTimeout(timer); await render(); window.print(); });
byId('pagebreak-btn').addEventListener('click', () => {
  editor.focus();
  // The old command is the only one that undo knows about.
  document.execCommand('insertText', false, '\n\n---pagebreak---\n\n');
  soon(0);
});

// A scale left on the pages makes Chrome print pictures of the text instead of text.
let scales: string[] = [];
const papers = () => [...preview.children] as HTMLElement[];
window.addEventListener('beforeprint', () => { scales = papers().map((p) => p.style.transform); papers().forEach((p) => (p.style.transform = '')); });
window.addEventListener('afterprint', () => papers().forEach((p, i) => (p.style.transform = scales[i] ?? '')));

// The two sides scroll together. Only the side somebody scrolls leads.
let leader: HTMLElement = editor;
for (const [a, b] of [[editor, preview], [preview, editor]]) {
  for (const type of ['pointerenter', 'pointerdown', 'focus']) a.addEventListener(type, () => (leader = a));
  a.addEventListener('scroll', () => { if (leader === a) b.scrollTop = (a.scrollTop / (a.scrollHeight - a.clientHeight || 1)) * (b.scrollHeight - b.clientHeight); });
}

render();
