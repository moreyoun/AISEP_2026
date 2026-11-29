# Knowledge

This folder contains the reusable engineering guidance and the Galaxy project's background knowledge and synthetic upstream fixtures.

- `software_engineering_templates/`: reusable engineering templates, structured packs, profiles and maintained releases.
- `project_knowledge/`: project scope, source identities and interpretation boundaries, supplied-input research, and synthetic iPhone upstream examples.
- `project_knowledge/galaxy-phone-inspection/fixtures/ios-appearance-upstream-v2.json`: the current normalized input fixture. Hardware and functional observations represent simulated upstream information, not physical-phone measurements.

Original ecoATM and CTIA documents and derived source-page previews are not included. Their optional locations and document hashes are documented in `../02-workbench-and-prototype/OPTIONAL-SOURCES.md`.

## Browse Knowledge maintenance

The Knowledge interface is included once in the workbench bundle. Start its local server:

```sh
cd ../02-workbench-and-prototype
node serve.mjs
```

Open `http://127.0.0.1:8080/design-preview/storyboard/knowledge/01-library.html` for the three-part Knowledge home. Open `http://127.0.0.1:8080/design-preview/storyboard/knowledge/10-maintain.html` for maintenance.

The interface demonstrates engineering-entry maintenance, source interpretation, project-grouped adaptations, comparison and local version history. Changes made in this review interface stay in that browser's local preview state. It does not publish shared backend knowledge or rewrite the Markdown and JSON files in this folder.
