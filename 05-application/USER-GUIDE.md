# Galaxy Inspection — local user guide

This guide describes the English appearance-inspection workspace included in this publication. Account names below are setup examples; a fresh database has no preconfigured users.

## Open the application

Follow [START-HERE.md](START-HERE.md) to start the local server, initialize an external SQLite database, and create independent accounts. With the default launch settings, open **http://127.0.0.1:58540/** and keep the server running while using the software.

The current scope is **Apple iPhone / iOS appearance inspection using ecoATM**. Hardware information and functional observations arrive from an upstream agent. Galaxy does not repeat those functional tests. Its own work is to collect attributable photos, propose appearance findings, obtain independent human reviews, approve the resolved result and deliver each phone against an immutable report.

## Accounts and responsibilities

Provision the accounts in [START-HERE.md](START-HERE.md) and choose a separate password for each user. No default credentials or runtime database are shipped.

| Account | Displayed role | Work to perform |
| --- | --- | --- |
| `galaxy.intake` | Intake clerk | Import supplied upstream records; create batches, assign phones and manage permitted corrections. |
| `galaxy.inspector` | Inspector | Upload the phone's original appearance photos and run the appearance agent. |
| `galaxy.administratorA` | Administrator | Submit one independent review of all current findings. |
| `galaxy.administratorB` | Administrator | Submit the other independent review without seeing the first review. |
| `galaxy.seniorC` | Senior administrator | Resolve disagreements between the two initial reviewers. |
| `galaxy.finalReviewer` | Senior reviewer | Record separate final approval, create the immutable report and deliver the phone. Reopen an approved result when correction is needed. |

Select **Sign out** before changing accounts. Tabs in the same browser profile share the login. Use **Refresh record** after another person changes a device. The server checks permissions and identity independently of the visible controls.

An evidence author cannot provide either independent review. The two initial reviewers must be different people. An adjudicator and the final reviewer must each be separate from the evidence author and the two initial reviewers. An account with both senior roles may adjudicate and finally approve, but the example `galaxy.seniorC` account is assigned only the adjudication role.

## Main pages

| Page | Purpose |
| --- | --- |
| **Devices** | Search by device, model or batch; filter by status; open one device's complete inspection record. |
| **Batches** | See member devices and delivered, approved and pending counts. Completed phones can be delivered while other members remain pending. |
| **Adjudication** | Available to eligible senior administrators; resolve current review disagreements with supporting evidence and a rationale. |

Each device has **Supplied context**, **Photo evidence**, **Appearance assessment**, **Independent reviews**, **Final approval**, **Delivery** and **Activity** sections. The section links on the right move within the same device record.

## 1. Import supplied context

1. Sign in as `galaxy.intake`.
2. On **Devices**, select **Import upstream records**.
3. Choose the upstream agent's JSON export and select **Import records**. The application imports device identity, acquisition session, record revision, hardware fields, functional observations and source provenance.
4. For a local walkthrough without upstream integration, **Load sample batch** imports six synthetic iPhone input records. It creates no photos, agent findings, reviews, approvals or deliveries.
5. Open the desired device. **Supplied context** is read-only. Expand **Functional observations** and **Input details** to inspect the imported values and their origin.

CPU, GPU and chip descriptions are published model specifications, not measurements of this particular phone. The sample's unit values and functional results are simulated. Unknown, negative and not-provided observations remain distinct. A vendor's display-pass or working label does not establish the corresponding ecoATM result.

### Manage batches

As Intake clerk, open **Batches**, select **Create batch**, enter the **Batch name**, and confirm. The application generates the batch ID. A newly created batch is empty until phones are assigned.

Select **Assign phone** on the destination batch, choose the batch and an imported phone, and confirm. This moves the phone from its previous batch while retaining its inspection history. An approved phone must first be reopened by the Senior reviewer before it can move. Batch membership does not create an assessment, human approval or delivery.

## 2. Add the phone's photos

1. Sign in as `galaxy.inspector` and open the device.
2. In **Photo evidence**, use **Upload photo** for the relevant view: **Front**, **Back**, **Edges** or **Lit screen**.
3. Choose the original photograph and set **Evidence type** to **Photo of this phone**. Describe its capture conditions and select **Save photo**. Multiple photos may be retained for a view. Use the replacement selection when a new photo supersedes an earlier original.
4. Select a photo to inspect its original, author, time and provenance. **Evidence records** retains earlier versions.

Photograph the same identified phone. A lit-screen photo can show visible display appearance; it does not by itself prove touch response, charging, microphone performance or other dynamic functions. Missing views keep dependent findings unknown; they do not automatically invalidate unrelated visible regions.

Use **Source standard illustration** or **Test placeholder** only for that kind of demonstration input. The evidence type and capture note remain visible with the stored original. Source examples are **not photographs of the inspected device**, and some are not iPhones. Neither illustrations nor placeholders can support a physical-unit pass/fail conclusion.

### Request missing evidence

An Inspector, Administrator, Senior administrator or Senior reviewer can select **Request evidence** in **Photo evidence** before approval. Choose the **Required views**, explain **What is needed and why?**, and select **Save evidence request**. Reopen an approved inspection before requesting a correction.

The request is retained with the device and progresses through **Requested**, **Evidence received** and **Reassessed**. The Inspector must supply genuinely new original photos for the requested views; uploading another copy of an existing image does not fulfil the request. Receiving evidence does not approve it. Run a current assessment and complete the required current human reviews before final approval. An outstanding request keeps approval blocked. During sealed independent review, another person's request note may remain hidden to avoid disclosing their opinion.

