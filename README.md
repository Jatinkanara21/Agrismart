<div align="center">

# AgriSmart

### Integrated Smart Agriculture Assistance Platform

A data-driven agricultural assistance platform that brings farm management, machine learning predictions, AI-assisted crop diagnostics, weather advisories, mandi intelligence, government schemes, and farmer support tools into one responsive web application.

<p>
  <a href="https://jatinkanara21.github.io/Agrismart/"><strong>Open Live Application</strong></a>
  &nbsp;·&nbsp;
  <a href="https://github.com/Jatinkanara21/Agrismart"><strong>Source Code</strong></a>
  &nbsp;·&nbsp;
  <a href="https://agrismart-app-epcn.onrender.com/api/health"><strong>Backend Health</strong></a>
</p>

<p>
  <img alt="AgriSmart CI" src="https://github.com/Jatinkanara21/Agrismart/actions/workflows/ci.yml/badge.svg">
  <img alt="GitHub Pages Deployment" src="https://github.com/Jatinkanara21/Agrismart/actions/workflows/deploy-pages.yml/badge.svg">
  <img alt="React 19" src="https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black">
  <img alt="TypeScript" src="https://img.shields.io/badge/TypeScript-5-blue?logo=typescript">
  <img alt="Firebase" src="https://img.shields.io/badge/Firebase-Auth%20%7C%20Firestore-FFCA28?logo=firebase&logoColor=black">
  <img alt="Python" src="https://img.shields.io/badge/Python-ML%20Training-3776AB?logo=python&logoColor=white">
</p>

<img src="docs/screenshots/01-landing-page.webp" alt="AgriSmart landing page" width="920">

</div>

---

## About the Project

AgriSmart is a full-stack web application designed to make useful agricultural information easier for Indian farmers to access. Instead of switching between separate services, farmers can manage farm records and use crop, yield, disease, weather, market-price, and government-scheme tools from one place.

The application combines a **React and TypeScript frontend**, an **Express REST API**, **Firebase Authentication and Cloud Firestore**, Python-trained machine learning models, and external weather, market-data, and AI services.

> **Project:** AgriSmart - Integrated Smart Agriculture Assistance Platform  
> **Institution:** LJ University, Department of Computer Applications  
> **Programme:** MCA Integrated  
> **Academic Year:** 2026-2027

## Main Features

| Module | What it does |
|---|---|
| **Authentication & Role Management** | Email/password registration and login, Google Sign-In, password reset, protected routes, and Farmer/Admin access. |
| **Farmer Dashboard** | Summarises farms, cropped area, active crops, expenses, alerts, weather, and mandi highlights. |
| **Farm, Crop & Expense Management** | Create and manage farms, soil details, crop schedules, harvest dates, fertilizer plans, and expense records. |
| **ML Crop Recommendation** | Uses soil nutrients, pH, weather inputs, season, soil type, and irrigation to rank suitable crops. |
| **ML Yield Prediction** | Estimates yield per hectare and total production, with model evaluation metrics and an uncertainty range. |
| **AI Plant Disease Detection** | Accepts crop-leaf images and requests an AI-assisted diagnosis with symptoms, severity, and treatment guidance. |
| **Weather & Field Advisories** | Shows current conditions, a 24-hour outlook, a 7-day forecast, and rule-based agricultural alerts through Open-Meteo. |
| **Mandi Market Intelligence** | Filters commodity prices by state, district, and market. Live data.gov.in / AGMARKNET records are used when configured; otherwise, the UI labels reference data as non-live. |
| **Mandi Price Forecasting** | Generates 7-day, 15-day, and 30-day price projections from historical-style reference series. |
| **AgriBot Assistant** | Provides conversational farming guidance and can accept image context when an AI vision provider is available. |
| **Government Schemes** | Presents information and official links for major Indian agricultural schemes. |
| **Notifications & Reminders** | Organises weather, irrigation, fertilizer, harvest, and market reminders. |
| **Profile & Analysis History** | Maintains farmer profile details and previous crop, yield, disease, and price analysis records. |
| **Admin Console** | Lets authorised administrators manage users and roles, publish custom mandi records, and inspect model/integration status. |

## Application Screenshots

The screenshots below show the main application pages.

