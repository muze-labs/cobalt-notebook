import { readFile } from 'node:fs/promises';
import { openNotebook, follow } from '../../src/notebook/document.mjs';
import { stylesheet } from './source.mjs';

const fonts = [
  ['@fontsource-variable/quicksand', 'quicksand-latin-wght-normal', 'Quicksand', '300 700'],
  ['@fontsource/alegreya-sans', 'alegreya-sans-latin-400-normal', 'Alegreya Sans', '400'],
  ['@fontsource/alegreya-sans', 'alegreya-sans-latin-700-normal', 'Alegreya Sans', '700']
];

// Resolve only the two reviewed, local notebook fixtures. The report
// references a specific revision even after the guide acquires more.
export async function designSheet() {
  const notebook = async file => openNotebook(await readFile('demos/' + file, 'utf8'));
  const guide = await notebook('the-ds.ttl');
  const report = await notebook('weekend-tickets.ttl');
  const link = report.current.links.find(item => item.target === guide.id);
  const css = stylesheet(follow(link, guide).markdown);
  if (!css || /@import|<\/style/i.test(css)) {
    throw new Error('views: Expected the reviewed offline stylesheet.');
  }
  return css + '\n' + await notebookFonts();
}

export async function notebookFonts() {
  const styles = [];
  const licences = new Set();
  for (const [pkg, file, family, weight] of fonts) {
    const root = new URL('../../node_modules/' + pkg + '/', import.meta.url);
    licences.add(await readFile(new URL('LICENSE', root), 'utf8'));
    const bytes = await readFile(new URL('files/' + file + '.woff2', root));
    styles.push(`@font-face{font-family:"${family}";font-weight:${weight};
      font-display:swap;src:url(data:font/woff2;base64,${bytes.toString('base64')})}`);
  }
  styles.push('/* ' + [...licences].join('\n') + ' */');
  return styles.join('\n');
}
