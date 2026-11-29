# Task definitions and dependencies

This plan maps the agreed S3 requirements and engineering process to implementation deliverables. [TASK.json](TASK.json) is copied unchanged from the selected task artifact. It contains 16 tasks, 46 directed artifact dependencies, 24 artifact records and six check groups. These are plan objects, not a count of model invocations.

## Decomposition basis

Inputs: `input.s3`, `plan.project-profile`, `plan.method`, `plan.lifecycle`.

One coherent, reviewable deliverable with its own acceptance conditions. Implementation steps remain inside that task.

Deliverable inputs create dependency hints. The resolver matches each input to its declared producer, preserves every justified direct relation, and rejects missing producers, self-dependencies and cycles.

## Requirement concerns

| Concern | Requirement references | Tasks | Deliverable |
| --- | --- | --- | --- |
| State and persistence | `state.device`, `state.audit-history` | `T01`, `T02` | Typed data contract, migrations and retained history |
| Authority and opinion isolation | `rule.trusted-authority`, `rule.opinion-isolation` | `T03`, `T07`, `T08`, `T09` | Trusted accounts and independently reviewable decisions |
| Evidence and appearance | `command.upload-photos`, `command.inspect-appearance` | `T04`, `T05`, `T06` | Attributed intake, current evidence and supported proposals |
| Reports and partial delivery | `command.create-report`, `command.deliver-phone` | `T10`, `T11` | Immutable approved result and per-phone delivery |
| User operation | `presentation.device-list`, `presentation.review-workspace` | `T12`, `T13` | Inspection, review and delivery Web interfaces |
| Usable software and acceptance | `quality.history-retention`, `quality.keyboard-operation` | `T14`, `T15`, `T16` | Assembled application, observed checks and local launch package |

## Task index

| Task | Title | Stage | Output artifacts |
| --- | --- | --- | --- |
| T01 | Data contracts | foundation | `contract.domain`, `contract.acceptance` |
| T02 | Database and audit | foundation | `impl.database`, `impl.audit` |
| T03 | Accounts and access | foundation | `impl.identity` |
| T04 | Upstream import | services | `impl.intake` |
| T05 | Evidence and basis | services | `impl.evidence` |
| T06 | Appearance analysis | services | `impl.appearance` |
| T07 | Independent reviews | services | `impl.reviews` |
| T08 | Senior adjudication | services | `impl.adjudication` |
| T09 | Human final approval | services | `impl.approval` |
| T10 | Approved reports | services | `impl.reports` |
| T11 | Batch delivery | services | `impl.delivery` |
| T12 | Inspection workspace | interface | `ui.inspection` |
| T13 | Review and delivery UI | interface | `ui.review-delivery` |
| T14 | Assemble application | integration | `app.package` |
| T15 | Acceptance checks | verification | `verification.results` |
| T16 | Local launch package | delivery | `local.launch-package` |

## T01: Data contracts

Pin the S3 field, operation, source and acceptance contracts before implementation.

**Stage:** `foundation`. **Capability:** Domain and acceptance contract design. **Status:** `planned`.

**Requirements:** `state.device`, `state.upstream-context`, `rule.device-association`, `rule.supplied-values`, `source.design-contract`, `source.cr-01`, `source.cr-02`.

**Inputs:** `input.s3`, `plan.project-profile`, `plan.method`, `plan.lifecycle`.

**Outputs:** `contract.domain`, `contract.acceptance`.

**Acceptance:** `acceptance.identity-association`, `acceptance.upstream-correction`.

### Successors

| Successor | Produced artifacts | Reason |
| --- | --- | --- |
| T02 | `contract.domain` | Persistent fields and keys implement the pinned typed domain. |
| T03 | `contract.domain` | Server access checks implement the declared roles and identity rules. |
| T04 | `contract.domain` | Imported values retain their declared meaning and source identity. |
| T05 | `contract.domain` | Bind original evidence to the exact phone/session and component basis contract. |
| T15 | `contract.acceptance` | Check outcomes against the pinned S3 acceptance specification. |

## T02: Database and audit

Create persistent records, migrations, atomic writes and append-only history. Conceptual DSL records do not prescribe separate database tables.

**Stage:** `foundation`. **Capability:** Persistent data and audit implementation. **Status:** `planned`.

**Requirements:** `state.device`, `state.photo-evidence`, `state.review-decision`, `state.adjudication`, `state.final-approval`, `state.delivery-report`, `state.delivery`, `state.audit-history`, `rule.append-history`, `quality.history-retention`.