<table>
  <tr>
    <td width="50%">
      <h3>1. Home / Landing Page</h3>
      <img src="docs/screenshots/01-landing-page.webp" alt="AgriSmart landing page" width="100%">
    </td>
    <td width="50%">
      <h3>2. Authentication</h3>
      <img src="docs/screenshots/02-authentication.webp" alt="AgriSmart authentication page" width="100%">
    </td>
  </tr>
  <tr>
    <td>
      <h3>3. Farmer Dashboard</h3>
      <img src="docs/screenshots/03-farmer-dashboard.webp" alt="AgriSmart farmer dashboard" width="100%">
    </td>
    <td>
      <h3>4. Farm Management</h3>
      <img src="docs/screenshots/04-farm-management.webp" alt="AgriSmart farm management page" width="100%">
    </td>
  </tr>
  <tr>
    <td>
      <h3>5. Crop Recommendation</h3>
      <img src="docs/screenshots/05-crop-recommendation.webp" alt="AgriSmart crop recommendation page" width="100%">
    </td>
    <td>
      <h3>6. Yield Prediction</h3>
      <img src="docs/screenshots/06-yield-prediction.webp" alt="AgriSmart yield prediction page" width="100%">
    </td>
  </tr>
  <tr>
    <td>
      <h3>7. Disease Detection</h3>
      <img src="docs/screenshots/07-disease-detection.webp" alt="AgriSmart disease detection page" width="100%">
    </td>
    <td>
      <h3>8. Weather & Field Advisories</h3>
      <img src="docs/screenshots/08-weather-advisories.webp" alt="AgriSmart weather page" width="100%">
    </td>
  </tr>
  <tr>
    <td>
      <h3>9. Mandi Market Intelligence</h3>
      <img src="docs/screenshots/09-mandi-market-intelligence.webp" alt="AgriSmart mandi prices page" width="100%">
    </td>
    <td>
      <h3>10. Mandi Price Forecasting</h3>
      <img src="docs/screenshots/10-price-forecasting.webp" alt="AgriSmart price forecasting page" width="100%">
    </td>
  </tr>
  <tr>
    <td>
      <h3>11. AgriBot Assistant</h3>
      <img src="docs/screenshots/11-agribot-assistant.webp" alt="AgriSmart AgriBot assistant" width="100%">
    </td>
    <td>
      <h3>12. Government Schemes</h3>
      <img src="docs/screenshots/12-government-schemes.webp" alt="AgriSmart government schemes page" width="100%">
    </td>
  </tr>
  <tr>
    <td>
      <h3>13. Notifications & Reminders</h3>
      <img src="docs/screenshots/13-notifications-reminders.webp" alt="AgriSmart notifications page" width="100%">
    </td>
    <td>
      <h3>14. Admin Console</h3>
      <img src="docs/screenshots/14-admin-console.webp" alt="AgriSmart admin console" width="100%">
    </td>
  </tr>
</table>

## System Architecture

```mermaid
flowchart TD
    U[Farmer / Administrator] --> UI[React 19 + TypeScript Web App]
    UI --> AUTH[Firebase Authentication]
    UI --> API[Express REST API]
    API --> VERIFY[Firebase Admin Token Verification]
    VERIFY --> DB[(Cloud Firestore)]
    API --> ML[ML Inference Engine]
    ML --> MODELS[Exported Crop & Yield Models]
    API --> WEATHER[Open-Meteo API]
    API --> MANDI[data.gov.in / AGMARKNET]
    API --> AI[Ollama Cloud / Gemini / Groq]
    API --> HISTORY[(Prediction History & Notifications)]
```

### Technology Stack

| Layer | Technologies |
|---|---|
| Frontend | React 19, TypeScript, Vite 6, Tailwind CSS v4 |
| UI & Visualisation | React Router, Recharts, Lucide Icons |
| Backend | Node.js 20+, Express 4, TypeScript |
| Validation & Security | Zod, Helmet, CORS allowlist, express-rate-limit |
| Authentication | Firebase Authentication, Firebase Admin SDK |
| Database | Google Cloud Firestore (NoSQL) |
| ML Training | Python, NumPy, Pandas, Scikit-learn |
| AI Providers | Ollama Cloud, Google Gemini, Groq (optional fallback providers) |
| Weather | Open-Meteo Forecast & Geocoding APIs |
| Market Data | Government of India data.gov.in / AGMARKNET API |
| Deployment | GitHub Pages, Render, Firebase |
| CI | GitHub Actions |

