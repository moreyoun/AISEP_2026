# Run Galaxy Inspection locally

This folder contains the runnable Galaxy iPhone appearance-inspection application, including its browser UI, HTTP server, SQLite migrations, domain logic, model adapter and tests. It uses Node.js 24 or newer, including the built-in SQLite module. No npm dependency installation is needed.

The application accepts hardware information and functional observations from an upstream agent. It adds original appearance photos, an appearance-assessment proposal, two independent human reviews, conflict adjudication, final approval, an immutable report and per-phone delivery. It does not perform the upstream functional tests itself.

## 1. Start a fresh local database

Open PowerShell in this `05-application` folder and run:

```powershell
.\start-local.ps1
```

Open `http://127.0.0.1:58540/`. Keep the terminal open; use Ctrl+C to stop the server. The default data directory is `%LOCALAPPDATA%\GalaxyInspection`, outside the published application. A fresh database contains no accounts or inspections. No passwords, API keys or runtime database are distributed.

To choose a different port or data directory:

```powershell
.\start-local.ps1 -Port 58541 -DataDirectory C:\galaxy-data
```

The equivalent commands work without the PowerShell helper. Run them from `source/`:

```powershell
node application/manage.mjs migrate --data-dir C:\galaxy-data
node application/server.mjs --host 127.0.0.1 --port 58540 --data-dir C:\galaxy-data
```

## 2. Create independent local accounts

In a second PowerShell window, open `05-application` and run the following to create one account. Set `$dataDirectory` to the same absolute directory used by the server. Choose your own password with at least 12 characters.

```powershell
$dataDirectory = Join-Path $env:LOCALAPPDATA 'GalaxyInspection'
$securePassword = Read-Host 'Password for galaxy.intake (at least 12 characters)' -AsSecureString
$plainPassword = [System.Net.NetworkCredential]::new('', $securePassword).Password
try {
    $plainPassword | node .\source\application\manage.mjs create-user `
        --data-dir $dataDirectory `
        --username galaxy.intake `
        --roles role.intake `
        --password-stdin
    if ($LASTEXITCODE -ne 0) { throw 'Account creation failed.' }
} finally {
    Remove-Variable plainPassword,securePassword -ErrorAction SilentlyContinue
}
```

Repeat the command with each username and role below. These are suggested account names, not preconfigured logins.

| Suggested username | Responsibility | Exact value for `--roles` |
| --- | --- | --- |
| `galaxy.intake` | Import upstream records and manage batches | `role.intake` |
| `galaxy.inspector` | Upload original photos and request an assessment | `role.inspector` |
| `galaxy.administratorA` | First independent review | `evolution.change-3307d5691b64eac93d2daddc.role.administrator` |
| `galaxy.administratorB` | Second independent review | `evolution.change-3307d5691b64eac93d2daddc.role.administrator` |
| `galaxy.seniorC` | Resolve review disagreements | `evolution.change-3307d5691b64eac93d2daddc.role.seniorAdministrator` |
| `galaxy.finalReviewer` | Final approval, report and delivery | `role.reviewer` |

Use six distinct people/accounts for this walkthrough. The evidence author cannot review their own evidence; the two initial reviewers must differ; the adjudicator and final reviewer must each differ from the evidence author and both initial reviewers. Senior Administrator and Senior reviewer are separate capabilities.

## 3. Import inputs and inspect a device

Follow [USER-GUIDE.md](USER-GUIDE.md) for the complete UI workflow. Start as Intake clerk, select **Import upstream records**, then import the upstream JSON or select **Load sample batch**. The sample contains six synthetic iPhone input records; it adds no photos, findings, reviews, approvals or deliveries.

Without model provisioning, the server, login and input/evidence pages remain usable. **Run appearance agent** reports an unavailable assessment until the model connector has valid configuration. The package does not ship a fabricated successful model result or preapproved phone.

## 4. Configure optional model inference

The runtime profile uses DeepSeek Flash with high reasoning effort. An operator must supply a compatible endpoint and a dedicated API key. The exact descriptor contract and template are documented under **Optional configured model assist / Exact descriptor** in [the source README](source/application/README.md). Put a completed descriptor in an external file, then set the two process variables before starting the server:

```powershell
$env:AISEP_APP_MODEL_DESCRIPTOR = Get-Content C:\galaxy-secrets\model-descriptor.json -Raw
$secureKey = Read-Host 'Dedicated model API key' -AsSecureString
try {
    $env:AISEP_APP_MODEL_API_KEY = [System.Net.NetworkCredential]::new('', $secureKey).Password
    .\start-local.ps1
} finally {
    Remove-Item Env:AISEP_APP_MODEL_API_KEY -ErrorAction SilentlyContinue
    Remove-Variable secureKey -ErrorAction SilentlyContinue
}
```

Restart the server whenever the descriptor or API key changes. Keep both outside the publication and do not commit them. No live model service or API credit is included with this package.

## Tests, backup and restore

Run the supplied tests from `source/`:

```powershell
npm test
```

From `source/`, create a backup outside the publication:

```powershell
node application/manage.mjs backup --data-dir C:\galaxy-data --output C:\galaxy-backups\galaxy.sqlite
```

Stop the server before restoring:

```powershell
node application/manage.mjs restore --data-dir C:\galaxy-data --input C:\galaxy-backups\galaxy.sqlite
```

The browser uses the local server; opening `web/index.html` directly is not a supported launch method. The bundled Inter font license is at [LICENSE-Inter.txt](source/application/web/assets/LICENSE-Inter.txt).