**Inputs:** `contract.domain`.

**Outputs:** `impl.database`, `impl.audit`.

**Acceptance:** `acceptance.immutable-report-history`, `acceptance.photo-replacement`.

### Prerequisites

| Predecessor | Required artifacts | Reason |
| --- | --- | --- |
| T01 | `contract.domain` | Persistent fields and keys implement the pinned typed domain. |

### Successors

| Successor | Produced artifacts | Reason |
| --- | --- | --- |
| T03 | `impl.database` | Separate accounts and role assignments need persistent identity storage. |
| T04 | `impl.database`, `impl.audit` | Save supplied records and attributable correction history atomically. |
| T05 | `impl.database`, `impl.audit` | Store original evidence and immutable history without rewriting prior records. |
| T07 | `impl.database`, `impl.audit` | Persist independent opinions and keep replaced reviews as history. |
| T10 | `impl.database`, `impl.audit` | Preserve immutable reports and their exact historical source basis. |
| T11 | `impl.database`, `impl.audit` | Persist batch membership and per-device delivery receipts without erasing unresolved work. |
| T14 | `impl.database` | Include migrations and persistent storage in the usable application package. |

## T03: Accounts and access

Authenticate separate people and enforce Inspector, Administrator, Senior Administrator and Senior reviewer authority on the server.

**Stage:** `foundation`. **Capability:** Authentication and access-control implementation. **Status:** `planned`.

**Requirements:** `role.phone-inspector`, `role.administrator`, `role.senior-administrator`, `role.senior-reviewer`, `rule.trusted-authority`, `quality.authorization`.

**Inputs:** `contract.domain`, `impl.database`.

**Outputs:** `impl.identity`.

**Acceptance:** `acceptance.inspector-refusal`, `acceptance.duplicate-reviewer`, `acceptance.adjudicator-identity`.

### Prerequisites

| Predecessor | Required artifacts | Reason |
| --- | --- | --- |
| T01 | `contract.domain` | Server access checks implement the declared roles and identity rules. |
| T02 | `impl.database` | Separate accounts and role assignments need persistent identity storage. |

### Successors

| Successor | Produced artifacts | Reason |
| --- | --- | --- |
| T04 | `impl.identity` | Use the trusted caller identity for intake operations. |
| T05 | `impl.identity` | Controlled reopening and evidence correction require trusted current Senior reviewer and Inspector authority. |
| T07 | `impl.identity` | Distinct authenticated accounts and restricted projections preserve independence. |
| T08 | `impl.identity` | Exclude both initial reviewers and the evidence author from adjudication. |
| T09 | `impl.identity` | Authenticate the distinct Senior reviewer authority for explicit final approval. |
| T10 | `impl.identity` | Enforce the authored Senior reviewer report-creation policy on the server. |
| T11 | `impl.identity` | Only the authorized Senior reviewer can deliver the eligible phone. |
| T12 | `impl.identity` | Use authenticated application sessions rather than prototype account selectors. |
| T13 | `impl.identity` | Apply the current authenticated identity and server-enforced authority. |
| T14 | `impl.identity` | Connect real account sessions and server authorization at application startup. |

## T04: Upstream import

Import supplied phone identity, hardware context and functional observations with provenance and unknown values. This app does not collect hardware or run functional tests.

**Stage:** `services`. **Capability:** External input integration. **Status:** `planned`.

**Requirements:** `command.receive-upstream`, `query.device.board`, `query.device.context`, `state.upstream-context`, `state.supplied-observation`, `rule.appearance-boundary`, `rule.supplied-values`, `external.upstream-agent`.

**Inputs:** `contract.domain`, `impl.database`, `impl.audit`, `impl.identity`, `input.upstream`.

**Outputs:** `impl.intake`.

**Acceptance:** `acceptance.upstream-correction`, `acceptance.unknown-prerequisite`, `acceptance.identity-association`.

### Prerequisites

| Predecessor | Required artifacts | Reason |
| --- | --- | --- |
| T01 | `contract.domain` | Imported values retain their declared meaning and source identity. |
| T02 | `impl.database`, `impl.audit` | Save supplied records and attributable correction history atomically. |
| T03 | `impl.identity` | Use the trusted caller identity for intake operations. |

### Successors