## Machine Learning

The repository contains a Python training pipeline (`ml/train_models.py`) and exported model artefacts used by the backend inference engine.

| Module | Model / Method | Dataset used by training pipeline | Evaluation stored in repository |
|---|---|---:|---|
| Crop Recommendation | RandomForestClassifier - 35 trees, max depth 12 | 2,520 generated agronomic records; 14 crop classes | Test accuracy: **95.24%**; Macro F1: **0.9523**; 5-fold CV accuracy: **94.72%** |
| Yield Prediction | RandomForestRegressor - 40 trees, max depth 14 | 2,520 generated agronomic records | MAE: **1.032 t/ha**; RMSE: **2.0002 t/ha**; R2: **0.9909**; 5-fold CV R2: **0.9884** |
| Mandi Price Forecast | Seasonal / harmonic trend with arrival-elasticity modelling | 1,260 generated reference records across 14 mandi-commodity series | Holdout MAE: **INR 44.44/qtl**; RMSE: **INR 55.51/qtl**; R2: **0.3061** |

**Important data note:** The crop and yield datasets, and the historical-style mandi reference series, are generated by the repository's training script. These metrics describe evaluation on those prepared datasets; they are **not evidence of field-trial accuracy on real farms**. The price-forecast R2 is modest, so its output should be treated as an estimate rather than a guaranteed market outcome.

## External Services & Data Sources

- **Firebase:** User authentication, role-aware access, Firestore persistence, and security rules.
- **Open-Meteo:** Geocoding, current weather, hourly and daily forecasts, and ET0 evapotranspiration estimates. Weather responses are cached by the backend.
- **data.gov.in / AGMARKNET:** Live mandi records when `DATA_GOV_IN_API_KEY` is configured. If the live feed is unavailable or not configured, AgriSmart returns clearly labelled reference records instead.
- **Ollama Cloud:** Primary hosted text and vision model provider.
- **Google Gemini and Groq:** Optional AI fallback providers when configured.
- **Government portals:** Scheme information links point to official Indian government websites.

## Firestore Data Model

The backend uses these top-level Firestore collections:

| Collection | Purpose |
|---|---|
| `users` | Farmer and administrator profiles, roles, and account status. |
| `farms` | Farm details, with crop and expense records embedded in each farm document. |
| `prediction_history` | User-scoped crop, yield, disease, and price analysis history. |
| `notifications` | User-scoped reminders and alerts. |
| `market_records` | Custom mandi records published by administrators. |

Firestore ownership rules are maintained in `firebase/firestore.rules`; disease-image storage rules are in `firebase/storage.rules`. If Firebase Admin is not configured for local development, the backend can use its local JSON data-store fallback.

## Run AgriSmart Locally

### Prerequisites

- Node.js **20 or later**
- npm
- Python 3 (only required if you want to retrain the ML models)
- A Firebase project for persistent authentication and cloud storage
- Optional API credentials for live mandi data and hosted AI providers

### 1. Clone the repository

```bash
git clone https://github.com/Jatinkanara21/Agrismart.git
cd Agrismart
```

### 2. Install dependencies

```bash
npm run install:all
```

### 3. Configure environment variables

Copy the example file:

```bash
cp .env.example .env
```

Open `.env` and configure the values required for your setup.

**Backend configuration**

| Variable | Purpose |
|---|---|
| `PORT` | Backend port; defaults to `5000`. |
| `FRONTEND_ORIGIN` | Allowed frontend origin for CORS. |
| `FIREBASE_PROJECT_ID` | Firebase project ID. |
| `FIREBASE_SERVICE_ACCOUNT_JSON` | Firebase Admin service-account JSON. Alternatively, use `GOOGLE_APPLICATION_CREDENTIALS` with the project ID. |
| `ADMIN_EMAILS` | Comma-separated administrator email addresses. |
| `DATA_GOV_IN_API_KEY` | Optional key for live official mandi data. |
| `OLLAMA_API_KEY` | Optional primary hosted AI provider key. |
| `GEMINI_API_KEY` | Optional Gemini fallback key. |
| `GROQ_API_KEY` | Optional Groq fallback key. |

**Frontend configuration**

