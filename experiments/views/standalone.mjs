import { openNotebook, revise, follow } from '../../src/notebook/document.mjs';
import { ada } from '../field-note/authors.mjs';
import { salesFrom, stylesheet } from './source.mjs';
import { rewrite, sections } from './css.mjs';
import guideText from '../../demos/the-ds.ttl';
import reportText from '../../demos/weekend-tickets.ttl';
import weekendText from '../../demos/the-540-weekend.ttl';

export function example() {
  const guide = openNotebook(guideText);
  const report = openNotebook(reportText).current;
  const styleLink = report.links.find(item => item.target === guide.id);
  const { markdown } = follow(styleLink, guide);
  const original = stylesheet(markdown);
  const editions = new Map();

  async function guideSource(css) {
    if (css === original) {
      return guideText;
    }
    const source = rewrite(markdown, sections(css));
    const key = 'cobalt.views.' + report.id + '.edition.' + css;
    let cached = editions.get(key);
    try {
      cached ??= localStorage.getItem(key);
    }
    catch {
      // The in-memory pair can still be exported without device storage.
    }
    if (cached) {
      const saved = openNotebook(cached);
      if (saved.id === guide.id && saved.current.markdown === source &&
          saved.current.parent === styleLink.at) {
        return cached;
      }
    }
    const text = await revise(guideText, ada, { markdown: source, description: 'Guide style' });
    editions.set(key, text);
    try {
      localStorage.setItem(key, text);
    }
    catch {
      // Keep the new edition in this tab.
    }
    return text;
  }

  async function reportSource(css) {
    if (css === original) {
      return reportText;
    }
    const adopted = openNotebook(await guideSource(css));
    const links = report.links.map(link => link.target === guide.id
      ? { target: guide.id, at: adopted.current.id } : link);
    return revise(reportText, ada, { links, description: 'Adopt The DS' });
  }

  return {
    key: report.id, title: report.markdown.split('\n')[0].slice(2),
    markdown, sales: salesFrom(weekendText, report.links.find(item => item !== styleLink)),
    guideSource, reportSource, applied: original
  };
}
