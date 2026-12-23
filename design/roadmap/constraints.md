# Decisions to check

These are summaries of Auke’s decisions. Follow the source for scope.
Some describe where Notebook is going. Check [research status](../cobalt-research-status.md)
for what actually works. A missing entry cannot override an earlier decision.

## Before public release

- [During pre-alpha](../../.spiral/sources/SRC-20261223-8K23W-610.md), remove superseded code when replacing an experiment. [One-off demos](../../.spiral/sources/SRC-20261223-8K23W-609.md) do not require migration code.

- [Backward compatibility is optional until Cobalt’s first public release](../../.spiral/sources/SRC-20261223-8K23W-524.md). Revisit compatibility when preparing that release.

## Writing and calculation

- [Allow bare numbers](../../.spiral/sources/SRC-20261223-8K23W-536.md). When a unit or type is added, [check all uses and list issues](values.md#when-a-number-gains-a-unit-or-type).
- [Define types and their rules](../../.spiral/sources/SRC-20261223-8K23W-535.md). Use [hours](values.md#define-a-type-while-writing) for a duration in whole hours. Only add hours to hours, never a bare number.
- [Let each part grow an interface as needed](direction.md#when-interaction-matters). Start with the writer’s existing work. A button is the default view of a command. Commands connect the UI to notebook actions.
- [Make every step useful](../../.spiral/sources/SRC-20261221-8K23W-472.md). A reader should be able to stop learning at any point and still finish a real task.
- [Open linked notebooks as a reader](../../.spiral/sources/SRC-20261222-8K23W-507.md). Show the notebook’s own interface and keep editing easy to reach.
- [Keep relationship bookkeeping out of ordinary writing](../../.spiral/sources/SRC-20261222-8K23W-505.md). Authors should be able to inspect and override what a block or view connects.
- [Use Cobalt for rich document text](../../.spiral/sources/SRC-20261219-8K23W-368.md), including prose, captions and formatted column labels.
- [Keep program names plain](../../.spiral/sources/SRC-20261219-8K23W-388.md). Derive JavaScript names separately from rich column labels.
- [Use ordinary views](../../.spiral/sources/SRC-20261222-8K23W-487.md). Calculations supply data. A writer’s presentation must survive loss of a cell explanation.
- [Give each placement its own presentation](../../.spiral/sources/SRC-20261222-8K23W-488.md). Data supplies defaults. Captions, headings, order and formatting can differ without renaming fields.
- [Keep a view’s transformations local](../../.spiral/sources/SRC-20261219-8K23W-397.md). Filtering one view leaves the underlying data intact.
- [Let the reader edit before running](../../.spiral/sources/SRC-20261221-8K23W-479.md). **Try this** copies code into the console. [Keep editing at the bottom with Recall](../../.spiral/sources/SRC-20261222-8K23W-485.md).

## Exchange and publication

- [Keep secrets out of shared notebooks](../../.spiral/sources/SRC-20261223-8K23W-531.md). Keep protected code in its secure environment. Explore [private notebooks for API access](secrets.md).
- [Keeping a revision implies Pod sync](../../.spiral/sources/SRC-20261222-8K23W-508.md). Reader trials stay outside notebook history. Edits stay local until kept. Existing access rights still apply.
- [Let the editor decide continuity](../../.spiral/sources/SRC-20261221-8K23W-413.md#continuity-and-exchange). Give a copy by default. Grant shared Solid access separately.
- [Choose history explicitly](../../.spiral/sources/SRC-20261221-8K23W-413.md#history-and-privacy). Default to revisions, branch points and heads. Respect private branches and preview what travels.
- [Show material gaps by default](../../.spiral/sources/SRC-20261221-8K23W-413.md#history-and-privacy). Other copies may restore omitted history under the same identity.
- [Let users choose trusted correction sources](../../.spiral/sources/SRC-20261221-8K23W-413.md#corrections) and whether to print warnings.
- [Preserve private experiments on read-only editions](../../.spiral/sources/SRC-20261221-8K23W-413.md#distribution-and-templates). Saving a changed edition requires a new identity under the applicable terms.
- [Use the same actions for AI](../../.spiral/sources/SRC-20261221-8K23W-413.md#source-files-the-roadmap-and-ai) with the [invited participant’s permissions](../../.spiral/sources/SRC-20261214-8K23W-93.md).

## Design review

Use the relevant question as a check. These findings can raise a material
concern without settling a design choice.

- [Security and authority](security.md#when-working-on-a-sensitive-area) · Revisit when work affects trust, permissions, execution, disclosure or recovery. [Maintainer request](../../.spiral/sources/SRC-20261223-8K23W-538.md).
- [Calculations](../independent-design-review.md#two-saturdays-and-a-missing-number) · Can the reader spot a wrong assumption even when the total looks right?
- [Private trials](../independent-design-review.md#3-let-readers-try-something-without-editing-the-shared-source) · Can they tell whose work will change?
- [Reuse](../independent-design-review.md#4-ask-what-should-stay-fixed-when-the-work-moves) · What should stay fixed when the work moves?
- [Programming](../independent-design-review.md#the-programmers-task) · Can someone inspect and adapt the example?

[Now](now.md) · [Topic index](../research-roadmap.md) · [Standing instruction](../../AGENTS.md#requests-and-decisions)

## Contextual tools

- [Offer Dock and Inspect](../../.spiral/sources/SRC-20261223-8K23W-588.md)
  on floating toolbars whenever the actions make sense. A transient list
  of choices can return to its parent toolbar.
- [Use one docked toolbar slot](../../.spiral/sources/SRC-20261223-8K23W-589.md).
  Show the tools Ctrl+Space would offer at the current cursor or selection.
  When the context changes replace those tools. Clear the slot when there
  is no applicable toolbar. Docking changes placement only.