| Successor | Produced artifacts | Reason |
| --- | --- | --- |
| T05 | `impl.intake` | Every photo is associated with a registered phone and supplied context. |
| T06 | `impl.intake` | Respect supplied functional prerequisites without generating new test results. |
| T10 | `impl.intake` | Freeze the supplied upstream summary separately from appearance decisions. |
| T12 | `impl.intake` | Render supplied phone context from attributed read-only data. |

## T05: Evidence and basis

Store original photos and attributable requests; require reasoned authorized reopening before approved-evidence correction, preserve history and invalidate only dependent current claims.

**Stage:** `services`. **Capability:** Evidence storage and versioned workflow implementation. **Status:** `planned`.

**Requirements:** `command.upload-photos`, `command.request-photo`, `command.reopen-review`, `query.device.evidence`, `state.photo-evidence`, `state.evidence-gaps`, `state.proposal-binding`, `state.evidence-invalidation`, `state.review-reopen`, `rule.current-basis`, `rule.selective-invalidation`, `rule.request-is-not-evidence`.

**Inputs:** `contract.domain`, `impl.database`, `impl.audit`, `impl.intake`, `impl.identity`.

**Outputs:** `impl.evidence`.

**Acceptance:** `acceptance.no-photos`, `acceptance.request-not-upload`, `acceptance.photo-replacement`, `acceptance.governed-reopen`, `acceptance.selective-evidence-invalidation`.

### Prerequisites

| Predecessor | Required artifacts | Reason |
| --- | --- | --- |
| T01 | `contract.domain` | Bind original evidence to the exact phone/session and component basis contract. |
| T02 | `impl.database`, `impl.audit` | Store original evidence and immutable history without rewriting prior records. |
| T04 | `impl.intake` | Every photo is associated with a registered phone and supplied context. |
| T03 | `impl.identity` | Controlled reopening and evidence correction require trusted current Senior reviewer and Inspector authority. |

### Successors

| Successor | Produced artifacts | Reason |
| --- | --- | --- |
| T06 | `impl.evidence` | Appearance conclusions consume actual attributable photos and gap state. |
| T09 | `impl.evidence` | Missing or replaced required evidence blocks current final approval. |
| T12 | `impl.evidence` | Upload and inspect actual photos and outstanding evidence requests. |

## T06: Appearance analysis

Produce source-linked appearance findings from attributable photos. Preserve unknowns, scoped supplier meaning and separate supplied test context.

**Stage:** `services`. **Capability:** Grounded appearance-analysis integration. **Status:** `planned`.

**Requirements:** `command.inspect-appearance`, `query.appearance.current`, `state.appearance-candidate`, `state.appearance-finding`, `rule.evidence-supported`, `rule.source-scope`, `rule.appearance-boundary`, `quality.traceability`.

**Inputs:** `impl.evidence`, `impl.intake`, `input.ecoatm`.

**Outputs:** `impl.appearance`.

**Acceptance:** `acceptance.unknown-prerequisite`, `acceptance.no-photos`, `acceptance.result-purity`.

### Prerequisites

| Predecessor | Required artifacts | Reason |
| --- | --- | --- |
| T05 | `impl.evidence` | Appearance conclusions consume actual attributable photos and gap state. |
| T04 | `impl.intake` | Respect supplied functional prerequisites without generating new test results. |

### Successors

| Successor | Produced artifacts | Reason |
| --- | --- | --- |
| T07 | `impl.appearance` | Independent reviews use the exact current candidate and component basis. |
| T12 | `impl.appearance` | Show source-linked supported findings and unresolved appearance gaps. |

## T07: Independent reviews

Require two complete reviews from distinct Administrator accounts; restrict peer opinions across every query and validate any explicit own-component carry.

**Stage:** `services`. **Capability:** Independent-review service implementation. **Status:** `planned`.

**Requirements:** `command.review-candidate`, `command.carry-opinion`, `query.review.current`, `query.review.history`, `state.review-decision`, `state.review-progress`, `state.opinion-carry`, `rule.independent-reviews`, `rule.opinion-isolation`, `rule.review-complete`, `rule.carry-integrity`.

**Inputs:** `impl.appearance`, `impl.database`, `impl.audit`, `impl.identity`.

**Outputs:** `impl.reviews`.

**Acceptance:** `acceptance.first-review-pending`, `acceptance.duplicate-reviewer`, `acceptance.review-completeness`, `acceptance.opinion-isolation`, `acceptance.current-review-basis`, `acceptance.validated-component-carry`, `acceptance.invalid-component-carry`.

