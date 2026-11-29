# Galaxy Phone Inspection

## Current appearance workspace

The November 28, 2026 local workspace uses **Devices / Batches / Adjudication** for iPhone appearance inspection. Hardware and functional observations are supplied by an upstream agent; Galaxy collects original photos, proposes appearance findings, records two independent Administrator reviews, resolves conflicts through a separate Senior Administrator, and requires a separate Senior reviewer for final approval, immutable reporting and per-phone delivery.

For the current UI and portable startup instructions, see [USER-GUIDE.md](../../USER-GUIDE.md) and [START-HERE.md](../../START-HERE.md). From the `05-application` folder, run `.\start-local.ps1` and open `http://127.0.0.1:58540/`. Create fresh local accounts as described in the startup guide.

The authenticated appearance API is `GET /api/appearance` and `POST /api/appearance/commands`, with its own revision. Original photos and immutable report bytes are read through `/api/appearance/evidence/:id` and `/api/appearance/reports/:id`. These use the existing authenticated users and external SQLite data directory. The current appearance workflow and preserved native records have separate state; importing a synthetic upstream sample creates input context only.

Appearance commands also persist evidence requests (`requestEvidence`), batch creation and membership (`createBatch`, `addBatchMember`), and explicit validation/carry of the original author's unchanged opinions (`validateCarry`, `carryOpinion`). Carried opinions populate a private draft and still require a complete explicit review submission. Evidence types distinguish photos of the phone from source-standard illustrations and test placeholders; the latter cannot authorize physical-unit pass/fail findings. Human revisions and adjudications may cite multiple current original photos and record the structured `visibleBend` observation.

The technical sections below describe the preserved native Power/LCD/Mechanicals contract and supporting legacy routes. They do not define the current appearance-workspace navigation or grant Administrator accounts final-review authority.

Runtime data, backups and model credentials remain outside the package. This directory contains the published application source and fresh-database initialization code.

## Runtime

- Node.js 24 or newer and its built-in `node:sqlite`.
- No dependency installation is required.
- The maintained model connector publication is `aisep-model-connector@1.0.0`, manifest hash `62b0c98cfd4025a1116df78b8b0df8f7be06530a1684572000598145da7acabf`, mounted byte-for-byte at `vendor/aisep-model-connector/`.
- The real shared Inter Variable font is bundled at `web/assets/inter-variable.woff2` (352,240 bytes, SHA-256 `693b77d4f32ee9b8bfc995589b5fad5e99adf2832738661f5402f9978429a8e3`); all interface text uses the single local Inter family and shared tokens.

## Start and manage

Use an absolute external data directory:

```powershell
node application/manage.mjs migrate --data-dir C:\galaxy-data
node application/server.mjs --host 127.0.0.1 --port 0 --data-dir C:\galaxy-data
```

The server emits exactly one readiness line:

```json
{"schema":"aisep-generated-application-ready/1","port":12345}
```

Health check: `GET /health` returns `{"ok":true}`.

Back up to an absolute external file:

```powershell
node application/manage.mjs backup --data-dir C:\galaxy-data --output C:\galaxy-backups\galaxy.sqlite
```

Stop the application before restore. A validated external backup can be restored; the previous database is retained beside it:

```powershell
node application/manage.mjs restore --data-dir C:\galaxy-data --input C:\galaxy-backups\galaxy.sqlite
```

## Accounts and sessions

No default accounts or passwords are shipped. A trusted operator explicitly provisions each independent user. Passwords are read from standard input so they do not appear in process arguments:

```powershell
$secure = Read-Host "Password" -AsSecureString
$plain = [System.Net.NetworkCredential]::new("", $secure).Password
$plain | node application/manage.mjs create-user --data-dir C:\galaxy-data --username reviewer.one --roles evolution.change-3307d5691b64eac93d2daddc.role.administrator --password-stdin
Remove-Variable plain,secure
```

Adopted roles:

- `role.intake`
- `role.inspector`
- `role.reviewer`
- `evolution.change-3307d5691b64eac93d2daddc.role.administrator`
- `evolution.change-3307d5691b64eac93d2daddc.role.seniorAdministrator`

