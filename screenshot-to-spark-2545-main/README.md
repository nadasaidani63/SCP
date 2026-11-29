# CoastGuard AI

CoastGuard AI displays real historical shoreline transects and validated observations for Hammamet, Tunisia. It reads data from the companion FastAPI backend in `../GeoGard_backend/backend`. The available 30 m imagery does not support a validated prediction model, so the app reports model readiness without fabricating forecasts.

## Run locally (Windows PowerShell)

From the parent `app` folder, install the backend requirements into a local environment:

```powershell
py -3.12 -m venv .venv
.venv\Scripts\python.exe -m pip install -r GeoGard_backend\backend\requirements.txt
```

Start the backend in one terminal:

```powershell
Set-Location GeoGard_backend\backend
..\..\.venv\Scripts\python.exe -m uvicorn app.main:app --host 127.0.0.1 --port 8011
```

Start the frontend in a second terminal:

```powershell
Set-Location screenshot-to-spark-2545-main
npm install
npm run dev
```

Open the URL printed by Vite (normally `http://localhost:5173`). The frontend defaults to `http://127.0.0.1:8011`; override it with `VITE_COASTGUARD_API_URL` if the backend runs elsewhere. The header health indicator checks the API and its configured datasets.

## API-backed pages

- `/` and `/map` load the CoastGuard transect GeoJSON and quality report.
- `/analytics` loads validated observations and the quality report.
- `/data-sources` loads the quality report, transects, and water-mask metadata.
- `/about` and `/predictions` load the quality report. Predictions explicitly show that no validated model is available.
- Transect details load the selected transect and its observations on demand.

The frontend API client and TanStack Query options are in `src/lib/api/client.ts` and `src/lib/api/queries.ts`. The backend exposes `/api/health`, `/coastguard/quality`, `/coastguard/transects`, `/coastguard/transects/{id}`, `/coastguard/observations`, and `/api/watermask/info`.

## Checks

```powershell
npm run build
npm test
npm run lint
```

Historical and satellite values carry provenance labels. No forecast values are generated or presented as measurements.