### Prerequisites

| Predecessor | Required artifacts | Reason |
| --- | --- | --- |
| T06 | `impl.appearance` | Independent reviews use the exact current candidate and component basis. |
| T02 | `impl.database`, `impl.audit` | Persist independent opinions and keep replaced reviews as history. |
| T03 | `impl.identity` | Distinct authenticated accounts and restricted projections preserve independence. |

### Successors

| Successor | Produced artifacts | Reason |
| --- | --- | --- |
| T08 | `impl.reviews` | Only current conflicting components require grounded senior resolution. |
| T09 | `impl.reviews` | Final approval requires two distinct complete current reviews even on agreement. |
| T13 | `impl.reviews` | Review forms and progress must use opinion-safe server projections. |

## T08: Senior adjudication

Resolve grounded component disagreements with a senior who is neither reviewer nor evidence author. Adjudication does not grant final approval.

**Stage:** `services`. **Capability:** Conflict adjudication implementation. **Status:** `planned`.

**Requirements:** `command.adjudicate-conflict`, `query.adjudication.worklist`, `state.adjudication`, `rule.third-person-adjudication`, `rule.source-consistent-resolution`.

**Inputs:** `impl.reviews`, `impl.identity`.

**Outputs:** `impl.adjudication`.

**Acceptance:** `acceptance.conflict-adjudication`, `acceptance.adjudicator-identity`, `acceptance.unknown-during-adjudication`.

### Prerequisites

| Predecessor | Required artifacts | Reason |
| --- | --- | --- |
| T07 | `impl.reviews` | Only current conflicting components require grounded senior resolution. |
| T03 | `impl.identity` | Exclude both initial reviewers and the evidence author from adjudication. |

### Successors

| Successor | Produced artifacts | Reason |
| --- | --- | --- |
| T09 | `impl.adjudication` | Required current conflicts must be resolved before separate final approval. |
| T13 | `impl.adjudication` | Render only eligible current conflicts and grounded senior resolution forms. |

## T09: Human final approval

Require a separate explicit Senior reviewer approval on complete current evidence, reviews and any conflict resolution; an active reopen suspends current approval eligibility.

**Stage:** `services`. **Capability:** Human approval and controlled reopening implementation. **Status:** `planned`.

**Requirements:** `command.final-approve`, `command.reopen-review`, `state.review-reopen`, `state.final-approval`, `state.appearance-report`, `query.appearance.report`, `rule.current-basis`, `rule.review-complete`.

**Inputs:** `impl.adjudication`, `impl.reviews`, `impl.evidence`, `impl.identity`.

**Outputs:** `impl.approval`.

**Acceptance:** `acceptance.supported-approval`, `acceptance.stale-review`, `acceptance.inspector-refusal`, `acceptance.governed-reopen`.

### Prerequisites

| Predecessor | Required artifacts | Reason |
| --- | --- | --- |
| T08 | `impl.adjudication` | Required current conflicts must be resolved before separate final approval. |
| T07 | `impl.reviews` | Final approval requires two distinct complete current reviews even on agreement. |
| T05 | `impl.evidence` | Missing or replaced required evidence blocks current final approval. |
| T03 | `impl.identity` | Authenticate the distinct Senior reviewer authority for explicit final approval. |

### Successors

| Successor | Produced artifacts | Reason |
| --- | --- | --- |
| T10 | `impl.approval` | Snapshot only a supported result with explicit current human approval. |
| T11 | `impl.approval` | Recompute current approval eligibility instead of trusting a historical report. |
| T13 | `impl.approval` | Keep explicit final approval distinct from senior adjudication. |

## T10: Approved reports

Create immutable current-approved snapshots whose summary derives from approved resolved findings, keeping original opinions and supplied upstream results separate; derive freshness without rewriting history.

**Stage:** `services`. **Capability:** Immutable report implementation. **Status:** `planned`.

**Requirements:** `command.create-report`, `state.delivery-report`, `rule.immutable-report`, `rule.report-separation`, `query.delivery.current`, `source.cr-02`.

**Inputs:** `impl.approval`, `impl.intake`, `impl.database`, `impl.audit`, `impl.identity`.

**Outputs:** `impl.reports`.

**Acceptance:** `acceptance.immutable-report-history`, `acceptance.stale-report-delivery`, `acceptance.result-purity`, `acceptance.unauthorized-delivery`.