| Variable | Purpose |
|---|---|
| `VITE_API_BASE_URL` | Backend API base URL; local default is `http://localhost:5000/api`. |
| `VITE_FIREBASE_API_KEY` | Firebase web app configuration. |
| `VITE_FIREBASE_AUTH_DOMAIN` | Firebase Authentication domain. |
| `VITE_FIREBASE_PROJECT_ID` | Firebase project ID. |
| `VITE_FIREBASE_STORAGE_BUCKET` | Firebase Storage bucket. |
| `VITE_FIREBASE_MESSAGING_SENDER_ID` | Firebase messaging sender ID. |
| `VITE_FIREBASE_APP_ID` | Firebase web app ID. |

> **Security:** Never commit `.env`, Firebase service-account JSON, or server-side API keys. Variables prefixed with `VITE_` are bundled into the browser application and must contain only public client configuration - not private secrets.

### 4. Start the development servers

```bash
npm run dev
```

The development script starts the backend and frontend. By default:

- Frontend: `http://localhost:5173`
- Backend API: `http://localhost:5000`
- Health endpoint: `http://localhost:5000/api/health`

### 5. Optional: retrain the ML models

The repository already includes exported model files. Retraining is only needed when changing the training pipeline or datasets.

```bash
python -m pip install numpy pandas scikit-learn
npm run ml:train
```

### 6. Run quality checks and build

```bash
npm run typecheck
npm run lint
npm test
npm run build
```

## Deployment

- **Frontend:** GitHub Pages deployment is automated through `.github/workflows/deploy-pages.yml`.
- **Backend:** `render.yaml` defines the Render web service and its deployment configuration.
- **Firebase:** Authentication and Firestore are configured through Firebase project settings and environment variables.
- **Continuous Integration:** `.github/workflows/ci.yml` runs type checking, linting, tests, and production builds on pushes and pull requests to `main`.

Live links:

- Frontend: [AgriSmart Web App](https://jatinkanara21.github.io/Agrismart/)
- Backend health endpoint: [AgriSmart API Health](https://agrismart-app-epcn.onrender.com/api/health)

## Security Highlights

- Firebase ID tokens are verified by the backend for protected operations.
- Farmer/Admin access is checked on the server; users cannot promote their own role through profile updates.
- Firestore rules restrict access to owner-scoped data, with administrator access for protected management operations.
- Zod validates API request payloads.
- Helmet, CORS restrictions, and API rate limiting are enabled.
- Server-side API keys and Firebase service-account credentials must remain outside the frontend bundle.

## Known Limitations

- Live mandi data requires a valid `DATA_GOV_IN_API_KEY`; reference records are labelled as non-live.
- Live AI chat and disease vision require an available configured provider and valid provider credentials. When providers are unavailable, the application returns clearly marked fallback guidance.
- Crop and yield model metrics are based on generated training data and need validation with representative real-world agricultural datasets before being used for operational decisions.
- Price forecasting has a modest holdout R2 (**0.3061**) and cannot anticipate sudden policy changes, extreme weather events, or abrupt market shocks.
- The platform requires internet access for cloud authentication and external API/AI integrations.

## Project Team

Developed as an MCA Integrated academic project at **LJ University, Department of Computer Applications**.

| Team Member | Contribution |
|---|---|
| **Jatin Kanara** | Team Lead - Full-Stack Development & ML |
| **Jaydeep Rathod** | Project Planning, QA & Documentation |
| **Krish Sabalpara** | Agricultural Domain & Dataset Research |

## References

- [React](https://react.dev/)
- [TypeScript](https://www.typescriptlang.org/docs/)
- [Vite](https://vite.dev/guide/)
- [Express](https://expressjs.com/)
- [Firebase](https://firebase.google.com/docs)
- [Scikit-learn](https://scikit-learn.org/stable/)
- [Open-Meteo](https://open-meteo.com/en/docs)
- [Government of India Open Government Data Platform](https://www.data.gov.in/)
- [Ollama Documentation](https://docs.ollama.com/)
- [Google Gemini API](https://ai.google.dev/gemini-api/docs)
- [Groq API](https://console.groq.com/docs/overview)

---

<div align="center">
  <strong>AgriSmart - Helping farmers make more informed decisions with accessible digital tools.</strong>
  <br>
  Built by the AgriSmart team at LJ University.
</div>