// Exclude a following line when the selection ends at its first column.
export function indent(text, start, end, outdent) {
  const first = text.slice(0, start).lastIndexOf('\n') + 1;
  const limit = text.indexOf('\n', Math.max(start, end - 1));
  const last = limit < 0 ? text.length : limit;
  const lines = text.slice(first, last).split('\n');
  let left = start;
  let right = end;
  const replacement = lines.map((line, index) => {
    const removed = outdent ? line.match(/^(?:\t| {1,2})/)?.[0].length ?? 0 : 0;
    const delta = outdent ? -removed : 2;
    if (index === 0) {
      left = Math.max(first, start + delta);
    }
    right += delta;
    return outdent ? line.slice(removed) : '  ' + line;
  });
  return { text: text.slice(0, first) + replacement.join('\n') + text.slice(last),
    start: left, end: Math.max(left, right) };
}