### Prerequisites

| Predecessor | Required artifacts | Reason |
| --- | --- | --- |
| T09 | `impl.approval` | Snapshot only a supported result with explicit current human approval. |
| T04 | `impl.intake` | Freeze the supplied upstream summary separately from appearance decisions. |
| T02 | `impl.database`, `impl.audit` | Preserve immutable reports and their exact historical source basis. |
| T03 | `impl.identity` | Enforce the authored Senior reviewer report-creation policy on the server. |

### Successors

| Successor | Produced artifacts | Reason |
| --- | --- | --- |
| T11 | `impl.reports` | Per-phone delivery references an existing current approved report. |

## T11: Batch delivery

Group registered phones, explicitly deliver an eligible phone report and derive batch progress while unresolved members remain pending.

**Stage:** `services`. **Capability:** Batch and delivery implementation. **Status:** `planned`.

**Requirements:** `command.create-batch`, `command.add-batch-member`, `command.deliver-phone`, `query.batch.progress`, `query.delivery.current`, `state.batch`, `state.batch-member`, `state.delivery`, `rule.delivery-eligibility`, `rule.batch-aggregation`, `rule.opinion-isolation`.

**Inputs:** `impl.reports`, `impl.approval`, `impl.identity`, `impl.database`, `impl.audit`.

**Outputs:** `impl.delivery`.

**Acceptance:** `acceptance.partial-batch-delivery`, `acceptance.batch-zero-delivered`, `acceptance.batch-all-delivered`, `acceptance.unauthorized-delivery`, `acceptance.stale-report-delivery`, `acceptance.batch-opinion-isolation`.

### Prerequisites

| Predecessor | Required artifacts | Reason |
| --- | --- | --- |
| T10 | `impl.reports` | Per-phone delivery references an existing current approved report. |
| T09 | `impl.approval` | Recompute current approval eligibility instead of trusting a historical report. |
| T03 | `impl.identity` | Only the authorized Senior reviewer can deliver the eligible phone. |
| T02 | `impl.database`, `impl.audit` | Persist batch membership and per-device delivery receipts without erasing unresolved work. |

### Successors

| Successor | Produced artifacts | Reason |
| --- | --- | --- |
| T13 | `impl.delivery` | Show batch membership, approved report handoff and independent phone delivery. |

## T12: Inspection workspace

Build the usable Galaxy phone list, read-only supplied context, photo upload, evidence gaps and appearance workspace.

**Stage:** `interface`. **Capability:** Inspection Web interface implementation. **Status:** `planned`.

**Requirements:** `presentation.device-list`, `presentation.evidence-workspace`, `query.device.board`, `quality.keyboard-operation`.

**Inputs:** `impl.intake`, `impl.evidence`, `impl.appearance`, `impl.identity`.

**Outputs:** `ui.inspection`.

**Acceptance:** `acceptance.no-photos`, `acceptance.identity-association`, `acceptance.request-not-upload`.

### Prerequisites

| Predecessor | Required artifacts | Reason |
| --- | --- | --- |
| T04 | `impl.intake` | Render supplied phone context from attributed read-only data. |
| T05 | `impl.evidence` | Upload and inspect actual photos and outstanding evidence requests. |
| T06 | `impl.appearance` | Show source-linked supported findings and unresolved appearance gaps. |
| T03 | `impl.identity` | Use authenticated application sessions rather than prototype account selectors. |

### Successors

| Successor | Produced artifacts | Reason |
| --- | --- | --- |
| T14 | `ui.inspection` | Assemble the complete phone intake and appearance experience. |

## T13: Review and delivery UI

Build independent review forms, eligible senior worklists, explicit final approval, approved report preview and per-phone delivery controls.

**Stage:** `interface`. **Capability:** Review and delivery Web interface implementation. **Status:** `planned`.

**Requirements:** `presentation.review-workspace`, `presentation.adjudication-workspace`, `presentation.batch-workspace`, `presentation.report-workspace`, `quality.keyboard-operation`, `rule.opinion-isolation`.

**Inputs:** `impl.reviews`, `impl.adjudication`, `impl.approval`, `impl.delivery`, `impl.identity`.

**Outputs:** `ui.review-delivery`.

**Acceptance:** `acceptance.opinion-isolation`, `acceptance.conflict-adjudication`, `acceptance.partial-batch-delivery`.

### Prerequisites

