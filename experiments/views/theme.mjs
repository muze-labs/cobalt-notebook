export const colours = {
  Cobalt: '#1e40cc', Pine: '#006652', Plum: '#753455', Ember: '#b83919'
};
export const faces = {
  Alegreya: "'Alegreya Sans', sans-serif",
  Quicksand: "'Quicksand', sans-serif",
  Georgia: 'Georgia, serif'
};
export const defaults = { radius: 2, colour: 'Cobalt', face: 'Alegreya' };

export function themeFrom(css) {
  const property = name => css.match(new RegExp(name + ':([^;}]+)'))?.[1].trim();
  const match = (name, options, fallback) => {
    const value = property(name);
    if (!value) {
      return fallback;
    }
    return Object.keys(options).find(key => options[key] === value) ?? 'custom';
  };
  const label = property('--ds-button-radius') ?? '2px';
  const radius = Number(label.match(/^(\d+)px$/)?.[1]);
  return {
    label: label.replace(/^(\d+)px$/, '$1 px'),
    radius: Number.isFinite(radius) ? Math.min(24, radius) : defaults.radius,
    colour: match('--cn-ticket', colours, defaults.colour),
    face: match('--ds-font-heading', faces, defaults.face)
  };
}

export function restyle(css, change) {
  if (change.radius !== undefined) {
    css = css.replace(/--ds-button-radius:[^;}]+/, '--ds-button-radius: ' + change.radius + 'px');
  }
  if (Object.hasOwn(faces, change.face)) {
    css = css.replace(/--ds-font-heading:[^;}]+/, '--ds-font-heading: ' + faces[change.face]);
  }
  if (Object.hasOwn(colours, change.colour)) {
    const value = '--cn-ticket: ' + colours[change.colour];
    css = css.includes('--cn-ticket:')
      ? css.replace(/--cn-ticket:[^;}]+/, value)
      : css.replace('/* tables.css */', '/* tables.css */\n:root { ' + value + '; }');
  }
  return css;
}
