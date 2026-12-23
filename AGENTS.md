# Cobalt Notebook

Use [Spiral Developer](.spiral-core/AGENTS.md). Read the
[project context](.spiral/project-context.md) and
[current priorities](design/roadmap/now.md) before starting a cycle.
Agree its goal, verify the dedicated `spiral/<CYC-id>-<short-goal>` branch
and record the work, evidence and maintainer evaluation in `.spiral/`.

## Pre-alpha development

[While Cobalt is pre-alpha](.spiral/sources/SRC-20261223-8K23W-610.md),
remove superseded code, compatibility paths and obsolete fixtures when
replacing an experiment. A previous demo alone is no reason to retain a
reader or migration. Keep the current examples and tests up to date.

## Requests and decisions

Before acting on each request or decision, including during a cycle,
check [Decisions](design/roadmap/constraints.md) and [Now](design/roadmap/now.md).
Use the [topic index](design/research-roadmap.md#open-questions) and
the linked [design review](design/independent-design-review.md) sections
only where relevant. Leave archived evidence for questions that need it.

Pause affected work for a conflict or material concern, even if it is
missing from the short list. Explain the practical consequence to Auke
and distinguish a confirmed decision from a proposal. Auke can revise
earlier decisions. Otherwise proceed without extra confirmation.

[Standing instruction](.spiral/sources/SRC-20261219-8K23W-389.md) ·
[Reading scope](.spiral/sources/SRC-20261222-8K23W-489.md)

## Research status

[After each cycle](.spiral/sources/SRC-20261221-8K23W-451.md), update the
[research status](design/cobalt-research-status.md) as part of closing
the cycle, before integration. Link its record, update the date, snapshot
and cycle count, and revise the answers affected by the evidence. Note
what changed or disappeared and which questions remain open. Distinguish
automated trials from independent reader findings. Check the links and
verify that every cycle is represented.

Refresh Now when the active work changes. At closure move resolved
questions out of the topic into research status or the cycle record.
Keep a link where the next experiment needs that evidence. Follow the
[roadmap maintenance guidance](design/research-roadmap.md#keeping-it-short).

## Accepted cycles

[Standing maintainer authorization](.spiral/sources/SRC-20261212-8K23W-9.md)
makes human acceptance the request to deliver the cycle. Record acceptance,
run the applicable checks and validate the Spiral records. Commit the cycle
on its branch. Validate the prospective integration against current main
and repeat if the target moves. Normally merge with a merge commit and
push main to origin. Verify the push before deleting the merged cycle
branch locally and on the remote. Preserve unmerged branches. A local
branch need not be published just to delete it.

This rule also covers the first calculation experiment. No further delivery
confirmation is needed. Publication of packages and deployment require
separate instructions. Outside this rule, commit, merge or publish only
when requested.

## Editing text

[Use Cobalt for rich document text](.spiral/sources/SRC-20261219-8K23W-368.md),
including prose, captions and formatted column labels. Reuse its editing,
selection, formatting and linked data fragments. Combine text tools with
contextual block tools.

[Program names are plain text](.spiral/sources/SRC-20261219-8K23W-388.md)
and follow JavaScript identifier rules. Give an authored table column a
plain name derived from its label for calculations. Keep rich formatting
in the label. Distinguish identifiers from ordinary data such as a
person’s name.