| Predecessor | Required artifacts | Reason |
| --- | --- | --- |
| T07 | `impl.reviews` | Review forms and progress must use opinion-safe server projections. |
| T08 | `impl.adjudication` | Render only eligible current conflicts and grounded senior resolution forms. |
| T09 | `impl.approval` | Keep explicit final approval distinct from senior adjudication. |
| T11 | `impl.delivery` | Show batch membership, approved report handoff and independent phone delivery. |
| T03 | `impl.identity` | Apply the current authenticated identity and server-enforced authority. |

### Successors

| Successor | Produced artifacts | Reason |
| --- | --- | --- |
| T14 | `ui.review-delivery` | Assemble review, adjudication, explicit approval and delivery experiences. |

## T14: Assemble application

Connect both Web workspaces, server services, database migrations and runtime configuration into one usable application.

**Stage:** `integration`. **Capability:** Application assembly and configuration. **Status:** `planned`.

**Requirements:** `source.design-contract`, `presentation.device-list`, `presentation.review-workspace`, `presentation.batch-workspace`, `quality.authorization`, `quality.history-retention`.

**Inputs:** `ui.inspection`, `ui.review-delivery`, `impl.database`, `impl.identity`.

**Outputs:** `app.package`.

**Acceptance:** `acceptance.result-purity`, `acceptance.supported-approval`.

### Prerequisites

| Predecessor | Required artifacts | Reason |
| --- | --- | --- |
| T12 | `ui.inspection` | Assemble the complete phone intake and appearance experience. |
| T13 | `ui.review-delivery` | Assemble review, adjudication, explicit approval and delivery experiences. |
| T02 | `impl.database` | Include migrations and persistent storage in the usable application package. |
| T03 | `impl.identity` | Connect real account sessions and server authorization at application startup. |

### Successors

| Successor | Produced artifacts | Reason |
| --- | --- | --- |
| T15 | `app.package` | Full-system acceptance checks operate the assembled application. |
| T16 | `app.package` | The launch package starts the same assembled application that was checked. |

## T15: Acceptance checks

Run the assembled system against source-linked scope, account, evidence, review, report, persistence and partial-delivery scenarios; record actual results and failures.

**Stage:** `verification`. **Capability:** Acceptance and regression verification. **Status:** `planned`.

**Requirements:** `rule.appearance-boundary`, `quality.traceability`, `quality.authorization`, `quality.history-retention`, `quality.keyboard-operation`.

**Inputs:** `app.package`, `contract.acceptance`, `input.ecoatm`.

**Outputs:** `verification.results`.

**Acceptance:** `acceptance.supported-approval`, `acceptance.no-photos`, `acceptance.request-not-upload`, `acceptance.photo-replacement`, `acceptance.unknown-prerequisite`, `acceptance.inspector-refusal`, `acceptance.review-completeness`, `acceptance.stale-review`, `acceptance.upstream-correction`, `acceptance.result-purity`, `acceptance.identity-association`, `acceptance.first-review-pending`, `acceptance.conflict-adjudication`, `acceptance.duplicate-reviewer`, `acceptance.adjudicator-identity`, `acceptance.opinion-isolation`, `acceptance.unknown-during-adjudication`, `acceptance.current-review-basis`, `acceptance.partial-batch-delivery`, `acceptance.batch-zero-delivered`, `acceptance.batch-all-delivered`, `acceptance.selective-evidence-invalidation`, `acceptance.immutable-report-history`, `acceptance.validated-component-carry`, `acceptance.invalid-component-carry`, `acceptance.unauthorized-delivery`, `acceptance.stale-report-delivery`, `acceptance.batch-opinion-isolation`, `acceptance.governed-reopen`.

### Prerequisites

| Predecessor | Required artifacts | Reason |
| --- | --- | --- |
| T14 | `app.package` | Full-system acceptance checks operate the assembled application. |
| T01 | `contract.acceptance` | Check outcomes against the pinned S3 acceptance specification. |

### Successors

| Successor | Produced artifacts | Reason |
| --- | --- | --- |
| T16 | `verification.results` | Required checks must actually succeed before local delivery is presented as verified. |

## T16: Local launch package

Prepare reproducible local startup, persistent database initialization, separate account setup and a usage guide after required checks succeed.

**Stage:** `delivery`. **Capability:** Local release and operating guidance. **Status:** `planned`.

**Requirements:** `source.design-contract`, `quality.authorization`, `quality.history-retention`, `presentation.device-list`.

