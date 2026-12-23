# Secrets and APIs

[Research roadmap](../research-roadmap.md) · [Maintainer request](../../.spiral/sources/SRC-20261223-8K23W-531.md)

## Can I share a quotation without sharing how I price the work?

Keep proprietary pricing code inside its secure environment, even when
compiled or obfuscated. Keep API keys and other secrets out of shared
notebooks. Give users a private notebook where they can manage credentials
and decide which requests may use them.

## Proposed experiment

A writer adds a **Get price** button to an existing quotation. Its command
requests a price for a workshop of a given duration. A private notebook
lets the user connect a pricing service and approve that operation.
Only the trusted service connector gets to use the key. The pricing
service runs the private code. The writer can inspect what the button
sends and receives, including the currency and how long the price holds.

Try keeping a reference to a protected credential in the private notebook.
Can the user add, replace and revoke the key there while keeping its value
out of ordinary cells, revisions, Pod sync, exports, logs and AI context?
Where should the connector run when even the browser must never see the key?

- **Share the quotation.** Give a colleague the HTML file and a copy with
  history. Check both for credentials, private links, grants and pricing
  code. The colleague can connect their own account. Separately test a
  customer authorised to request a quote at the company's expense. Who
  sets the spending limit and who can withdraw access?
- **Change the request.** Try a different destination, extra customer
  details and a call from an invited AI. Check that the original approval
  cannot silently expand. Try a service error that echoes a test secret.
  Inspect the displayed result, saved history and diagnostics.
- **Disconnect.** Revoke access or go offline. Keep the draft usable,
  distinguish an earlier price from a fresh quote and require a deliberate
  retry for a paid request.

Compare with the [curriculum API trial](tables.md#can-a-notebook-query-a-service-i-approve).
Can the same private notebook support both services while making clear
whose account is used, what leaves the page and what a recipient inherits?
