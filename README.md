# AISEP: Galaxy Inspection

Intermediate and final deliverables for the Galaxy iPhone appearance-inspection case: requirements, interactive workbench views, business prototypes, task definitions, shared Knowledge, and the runnable application.

Galaxy receives hardware metadata and functional-test results from an upstream agent, inspects phone appearance from photographs, and requires human approval before delivery. The case develops from one review per phone (S1), to two independent reviewers with senior adjudication (S2), and then to batch delivery and controlled corrections (S3). The active grading source is ecoATM; CTIA is reference material.

## Contents

| Folder | Contents |
| --- | --- |
| [01-requirements](01-requirements/README.md) | Opening request, clarification, S1/S2/S3 Understanding, scenarios, structured DSL and requirement changes |
| [02-workbench-and-prototype](02-workbench-and-prototype/README.md) | Interactive AISEP storyboard, business prototypes and full graph HTML |
| [03-engineering](03-engineering/README.md) | Project analysis, method selection, lifecycle, 16 task definitions and 46 dependencies |
| [04-knowledge](04-knowledge/README.md) | Shared engineering guidance, project background, synthetic upstream fixtures and maintenance UI |
| [05-application](05-application/START-HERE.md) | Galaxy application source, SQLite migrations, user management and portable startup instructions |

## Browse the interactive views

Install Node.js 24 or newer. From the repository root:

```sh
node 02-workbench-and-prototype/serve.mjs
```

Open the local URL printed by the server. The workbench storyboard provides local review interactions and sample states. The separately runnable Galaxy application is in `05-application`; see its [startup guide](05-application/START-HERE.md) and [user guide](05-application/USER-GUIDE.md).

## Read the case

1. [Opening request and clarification](01-requirements/opening/README.md).
2. [S1](01-requirements/s1/understanding.md): supplied upstream context, photo evidence, appearance assessment and human final approval.
3. [Requirement changes](01-requirements/changes/README.md), [S2](01-requirements/s2/understanding.md) and [S3](01-requirements/s3/understanding.md): independent review, adjudication, batches, delivery and corrections.
4. [Task definitions](03-engineering/tasks/task-definitions.md) and the matching machine-readable [TASK.json](03-engineering/tasks/TASK.json).
5. [Final application](05-application/START-HERE.md).

Structured artifacts retain their original schema and metadata. Synthetic upstream records are supplied for local use. Fresh application accounts and runtime data are created locally.

## Source documents and notices

Original supplier standards are not redistributed as standalone attachments in this repository. The Knowledge documentation describes optional local source-document assets. Source references and existing UI illustrations remain part of the case artifacts. Bundled font notices are included alongside their assets.

This repository contains the selected case deliverables. Screenshot and PDF figure collections, experiment reports, model transcripts, consumption statistics, comparison experiments and local runtime state are outside its scope.
