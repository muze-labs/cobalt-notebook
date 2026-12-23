import template from './settings.html?template' with { type: 'text' };
import styles from './syntax.css' with { type: 'text' };
import {
  codePreferences, wrapKey, paletteKey, saveCodePreference
} from './code-preferences.mjs';

export const settingsSections = [
  { id: 'cobalt-code', label: 'Cobalt Notebook · Code editors' }
];

function settings({ wrap, palette }) {
  return {
    solidCobaltLineWrap: String(wrap),
    solidCobaltPalette: palette,
    solidCobaltSample: { 'data-palette': palette, 'data-wrap': String(wrap) }
  };
}

export const solidCobaltSettings = {
  templates: { 'solid-cobalt-settings': template },
  styles: { 'solid-cobalt-syntax': styles },
  data: { ...settings(codePreferences()), solidCobaltStorageIssue: '' },
  events: {
    solidCobaltPreferenceChange: {
      target: 'window', type: 'storage', action: 'solidCobaltRefreshSettings'
    }
  },
  actions: {
    solidCobaltRefreshSettings(event) {
      if (event.key === paletteKey || event.key === wrapKey || event.key === null) {
        Object.assign(this.data, settings(codePreferences()));
      }
    }
  },
  commands: {
    solidCobaltChangeCode(control) {
      const key = control.name === 'palette' ? paletteKey : wrapKey;
      const saved = saveCodePreference(key, control.value);
      this.data.solidCobaltStorageIssue = saved ? '' :
        'Browser storage is unavailable. This change only affects the preview.';
      if (key === paletteKey) {
        this.data.solidCobaltPalette = control.value;
      }
      else {
        this.data.solidCobaltLineWrap = control.value;
      }
      this.data.solidCobaltSample = {
        'data-palette': this.data.solidCobaltPalette,
        'data-wrap': this.data.solidCobaltLineWrap
      };
    }
  }
};
