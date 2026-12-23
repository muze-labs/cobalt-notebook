// Accept only a direct call with one literal. Never run author input to
// discover an argument. Keep strings quoted when rebuilding a call.
export function controlCall(source) {
  const match = /^\$\.([a-zA-Z_]\w{0,63})\(\s*(.*?)\s*\)\s*;?$/.exec(source.trim());
  if (!match) {
    return;
  }
  const [, fn, literal] = match;
  try {
    const argument = /^'[^'\\\r\n]*'$/.test(literal)
      ? literal.slice(1, -1) : JSON.parse(literal);
    // The line editor trims values. Never silently change a call.
    if (typeof argument === 'string') {
      if (argument && argument.trim() === argument && !/[\r\n]/.test(argument)) {
        return { fn, argument };
      }
    }
    else if (Number.isFinite(argument) && !Object.is(argument, -0)) {
      return { fn, argument };
    }
  }
  catch {
    // Expressions and multiple arguments stay in the console.
  }
}

export function callSource(fn, argument) {
  return '$.' + fn + '(' + JSON.stringify(argument) + ')';
}

export function choiceLines(choices) {
  return choices.map(({ label, argument }) => label + ' = ' + argument).join('\n');
}

export function parseChoices(lines, numeric) {
  return lines.split('\n').filter(line => line.trim()).map(line => {
    const separator = line.indexOf('=');
    const label = line.slice(0, separator).trim();
    const raw = line.slice(separator + 1).trim();
    if (separator < 1 || !label || !raw || (numeric && !Number.isFinite(Number(raw)))) {
      throw new Error('control: Give each choice a label = ' +
        (numeric ? 'number.' : 'text value.'));
    }
    return { label, argument: numeric ? Number(raw) : raw };
  });
}

export function controlValue({ fn, numeric, text, button, choices, initial }) {
  if (!text.trim() || !button.trim() || !/^[a-zA-Z_]\w{0,63}$/.test(fn)) {
    throw new Error('control: Check the question, button and function name.');
  }
  for (const { label, argument } of choices) {
    const valid = numeric ? Number.isFinite(argument)
      : argument && argument.trim() === argument && !/[\r\n]/.test(argument);
    if (!valid || !label || label.trim() !== label || /[=\r\n]/.test(label)) {
      throw new Error('control: Invalid choice.');
    }
  }
  if (new Set(choices.map(choice => choice.label)).size !== choices.length) {
    throw new Error('control: Give each choice a different label.');
  }
  if (!Number.isInteger(initial) || !choices[initial]) {
    throw new Error('control: Choose a valid default row.');
  }
  return { text: text.trim(), fn, button: button.trim(), numeric, choices, initial };
}
