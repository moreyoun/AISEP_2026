# Opening request and clarification

Galaxy Inspection is a Web application that receives a separate agent's iPhone hardware and functional-test results, assesses appearance from photos, and requires human final approval. The requirement route is opening → S1 → CR-01 → S2 → CR-02 → S3.

## Opening request

> We already have an agent that collects iPhone hardware information and performs functional tests using the ecoATM standard. We need a web app that receives its results, checks each phone’s appearance from photos, and sends the result for human final approval. The ecoATM standard is attached.

## First clarification

Questions are presented as option cards without a preselected answer. Each card also provides **Let AI decide** and **Other**. After submission, Conversation retains the selected answer and the complete original request.

| Question | Offered choices | Selected case answer |
| --- | --- | --- |
| How will staff add phone photos? | Upload saved photos; Upload or take photos; Let AI decide; Other | Upload saved photos |
| If photos are insufficient, what should happen next? | Ask for another photo; Save as incomplete; Let AI decide; Other | Ask for another photo; affected findings remain unknown |
| What should the report include? | Appearance findings and final decision; Also include the upstream test summary; Let AI decide; Other | Also include the upstream test summary, visibly separate from appearance findings |

The opening already establishes Web, iPhone/iOS, supplied upstream data, ecoATM and human final approval. These are context rather than additional questions. Two independent reviewers and batch delivery are introduced by later feedback.

## Context carried into S1

- Hardware collection and functional tests belong to the upstream agent. This application preserves their attribution and test meaning.
- CPU/GPU are model metadata; they are not per-unit diagnostic results or ecoATM grading criteria.
- Appearance findings must refer to adequate photos. An absent observation remains unknown.
- A supplier LCD pass does not automatically establish ecoATM LCD Y; a generic Working result does not automatically establish Power Y.
- The attachment supplies a project source. Uploading it alone does not publish a reusable shared Knowledge item.
- The case route uses synthetic upstream records. No real-phone model result is established by these requirement artifacts.

Continue with [S1 understanding](../s1/understanding.md), [S1 scenarios](../s1/scenarios.md) and [S1 structured requirements](../s1/S1.json).

The source retains its existing artifact-origin metadata. These answers define the packaged case script.
