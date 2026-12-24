// The first published layout accepts static text and a very small subset
// of markup. Check imported documents too, before generating any srcdoc.
export function placement(html, css) {
  const remaining = html?.replace(/<\/?(?:strong|span|div)(?: class="[\w -]+")?>/g, '');
  if (!html || remaining.includes('<') || !css || /<|@import/i.test(css)) {
    throw new Error('placement: Expected a self-contained static signature.');
  }
  const policy = "default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'";
  return {
    srcdoc: '<!doctype html><meta http-equiv="Content-Security-Policy" content="' +
      policy + '"><style>body{margin:0;font:1rem system-ui;' +
      'print-color-adjust:exact}</style><style>' + css + '</style>' + html
  };
}

export function signature(title) {
  if (!title.signatureHTML) {
    return [];
  }
  try {
    return [{ frame: placement(title.signatureHTML, title.signatureCSS) }];
  }
  catch {
    return [{ frame: { srcdoc: '<p>Signature unavailable</p>' } }];
  }
}

export function invoice(blocks, target, at) {
  const source = blocks[0];
  const mark = blocks.find(item => item.id === source.signatureBlock);
  const start = blocks.findIndex(item => item.id === source.invoiceStart);
  const body = blocks.slice(start);
  if (start < 1 || mark?.kind !== 'design' || mark.value.data ||
      body.some(item => !['heading', 'prose'].includes(item.kind))) {
    throw new Error('placement: Check the invoice section and signature.');
  }
  // The trial signature only inherits spacing. Muze supplies its own
  // fallback so the invoice can travel without the upstream stylesheet.
  const signatureHTML = mark.value.text;
  const signatureCSS = mark.value.css.replace(/^@import "urn:uuid:[\da-f-]+";\s*/i, '');
  placement(signatureHTML, signatureCSS);
  const title = {
    id: source.id, componentEnabled: false, kind: 'title', value: { text: 'Invoice', annotations: [] },
    stylesheet: source.stylesheet, formats: [source.stylesheet],
    templateTarget: target, templateRevision: at, signatureHTML, signatureCSS
  };
  return { blocks: [title, ...body], links: [] };
}