Local accounts implement the adopted identity-session contract; they are not company IAM and do not prove human review or business acceptance. Passwords use salted scrypt hashes. Session and CSRF tokens are random, stored only as SHA-256 hashes, and delivered through an HttpOnly SameSite=Strict cookie. Logout deletes the server session. Actor identity and roles are always resolved from the current enabled server session; client identity or role claims are ignored.

For HTTPS termination, set `GALAXY_SECURE_COOKIES=1` so the session cookie is marked `Secure`.

## HTTP contract

Every native command, evidence upload, and model-assessment request requires a current authenticated session, `X-CSRF-Token`, `If-Match: <current native revision>`, and a unique `Idempotency-Key`. Missing or invalid headers fail without mutation. Native JSON bodies remain exactly native; no identity or role envelope is accepted.

Successful native command responses contain exactly `status`, `operationId`, `revision`, and structured notices. In particular, native `createReport` returns the closed native receipt and never substitutes the internal report object:

```json
{
  "status": "allowed",
  "operationId": "evolution.change-817c68aab7fba007864f2b7e.action.createReport",
  "revision": 10,
  "notices": [{"status": "allowed", "message": "..."}]
}
```

The separately persisted `io.galaxy.report` object is available from the authenticated auxiliary read as exactly `{reportId,basisHash,contentSha256,content}`:

```json
{
  "reportId": "REPORT-1",
  "basisHash": "<sha256>",
  "contentSha256": "<sha256>",
  "content": {
    "sourceIds": ["clause.ecoatm.power"],
    "nativeRevision": 9,
    "componentBasis": ["power proposal id", "lcd proposal id", "mechanical proposal id"],
    "opinionIds": ["exact six current opinion ids"],
    "adjudicationIds": [],
    "alpha": "A"
  }
}
```

The report receipt is accompanied by `ETag` and `X-Native-Revision` headers. Currentness of a stored report is based on the consumed settled component/source/evidence/opinion/adjudication basis, not on unrelated global native revisions; every stored report retains its recorded generation revision and immutable bytes/hash. Error responses distinguish `unauthenticated`, `forbidden`, `invalid-input`, `not-found`, `stale-revision`, `idempotency-conflict`, `incompatible-evidence`, `unknown-fact`, `pending-review`, and `unavailable-assessment`.

Adopted native routes:

- `POST /api/commands/action.inspection.register`
- `POST /api/commands/action.inspection.recordImeiCheck`
- `POST /api/commands/action.inspection.recordTest`
- `POST /api/commands/action.inspection.submitReview`
- `POST /api/commands/action.inspection.flagException`
- `POST /api/commands/action.inspection.resolveException`
- `POST /api/commands/action.inspection.approve`
- `POST /api/commands/evolution.change-c2c8d8a8f9d3c8a3e7408efb.action.reviewComponent`
- `POST /api/commands/evolution.change-3307d5691b64eac93d2daddc.action.adjudicate`
- `POST /api/commands/evolution.change-817c68aab7fba007864f2b7e.action.carryOpinion`
- `POST /api/commands/evolution.change-817c68aab7fba007864f2b7e.action.createBatch`
- `POST /api/commands/evolution.change-817c68aab7fba007864f2b7e.action.addBatchMember`
- `POST /api/commands/evolution.change-817c68aab7fba007864f2b7e.action.createReport`
- `POST /api/commands/evolution.change-817c68aab7fba007864f2b7e.action.deliverPhone`
- `GET /api/queries/query.inspection.history`
- `GET /api/queries/evolution.change-817c68aab7fba007864f2b7e.query.batchProgress`

Authenticated supporting routes:

- `POST /storage/evidence`, `GET /storage/evidence/content?evidenceId=...`
- `GET /storage/evidence?inspectionId=...&sessionId=...` lists authorized original metadata; session is optional. Inspector, Reviewer, Administrator and Senior Administrator can read; Intake cannot. A missing phone returns 404, while an existing phone without uploads returns an empty list.
- `GET /api/runtime/status` is authenticated and returns native revision plus configured/provider/model/effort status only. It never returns credentials or the runtime descriptor.
- `POST /api/observations`, `GET /api/observations?inspectionId=...&sessionId=...` for immutable authenticated physical-observation capture/read
- `POST /api/assessments/propose`
- `GET /api/reports?inspectionId=...` for exact current basis plus immutable current/historical snapshots
- `GET /api/reports/content?reportId=...` for the exact four-key internal report object
- `GET /api/reports/export?reportId=...` for the exact persisted canonical report JSON bytes, returned with `X-Content-SHA256` after a fresh authenticated authorization check
- `POST /auth/login`, `GET /auth/session`, `POST /auth/logout`

## Authenticated physical observations

Observation capture is an authenticated auxiliary write, not a native command. It requires a current Phone Inspector session, `X-CSRF-Token`, `If-Match: <current native revision>`, and a unique `Idempotency-Key`. The server derives `attestingActorId` and `recordedAt` from the current enabled session and server time; caller-supplied identity or time is not authority. Exact evidence references must be immutable original files for the same phone and acquisition session. Capture records the facts only and never creates a native component proposal, review, adjudication, guard transition, or delivery.

Request body:

```json
{
  "recordId": "optional-immutable-record-id",
  "inspectionId": "INS-1",
  "sessionId": "acquisition-session-1",
  "measurementMethod": "charger-and-observed-signals",
  "observationFields": {
    "evolution.change-c2c8d8a8f9d3c8a3e7408efb.input.charging": "Y",
    "evolution.change-c2c8d8a8f9d3c8a3e7408efb.input.vibration": "N",
    "evolution.change-c2c8d8a8f9d3c8a3e7408efb.input.observationNote": "Exact observed signals."
  },
  "evidenceRevisionIds": ["evidence_..."]
}
```

The persisted record has exactly `recordId`, `inspectionId`, `sessionId`, `attestingActorId`, `recordedAt`, `measurementMethod`, `observationFields`, and `evidenceRevisionIds`. Its canonical UTF-8 JSON bytes and SHA-256 are stored immutably in the existing authorized evidence/audit storage, with a request receipt and audit event; the response adds `contentSha256` for content identity. `GET /api/observations?inspectionId=...&sessionId=...` performs a fresh session and role check and returns the verified records. No migration or table is added. Conflicting observations remain unknown and cannot justify a physical proposal value.
## Optional configured model assist

The application imports the maintained generic connector and constructs it without network IO:

```js
import {createModelConnector} from './vendor/aisep-model-connector/index.mjs';
const connector = createModelConnector();
```

`POST /api/assessments/propose` accepts exactly `{inspectionId,sessionId,component,nativeRevision,evidenceIds}` as a non-authoritative control body. The server derives all identities, roles and evidence authority from the current session and storage, then builds an exact `io.galaxy.component-assessment` request from stored original evidence bytes, authenticated in-person observations, and source-pinned ecoATM clauses. It reserves its idempotency receipt and assessment attempt before any model IO. The assessment response is the closed `io.galaxy.component-assessment` response object:

```json
{
  "status": "pending | succeeded | failed | unavailable",
  "attemptId": "<attempt id>",
  "basisHash": "<sha256>",
  "components": [],
  "failure": null,
  "nativeInputProposal": null
}
```

A successful proposal includes one component row and a complete native-input proposal with one field-basis row per exact native field. The adapter rejects extra keys, missing field-basis rows, unknown support values, unsupported physical facts inferred only from still images, and any change to the fixed inspection/session/component/evidence identity.
A successful model proposal is independently validated against the native input schema, field basis, guard, and derived decision. It is never a human review, final report, or delivery. Every native `recordTest` proposal, regardless of any caller-chosen proposal ID prefix, must consume one exact current successful configured model attempt owned by the same authenticated principal; an arbitrary or missing attempt is rejected. The complete canonical native input, request/response digests, evidence and observation identities/hashes, source clauses, model/adapter metadata and field basis are compared inside the atomic native transaction. A successful attempt is consumed at most once. Manual/deterministic recording cannot impersonate a model attempt, while observation capture remains available before inference.

