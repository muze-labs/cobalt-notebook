# Planning and evaluating a study

[Research roadmap](../research-roadmap.md) · [Research status](../cobalt-research-status.md)

## How we decide

[Before acting on each Notebook request or decision](../../.spiral/sources/SRC-20261219-8K23W-389.md),
follow the [short reading path](../../AGENTS.md#requests-and-decisions).
Raise any conflict or material concern with Auke before proceeding.
Explain what would change for the person doing the work and whether
the concern comes from an agreed decision or an open hypothesis.

Choose questions that help explain a real difficulty someone encounters
in their work. Explore the notebook studies independently as needed.
Review the evidence from readers before starting commercial trials.

The [passages](../cobalt-passages.md) and [compositions](../cobalt-compositions.md)
briefs contain earlier starting proposals. The [first calculation
study](calculations.md#1-keep-that-calculation-working) explored AI assistance early.
The [current collaboration work](collaboration.md#can-we-collaborate-without-agreeing-on-one-version)
continues with human participants. This roadmap leaves the
Workbench roadmap and its implementation priorities unchanged.

Read the [project context](../../.spiral/project-context.md) before planning.
For each [Spiral cycle][cycles], agree one question with the maintainer,
describe current behaviour and the gap, and decide what would change our
minds. Follow the host repository's branch and evidence rules.
The [standalone trial](../../.spiral/cycles/CYC-20261215-8K23W-108.md)
covers the file experiment alone.

At evaluation, keep a short record of the starting assumption, what someone
actually tried, what surprised them, which parts were simulated, and what
we can remove or simplify. Link the evidence and human decision in [research status](../cobalt-research-status.md).
Apply the [gentle slope questions](direction.md#from-writing-to-programming).
Record what the person could finish unaided, how they found the next
step and where they needed help or a change to Cobalt. Distinguish an
automated demonstration from evidence that someone discovered it.
Revisit the order of experiments after each result.

For Workbench trials, start on a phone and include keyboard and assistive
technology review. Check recovery after reload, disconnection, account
changes and conflicting edits. Measure the cold cost and time to the first
useful action, including what AI adds. Keep automated results, participant
observations and human acceptance distinct.

## Outside review for cycle planning

[Claude’s architecture and tech-debt review](../claude-notebook-architecture-review.md)
covers [the accepted table cycle](https://github.com/muze-labs/cobalt-notebook/commit/6691ac2).
[Auke supplied it](../../.spiral/sources/SRC-20261219-8K23W-383.md) as an
independent code review. Claude ran the standalone tests and did not
exercise the assembled app in a browser.

When planning a cycle, identify which finding could change the choice
of experiment. Check it against current code and a concrete author or
reader task. When revisiting the roadmap, compare our independent findings
with Claude’s ranking. Record disagreements, evidence and any change of
priority. Recheck proposed library boundaries against the
[working demos](demos.md#architecture-review-after-the-working-demo) before extraction.

For example, the pinned Workbench StateGraph already imports OLDM.
Measure repeated parsing and writing separately from dependency size.
For [sidebar loading](startup.md#load-history-and-the-inspector-on-demand), compare
first use and offline readiness as well as startup cost. The full graph
remains advisory. The [final cycle measurement](../../.spiral/evidence/EVD-20261219-8K23W-332.md)
was 377000 bytes gzip including the callback.

[cycles]: ../../.spiral-core/docs/cycles.md