**Inputs:** `app.package`, `verification.results`.

**Outputs:** `local.launch-package`.

**Acceptance:** `acceptance.supported-approval`, `acceptance.partial-batch-delivery`, `acceptance.immutable-report-history`.

### Prerequisites

| Predecessor | Required artifacts | Reason |
| --- | --- | --- |
| T14 | `app.package` | The launch package starts the same assembled application that was checked. |
| T15 | `verification.results` | Required checks must actually succeed before local delivery is presented as verified. |

## Artifact register

| ID | Title | Kind | Producer | Status |
| --- | --- | --- | --- | --- |
| input.s3 | Current S3 requirement definition | requirement-source | External / planning input | source-reference |
| input.ecoatm | Attached ecoATM source and scoped interpretations | knowledge-source | External / planning input | source-reference |
| input.upstream | Supplied iPhone payload fixture | external-input | External / planning input | source-reference |
| plan.project-profile | S3 project characterization | authored-planning-input | External / planning input | source-reference |
| plan.method | Risk-based method selection and rationale | authored-planning-input | External / planning input | source-reference |
| plan.lifecycle | Lifecycle stages, inputs, outputs and review gates | authored-planning-input | External / planning input | source-reference |
| contract.domain | Typed domain and service contracts | contract | T01 | planned-output |
| contract.acceptance | Requirement-linked acceptance specification | contract | T01 | planned-output |
| impl.database | Persistent schema, migrations and repositories | database | T02 | planned-output |
| impl.audit | Append-only evidence and decision history | service | T02 | planned-output |
| impl.identity | Authenticated accounts and server access policy | service | T03 | planned-output |
| impl.intake | Upstream import and attributed phone context | service | T04 | planned-output |
| impl.evidence | Attributable photos and current-basis invalidation | service | T05 | planned-output |
| impl.appearance | Evidence-grounded appearance proposal service | service | T06 | planned-output |
| impl.reviews | Independent review service and restricted projections | service | T07 | planned-output |
| impl.adjudication | Eligible senior adjudication service | service | T08 | planned-output |
| impl.approval | Explicit current-basis human final approval | service | T09 | planned-output |
| impl.reports | Immutable approved report snapshots | service | T10 | planned-output |
| impl.delivery | Batch progress and per-phone delivery service | service | T11 | planned-output |
| ui.inspection | Phone, supplied context and appearance workspace | web-interface | T12 | planned-output |
| ui.review-delivery | Review, adjudication and delivery workspace | web-interface | T13 | planned-output |
| app.package | Assembled Web application and persistent data configuration | application-package | T14 | planned-output |
| verification.results | Actual acceptance results and unresolved failures | verification-output | T15 | planned-output |
| local.launch-package | Local start instructions, account setup and verified configuration | delivery-package | T16 | planned-output |

## Planned checks

| Check | Purpose | Requirement references | Status |
| --- | --- | --- | --- |
| check.scope | Appearance scope and source meaning | `rule.appearance-boundary`, `rule.supplied-values`, `rule.report-separation` | not-run |
| check.access | Independent accounts and authority | `rule.trusted-authority`, `rule.opinion-isolation`, `rule.third-person-adjudication` | not-run |
| check.evidence | Evidence basis and selective invalidation | `rule.current-basis`, `rule.selective-invalidation`, `rule.carry-integrity` | not-run |
| check.delivery | Explicit approval and partial delivery | `rule.delivery-eligibility`, `rule.batch-aggregation`, `rule.immutable-report` | not-run |
| check.persistence | Persistent records and history recovery | `quality.history-retention`, `rule.append-history` | not-run |
| check.web | Usable Web flow and keyboard controls | `quality.keyboard-operation`, `presentation.device-list`, `presentation.review-workspace` | not-run |

## Gate dependencies

| Gate | Protected successor | Required outcome | Status |
| --- | --- | --- | --- |
| gate.foundation | T04 | satisfied | planned |
| gate.services | T14 | satisfied | planned |
| gate.interface | T14 | satisfied | planned |
| gate.integration | T15 | satisfied | planned |
| gate.verification | T16 | satisfied | planned |
| gate.delivery | release.local | satisfied | planned |

## Release

| Release | Required artifacts | Status |
| --- | --- | --- |
| Usable local application release | `local.launch-package`, `app.package`, `verification.results` | planned |

Task status, check receipts and release receipts are preserved as recorded in the source. Execution and application operation are represented by their own artifacts.