### Exact descriptor

The trusted managed Web launch or an explicit operator supplies two separate process environment variables:

- `AISEP_APP_MODEL_DESCRIPTOR`
- `AISEP_APP_MODEL_API_KEY`

The descriptor must be one JSON object with exactly these keys and values:

```json
{
  "schema": "aisep-app-model-runtime/1",
  "protocol": "deepseek-chat-completions/1",
  "profileHash": "b5fb55038d401f9f8e270a0a72e049d3e15ce7f2ef4829e3ab0e4cefc2d7524b",
  "bindingIds": ["io.galaxy.component-assessment"],
  "providerId": "deepseek-official",
  "modelId": "deepseek-flash",
  "reasoningEffort": "high",
  "endpoint": "https://<trusted-model-host>/chat/completions",
  "revision": "<operator-issued-revision-id>",
  "limits": {
    "timeoutMs": 120000,
    "maxImages": 8,
    "maxImageBytes": 8388608,
    "maxTextBytes": 131072,
    "maxRequestBytes": 12582912,
    "maxResponseBytes": 8388608,
    "maxContentBytes": 65536,
    "maxTokens": 65536
  }
}
```

The endpoint must end in `/chat/completions`. HTTPS is required except for loopback HTTP (`127.0.0.1` or `[::1]`). The revision must match `[A-Za-z0-9][A-Za-z0-9_.:-]{0,127}`. The only adopted classification binding used here is `io.galaxy.component-assessment`. Each numeric limit must be a positive safe integer no greater than the connector maximum shown above.

The API key is a separate dedicated value. It must never be placed in the descriptor, source, package, database, browser output, logs, or reports. Do not reuse workbench or repository credentials.

Example operator provisioning (run in the process environment that starts the server; never commit values):

```powershell
$env:AISEP_APP_MODEL_DESCRIPTOR = Get-Content C:\galaxy-secrets\model-descriptor.json -Raw
$env:AISEP_APP_MODEL_API_KEY = Read-Host "Dedicated model API key" -AsSecureString | ForEach-Object { [System.Net.NetworkCredential]::new("",$_).Password }
node application/server.mjs --host 127.0.0.1 --port 0 --data-dir C:\galaxy-data
```

### Restart requirement

The connector is constructed once when `server.mjs` starts. After provisioning, rotating, or changing either environment variable, stop the server and start a new process. There is no live credential reload.

### Missing configuration and failures

Import and construction without provision are network-free. When either variable is absent or invalid, or when the connector returns a static failure code, model-assisted assessment is pending/unavailable. It does not call the network, does not invent observations, and does not block authenticated observation capture before inference. The UI reports unavailable, failed, and pending states explicitly.

After an awaited model call the server rechecks current session authority, exact roles, native revision, and the consumed evidence IDs/hashes. A changed session, revision, or basis makes the attempt stale and prevents any native persistence. Missing configuration, failed attempts, and request/response/basis evidence remain preserved.

## Persistence and reporting

SQLite stores the complete native entity state, revision history, immutable evidence bytes, exact model attempts and proposal links, report snapshots, delivery events, request receipts, and audit events. Commands execute through one atomic revision-CAS/state/history/receipt/audit transaction. Report snapshots preserve canonical JSON bytes and SHA-256 digests. Source tuple order is always Power, LCD, Mechanicals; the supplier alpha lookup is the native adopted mapping A-H.

The ordered migrations are:

- `migrations/000-auth.sql`
- `migrations/001-galaxy.sql`

Migration checksums are verified before use.

## Verification boundary

Focused local domain, API, persistence, observation, report-byte, and static browser regression checks are included under `tests/`. During implementation, `npm test` passed, and finite native CLI command/query plus database migrate, backup, and restore checks completed without error. These are local engineering checks only. Independent verification, preview publication, deployment, and business acceptance remain external to this package. This package does not claim human review, company IAM, business acceptance, deployment, or successful live model inference.