## 3. Run appearance assessment

1. As Inspector, select **Run appearance agent**.
2. Wait for the recorded result. A pending attempt, unavailable configuration or failed call is displayed explicitly. Refresh the record if the attempt remains in progress.
3. Inspect the proposed findings for display glass, back cover, camera cover, frame, housing, buttons and lit-screen appearance.

The optional runtime profile uses DeepSeek Flash with high reasoning effort. Configure a compatible endpoint and dedicated key as described in START-HERE before requesting an assessment. Without configuration the assessment is unavailable. Connection status is not evidence that an assessment succeeded. Every successful result remains a proposal until human review and explicit final approval.

Some criteria require supplied physical checks or tool measurements. A still image cannot establish whether a SIM tool can enter a seam or whether a mark exceeds a Pinky Tool threshold. Missing support must remain **Unknown**. A frame-bend exception requires all of its documented preconditions, rather than a visual impression alone.

## 4. Obtain two independent reviews

1. Sign in as `galaxy.administratorA` and open the assessed device.
2. In **Independent reviews**, choose a decision for every finding: accept the proposal, revise it with a supported result, or mark it unknown. **Revise finding** exposes the revised text, result, **Supporting original photos** and finding rationale. Select all current originals that support the revision. For a frame revision, explicitly record **Visible bend** as Yes, No or Unknown.
3. Write the appearance summary and rationale, then select **Submit review**. Nothing is preselected for the reviewer.
4. Sign out and repeat with `galaxy.administratorB`.

Before both current reviews are submitted, peer decisions and rationale stay hidden. Each reviewer can read their own submitted review. Two people agreeing on unsupported assumptions does not establish a source fact; unknown findings must be resolved before final approval.

## 5. Resolve a disagreement

When the current reviews disagree, the device shows **Needs adjudication**. Sign in as `galaxy.seniorC`, open **Adjudication**, and select the device. Inspect both submitted reviews and the original evidence, then enter a supported resolution and rationale for every conflicting finding. Select all **Supporting original photos** for that resolution and explicitly record **Visible bend** when resolving the frame finding.

An adjudication resolves the disagreement. It does not itself approve the device, create a report or deliver it. If the evidence is insufficient, retain an unknown result and obtain the missing support.

## 6. Approve, report and deliver

1. Sign in as `galaxy.finalReviewer`.
2. Once the current assessment, two reviews and any adjudication are resolved with no unknown findings, select **Approve appearance**. Enter the decision note and confirm.
3. Select **Create report**. The report freezes the approved findings, supplied context, exact evidence basis and human decisions.
4. Select **Preview report** to read it. **Download report JSON** retrieves its immutable structured record.
5. Select **Deliver phone**, enter the handoff note and confirm.
6. Open **Batches** to verify that this member is delivered while unfinished members remain pending.

This is an appearance report. The application does not invent a full supplier grade from absent source facts.

## 7. Correct a result without losing history

An approved or delivered result must first be reopened by the Senior reviewer with a reason. Reopening suspends current approval and delivery eligibility; it preserves earlier originals, decisions, reports and delivery receipts.

After reopening, the Inspector may replace or add evidence. An authorized intake or inspection account may use **Import corrected upstream record** in **Input details**. The correction must identify the same phone and retain valid record/session lineage; a record belonging to another phone is rejected.

Changed dependencies expire the affected appearance observations. Unchanged supported observations remain visible on their original basis. They are not a new assessment or an automatic reuse of human approval. Obtain a current assessment and current human reviews before approval, report generation and delivery become eligible again.

### Explicitly reuse your own unchanged opinions

After a successful current assessment, sign in as the original Administrator who wrote the earlier review. In **Independent reviews**, expand **Your previous opinions** and select **Check unchanged opinions** for the relevant earlier review. The application compares each opinion's original photos, source and dependent upstream facts with the current basis.

Select only the eligible opinions, enter the **Carry rationale**, and choose **Use selected opinions**. This copies those specific earlier conclusions into your private review draft. It does not accept a different new model proposal, submit your review, disclose a peer's opinion or restore an earlier approval.

Check every remaining finding explicitly, complete the current appearance summary and rationale, and select **Submit review**. Only the original author may carry an opinion. Changed or unsupported opinions require fresh review, and the other Administrator still submits their own independent current review.

Earlier reports remain immutable historical records. While the new independent review round is sealed, report content is unavailable so it cannot reveal earlier peer opinions. Historical reports never authorize delivery of the changed result.

## Recovery and evaluation boundaries

- **A record changed while you were working:** refresh and inspect its current evidence. A local unfinished review is tied to the account, device and assessment basis; do not submit an opinion against an obsolete basis.
- **Assessment unavailable or failed:** inspect the displayed error and the configured runtime. Do not replace the result with an invented successful finding.
- **An action is unavailable:** check the current account and the preceding inspection conditions. Approval needs resolved findings; delivery needs a current approved report.
- **No devices appear:** import real upstream records, or load the clearly synthetic input-only sample for evaluation.

Local workflow checks, synthetic inputs and source illustrations demonstrate software behavior. They do not establish inspection accuracy, company acceptance or completed human review of a real phone. The application retains legacy native routes and separate native state; the appearance workspace does not silently reinterpret older records as this case.


