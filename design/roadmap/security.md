# Security and authority

[Research roadmap](../research-roadmap.md) · [Maintainer request](../../.spiral/sources/SRC-20261223-8K23W-538.md)

> Let a notebook grow in capability without silently growing in authority.

Reading someone's explanation, trusting their calculation and letting
them act on my behalf are three separate decisions.

## When working on a sensitive area

Return here when a change affects what a notebook can read, run, change,
send, spend or present as trustworthy. Also revisit these questions at
the [architecture review](demos.md#architecture-review-after-the-working-demo).
Pick the relevant questions and record the potential harm, evidence and
remaining uncertainty in the cycle. These are review prompts, not findings
about the current implementation.

- **Dependencies and types.** If Invoice uses Money and Money uses
  Decimal, can I identify the exact definitions used, see what an update
  changes in my work and keep an earlier result? Could a familiar name
  hide an unrelated type or an indirect change of publisher?
- **Incorrect results.** What could a calculation get wrong while staying
  inside its sandbox and passing all its author's examples? What independent
  check would catch it? What does a [signed result](publishing.md#certified-calculations-as-a-service)
  actually establish?
- **Misleading presentation.** Can a template show one payee or quantity
  and submit another? Where can I inspect and confirm the actual operation
  independently of the notebook, including in a standalone HTML file?
- **Borrowed authority.** Can a dependency use a [private service](secrets.md)
  without seeing its key? Who approved the caller, destination, data,
  cost and duration? What happens when permission is withdrawn?
- **Unintended actions.** Can opening, recalculating, reconnecting,
  retrying or replaying history send a message, incur a charge or place
  a second order? Can I tell what Undo leaves in the outside world?
- **Disclosure.** Inspect the outgoing copy, template, printout and
  shared history. Could a recipient recover hidden fields, old drafts,
  cached replies, private links, conversation or credentials?
- **AI participation.** Can instructions in material I ask an assistant
  to read cause it to use my access elsewhere or disclose what it knows?
  Who controls its authority for this particular task?
- **Availability and recovery.** Can I interrupt excessive work, recover
  offline from missing or circular dependencies and use [safe mode](systems.md#what-must-still-work-when-all-the-notebooks-fail)
  without running the broken notebook or losing edits?
- **System notebooks.** If the editor, inspector or permission display
  itself is untrustworthy, what independent means remain to inspect,
  revoke and restore? Which protections must survive replacing those tools?

Try the ordinary path too. Can someone read and experiment locally without
learning to dismiss a succession of permission prompts? Can they recognise
the moment a real commitment is being made?

## Independent OWASP architecture review

**Major milestone · planned.** Commission a full architecture review by
an independent third party with no involvement in the design and no
shared conversational context. Revisit scheduling at the working demo
review, early enough for architectural changes to remain practical.

1. **Obtain an independent first assessment.** Give the reviewer a dated
   build and source revision, factual architecture and deployment material,
   representative notebooks and agreed review scope. Withhold our internal
   threat list and preferred solutions until the reviewer has recorded
   their own model. Invite questions and record missing information.
2. **Cover the whole system.** Trace data and authority from standalone
   files and Workbench through execution, dependencies, extensions,
   local storage, identity, Pod sync, collaboration, exports, external
   services and AI. Include distribution, updates and recovery. Separate
   implemented behaviour from planned capabilities and unverified assumptions.
3. **Make coverage explicit.** Use [OWASP threat modeling](https://owasp.org/www-project-threat-modeling/)
   and map the architecture against the [Application Security Verification
   Standard](https://asvs.owasp.org/). Include [API security](https://owasp.org/www-project-api-security/)
   and [generative AI risks](https://genai.owasp.org/llm-top-10/) where
   applicable. Record versions, scope, coverage, justified exclusions
   and controls that require implementation testing.
4. **Compare and follow through.** Retain the independent report before
   comparing it with this touchstone. Ask for trust boundaries, credible
   harm to users, evidence, priorities and recommended changes. Track
   each finding to an owner and a decision. Arrange independent rechecks
   of material fixes and document remaining risks.
