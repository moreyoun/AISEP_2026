# Lifecycle and release conditions

The lifecycle uses S3, the project profile and the selected method to organize implementation. [process-plan.json](process-plan.json) retains the full stage and gate definitions. Gate outcomes in the planning source remain `planned`; their recorded decisions and observed results remain `null`.

## Stage overview

| Stage | Tasks | Inputs | Outputs |
| --- | --- | --- | --- |
| Foundation | `T01`, `T02`, `T03` | `input.s3`, `plan.project-profile`, `plan.method`, `plan.lifecycle` | `contract.domain`, `contract.acceptance`, `impl.database`, `impl.audit`, `impl.identity` |
| Behavior services | `T04`, `T05`, `T06`, `T07`, `T08`, `T09`, `T10`, `T11` | `contract.domain`, `contract.acceptance`, `impl.database`, `impl.audit`, `impl.identity`, `input.ecoatm`, `input.upstream` | `impl.intake`, `impl.evidence`, `impl.appearance`, `impl.reviews`, `impl.adjudication`, `impl.approval`, `impl.reports`, `impl.delivery` |
| Web experience | `T12`, `T13` | `impl.intake`, `impl.evidence`, `impl.appearance`, `impl.reviews`, `impl.adjudication`, `impl.approval`, `impl.reports`, `impl.delivery`, `impl.identity` | `ui.inspection`, `ui.review-delivery` |
| Assembly | `T14` | `ui.inspection`, `ui.review-delivery`, `impl.database`, `impl.identity` | `app.package` |
| Acceptance checks | `T15` | `app.package`, `contract.acceptance`, `input.ecoatm` | `verification.results` |
| Local delivery | `T16` | `app.package`, `verification.results` | `local.launch-package` |

## Foundation

Tasks: `T01`, `T02`, `T03`.

**Gate:** Contracts and identity boundary (`gate.foundation`).

**Required evidence:** `contract.domain`, `contract.acceptance`, `impl.database`, `impl.audit`, `impl.identity`.

**Criteria**

- Typed fields and operation inputs agree with S3.
- Every person has a trusted account and explicit role.
- Database writes and retained history have a defined atomic boundary.

**Release conditions**

- `all-review-criteria-satisfied`: Review the declared contracts, persistence boundary and trusted identity implementation before upstream intake integration proceeds.

**Protected successors:** `T04` (task).

**Policy:** all conditions must be satisfied; missing evidence or an unsatisfied condition blocks release.

## Behavior services

Tasks: `T04`, `T05`, `T06`, `T07`, `T08`, `T09`, `T10`, `T11`.

**Gate:** Service behavior (`gate.services`).

**Required evidence:** `contract.acceptance`, `impl.intake`, `impl.evidence`, `impl.appearance`, `impl.reviews`, `impl.adjudication`, `impl.approval`, `impl.reports`, `impl.delivery`.

**Criteria**

- Unknown evidence never becomes an approved fact.
- Two independent reviews and any eligible adjudication precede final approval.
- Approved evidence needs controlled reopen; reports and deliveries retain their exact history.

**Release conditions**

- `all-review-criteria-satisfied`: All declared service deliverables must satisfy the scoped behavior review before application assembly is accepted; interface work may proceed from its own available inputs.

**Protected successors:** `T14` (task).

**Policy:** all conditions must be satisfied; missing evidence or an unsatisfied condition blocks release.

## Web experience

Tasks: `T12`, `T13`.

**Gate:** User journeys (`gate.interface`).

**Required evidence:** `ui.inspection`, `ui.review-delivery`.

**Criteria**

- Inspection, review, approval and delivery expose the declared service outcomes.
- Unfinished peer opinions stay hidden.
- Keyboard use, field errors and recovery preserve current work.

**Release conditions**

- `all-review-criteria-satisfied`: Review both Web interface deliverables against the declared journeys and information boundaries before application assembly is accepted.

**Protected successors:** `T14` (task).

**Policy:** all conditions must be satisfied; missing evidence or an unsatisfied condition blocks release.

## Assembly

Tasks: `T14`.

**Gate:** Runnable package (`gate.integration`).

**Required evidence:** `app.package`.

**Criteria**

- The application starts with configured persistent storage.
- Separate real sessions operate the same saved phone records.
- Restart preserves original evidence and review history.

**Release conditions**

- `all-review-criteria-satisfied`: The assembled application package must meet the runnable-package review criteria before full-system acceptance verification proceeds.

**Protected successors:** `T15` (task).

**Policy:** all conditions must be satisfied; missing evidence or an unsatisfied condition blocks release.

## Acceptance checks

Tasks: `T15`.

**Gate:** Recorded acceptance evidence (`gate.verification`).

**Required evidence:** `verification.results`, `contract.acceptance`, `app.package`.

**Criteria**

- Run the S3 scenarios against the assembled application.
- Compare expected and observed outcomes separately.
- Required failures block verified delivery; retain actual results.

**Release conditions**

- `all-required-checks-passed`: Every required acceptance check must have an actual passing result for this application and the S3 acceptance basis; failed, missing, stale or not-run checks block local release preparation.
  Required checks: `check.scope`, `check.access`, `check.evidence`, `check.delivery`, `check.persistence`, `check.web`.

**Protected successors:** `T16` (task).

**Policy:** all conditions must be satisfied; missing evidence or an unsatisfied condition blocks release.

## Local delivery

Tasks: `T16`.

**Gate:** Usable local release (`gate.delivery`).

**Required evidence:** `local.launch-package`, `app.package`, `verification.results`.

**Criteria**

- Start instructions, account setup and configuration match the checked application.
- Required acceptance checks have actual successful evidence.
- No pending batch member is declared delivered without its own current report.

**Release conditions**

- `release-package-matches-verified-application`: Release only a launch package that matches the successfully checked application and preserves pending per-phone work.

**Protected successors:** `release.local` (release).

**Policy:** all conditions must be satisfied; missing evidence or an unsatisfied condition blocks release.

## Local release target

| Release | Required artifacts |
| --- | --- |
| Usable local application release | `local.launch-package`, `app.package`, `verification.results` |

The task artifact separately records planned checks, gate dependencies and the local release. It is available as [TASK.json](../tasks/TASK.json).
