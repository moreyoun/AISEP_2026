# Galaxy Phone Inspection design

## Business identity

The visible product identity is **Galaxy Phone Inspection**. It describes a used-phone intake and assessment service using the adopted ecoATM supplier standard. No generator branding, navigation, or attribution appears in the business application.

## Users and tasks

The shell is organized around six real operational responsibilities:

1. **Intake and batches** — intake clerks register identified phones and batches, attach members, and inspect per-phone delivery progress.
2. **Inspection records** — inspectors record device identity checks, exceptions, and explicit carry links.
3. **Evidence and assessment** — inspectors upload original evidence, capture immutable authenticated physical observations with an exact measurement method, and request separate Power, LCD, and Mechanicals model proposals against that consumed basis.
4. **Independent review** — two distinct Administrator reviewers submit three blind opinions on the exact current basis.
5. **Senior adjudication** — a third nonparticipating Senior Administrator resolves one current disagreement with a grounded rationale.
6. **Reports and delivery** — Administrators approve current settled phones, create immutable reports, and deliver each eligible member independently.

## Interaction model

A persistent side navigation exposes only screens permitted for the authenticated principal's server-resolved roles. Each screen uses native HTML forms with labels, bounded textarea inputs, explicit select enums, and table wrappers that scroll horizontally on narrow screens. Native forms include the full adopted input field slices rather than a summarized alternate model.

A single live status region distinguishes loading, empty, allowed, denied, pending, unknown, failed, and stale outcomes. Recoverable failures preserve form drafts because forms are not rebuilt during submission. The interface refreshes current native revision and read projections after each successful mutation.

The client never sends an actor ID or role as business input. Login establishes the server session; all authority comes from the current enabled account. `If-Match`, `Idempotency-Key`, and `X-CSRF-Token` are supplied as transport headers on mutations.

## Visual system

- Pale workspace with white content surfaces, restrained cool-gray borders, and a single blue action accent.
- Galaxy mark used as a local favicon and header image with descriptive alternative text.
- The real shared Inter Variable WOFF2 asset (SHA-256 `693b77d4f32ee9b8bfc995589b5fad5e99adf2832738661f5402f9978429a8e3`) and one shared text family for body, headings, controls, and monospace content. No network font fetch is used, and the file-selection control has custom English text.
- 22px section headings, 14px body text, 4px spacing scale, modest corner radii, clear focus rings, and a reduced-motion preference.
- Semantic status treatments for loading, empty, allowed, denied, pending, unknown, failed, and stale outcomes.
- A 2560×1440-capable operational shell with a compact navigation rail; two- and three-column forms collapse to one column and tables remain horizontally scrollable on narrow screens.

## Evidence and review safety

Evidence upload presents the exact bytes and SHA-256 before the service stores them. The screen states that image evidence cannot establish physical facts. Unknown remains a first-class result. Independent review controls state that peer opinions are hidden and that one reviewer alone leaves the phone pending. Senior adjudication is identified as a separate third-account path.

Authenticated observation capture is a separate typed form and persistence path that runs before model assistance and does not create a native proposal, review, or transition. The optional model-assist form is visually marked as a proposal source, not a review or grade. The server reserves the exact assessment idempotency key before model IO, preserves the full request/response/basis attempt, validates every native field-basis row against the exact observation field/value/method plus evidence and source identities, and offers an explicit action to record the exact successful proposal only while that attempt is current. Missing configuration is shown as pending/unavailable and observation capture remains available. The delivery screen reads the authenticated current basis and immutable historical report snapshots, shows the exact source/evidence/component/opinion/adjudication basis, and exports the exact persisted JSON bytes through a fresh authenticated server read with SHA-256 verification.

## Accessibility

- One clear page heading, landmark regions, skip link, labeled navigation, and main focus target.
- Native controls with labels and keyboard-accessible buttons.
- `aria-live` status regions for async outcomes.
- Tables have header cells and horizontal scroll containers with `tabindex="0"`.
- All images carry descriptive non-empty alternative text.
- Local-only CSS, JavaScript, SVG, and font asset references; no absolute URL or external resource dependency.


