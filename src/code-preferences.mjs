// Device preferences shared by Notebook tabs and the Preferences app.
export const wrapKey = 'solid-cobalt-wrap-code';
export const paletteKey = 'solid-cobalt-syntax-palette';

export function codePreferences() {
  let wrap = true;
  let palette = 'cobalt';
  try {
    wrap = localStorage.getItem(wrapKey) !== 'false';
    const saved = localStorage.getItem(paletteKey);
    if (['ocean', 'classic', 'plain'].includes(saved)) {
      palette = saved;
    }
  }
  catch {
    // Embedded and standalone notebooks can have storage disabled.
  }
  return { wrap, palette };
}

export function codeStyle({ wrap, palette }) {
  return {
    'aria-pressed': String(wrap),
    'data-wrap': String(wrap),
    'data-palette': palette
  };
}

export function saveCodePreference(key, value) {
  try {
    localStorage.setItem(key, value);
    return true;
  }
  catch {
    return false;
  }
}
