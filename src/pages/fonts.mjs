// Only load the bundled faces for documents that actually mention them.
// Neither the module location nor its CSS comes from notebook content.
export function loadFaces(app, css) {
  if (!/Alegreya Sans|Quicksand/i.test(css)) {
    return '';
  }
  if (app.data.solidCobaltFontFaces) {
    return app.data.solidCobaltFontFaces;
  }
  const state = app.runtime;
  if (!state.loadingFaces) {
    const source = new URL('./fonts.js', location.href);
    state.loadingFaces = import(source.href).then(module => {
      app.data.solidCobaltFontFaces = module.default;
      if (state.design) {
        state.modules.get('design')?.renderDesign(app);
      }
    }, () => {
      state.loadingFaces = null;
      state.host.notify('Notebook fonts unavailable. Using local fallbacks.');
    });
  }
  // A requested font is still missing. Keep previews readable with
  // fallbacks, but do not offer a partial stylesheet for download.
  return null;
}
