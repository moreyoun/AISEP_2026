# Workbench and business prototype

This folder contains the Galaxy case's independently browsable requirements pages, current-understanding views, interactive business prototypes, DSL views, engineering-plan interfaces and Knowledge maintenance interfaces. Shared UI assets are included once under `source/agent-v1/ui/`.

## Browse locally

Use Node.js 24 or newer. No dependency installation is needed.

```sh
node serve.mjs
```

Open `http://127.0.0.1:8080/`. Select a different port with `node serve.mjs --port 8081`. Pages using JavaScript modules need this local HTTP server. Directly opening those files from disk is not supported.

The index links the opening request, initial clarification, S1 proposal, review feedback and S2 change, batch-delivery feedback and S3 change, Build and its four engineering detail pages. It also links Knowledge and the standalone business prototype.

## Contents

- `source/agent-v1/ui/design-preview/storyboard/`: page HTML, renderer and interaction modules, component styles and complete graph HTML exports.
- `source/agent-v1/ui/shared/`: shared design tokens and the local Inter font with its license.
- `source/agent-v1/ui/studio/task-graph-layout.js`: task-graph layout dependency.
- `standalone-prototype/index.html`: a self-contained Galaxy device-detail and human-review interface, without the AISEP workbench shell.

Knowledge data files are maintained in `../04-knowledge/`. Its maintenance UI links to the single copy included here.

## Interface scope

These are local review interfaces with predefined sample behavior. They do not call a production model, compile or execute native DSL, create production projects, authenticate accounts, or persist records in a backend database. Role switching and review scenarios demonstrate interface behavior. Browser-local storage preserves selected review state and drafts where supported. The final runnable software is provided separately in the case package.

The copied interfaces retain their original scope and data labels. Original source-standard PDFs and their page previews are omitted from this distribution. Their existing links will become available only after the optional files are supplied; see [OPTIONAL-SOURCES.md](OPTIONAL-SOURCES.md).
