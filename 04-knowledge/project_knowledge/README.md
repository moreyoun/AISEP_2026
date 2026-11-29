# AISEP Project Knowledge

This library preserves project background, supplied domain sources, explicit project decisions, candidate defaults and unresolved questions. The [catalog](catalog.json) identifies maintained projects.

## Library responsibilities

| Library | Responsibility | Examples |
| --- | --- | --- |
| [Software engineering templates](../software_engineering_templates/README.md) | Reusable engineering guidance across projects | Clarification, data contracts, authorization, task breakdown, tests and delivery checks |
| Project knowledge | Facts and decisions belonging to a particular project | Galaxy inspection scope, supplied standards, active-standard decision and pending business policies |

Keep common engineering methods in the template library. Keep supplier documents and project-specific rules here as references to their owning sources. Do not create a second copy of an inspection rule in a generic template. Neither library replaces adopted requirements, executable specifications, application data or execution evidence.

## Authority and provenance

Every requirement candidate must identify its authority:

| Authority | Meaning | Boundary |
| --- | --- | --- |
| Original source | Verbatim user wording, supplied evidence or an identified source document | Preserve the original bytes and locator; an English interpretation does not replace the source |
| Explicit project decision | A recorded choice by the user | Preserve the decision ID, original wording and English interpretation |
| Source interpretation | A traceable interpretation of a particular clause | Retain review status and unresolved ambiguity separately from the original clause |
| Knowledge-derived candidate | An applicable engineering default proposed for this project | Retrieval, publication and display do not establish user agreement or adopted DSL |
| Unresolved question | A missing fact or decision that affects behavior or a claim | Identify affected requirements and tasks; do not let a generation agent invent the answer |

Reuse recorded decisions before asking the same question again. Explain conflicts explicitly: a project deviation can change project behavior, but cannot change what a pinned supplier standard says or justify an unchanged compliance claim.

## Versioning and maintenance

Record the project knowledge schema, project ID and version together with a content hash. For every external source, record its identity, exact file hash, source version or an explicit unversioned designation, page or section locator, extracted-text hash and interpretation review status. A copyright year alone is not a source revision.

Maintain reusable template guidance in the existing template service. A published working copy is mutable; freeze its full content, template ID, version, source state and content hash when preparing a candidate. Immutable template-pack references must resolve the exact ID, version and bundle hash. Do not substitute a later release when a pinned release is missing.

When knowledge changes, prepare a new candidate context and identify the affected requirements. Preserve previous source snapshots, original user material and adopted DSL identities. Apply changes through the existing working-version and adoption services; editing a knowledge file must not silently mutate an adopted specification.

## Generation boundary

Knowledge prepares the requirements discussion and specification. Before a dependent task is generated, the candidate must define its field semantics, API contracts, state transitions, authorization rules, database changes, acceptance checks and task dependencies. Unknowns may block only the affected tasks when independent task contracts are complete.

A prepared snapshot is not proof that a model or Harness received it. Keep a separate consumption receipt connecting the actual execution input to its specification revision and source hashes. Software correctness, model quality and production acceptance require their own evidence.

## Maintained projects

- [Galaxy Phone Inspection](galaxy-phone-inspection/README.md)
