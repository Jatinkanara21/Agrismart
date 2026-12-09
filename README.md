# AgriSmart — Intelligent Precision Agriculture Platform

AgriSmart is a full-stack agricultural intelligence platform built with **React 19 + TypeScript + Tailwind CSS**, **Express + TypeScript**, **Python scikit-learn ML models**, **Firebase Authentication & Firestore**, **Open-Meteo Weather**, **data.gov.in / Agmarknet Mandi Intelligence**, and **Ollama Cloud (`llama3.2` & `llama3.2-vision`)**.

## Core Features

1. **Authentication & RBAC**: Firebase email/password, Google Sign-In, registration, password reset, protected routes, and server-verified `farmer` / `admin` roles. (Includes an explicitly labeled Local Demo Auth fallback when Firebase keys are not yet configured in `.env`.)
2. **Farmer Dashboard**: Farm stats, active crops, live Open-Meteo weather summary, mandi highlights, AI quick links, and actionable notifications.
3. **Crop Recommendation**: Real trained scikit-learn `RandomForestClassifier` (2,520 agronomic samples) analyzing N, P, K, pH, temperature, humidity, rainfall, soil type, season, and irrigation.
4. **Plant Disease Detection**: Leaf/crop image upload & camera capture sent securely to backend `llama3.2-vision` (Ollama Cloud) with honest structured fallback when unconfigured.
5. **Yield Prediction**: Real trained `RandomForestRegressor` predicting yield/ha and total production (tonnes) with 90% confidence intervals and real holdout evaluation metrics (**MAE**, **RMSE**, **R²**).
6. **Live Weather & Agri-Alerts**: Open-Meteo current weather, 24h hourly forecast, 7-day outlook, rainfall, humidity, ET0, and agricultural advisories.
7. **Mandi Market Intelligence**: Official `data.gov.in` / Agmarknet integration (when `DATA_GOV_IN_API_KEY` is configured) + curated historical Agmarknet-schema dataset clearly tagged with live/reference provenance.
8. **AI Price Prediction**: 7-day, 15-day, and 30-day commodity modal price forecasts with confidence bands, backtest metrics, and transparent limitations.
9. **AgriBot Assistant**: Ollama Cloud (`llama3.2` text + `llama3.2-vision` image analysis) via secure backend proxy.
10. **Farm Management**: Full CRUD for farms, land, soil NPK/pH, crops, planting/harvest dates, irrigation, fertilizers, and expenses.
11. **Farmer Profile & History**: Manage farmer profile and view prediction/analysis history.
12. **Admin Dashboard**: Protected by server-side admin verification — manage users/roles, add market records, inspect ML metrics, and check integration & system health.
13. **Government Schemes**: Verified Indian central agricultural schemes (`pmkisan.gov.in`, `pmfby.gov.in`, `enam.gov.in`, `soilhealth.dac.gov.in`, KCC, PM-KUSUM, PKVY).
14. **Notifications & Reminders**: Weather, irrigation, fertilizer, harvest, and market alerts.
15. **Security & Firebase Rules**: Strict Firestore & Storage ownership rules, Zod validation, Helmet, CORS, rate limiting, and zero frontend API secret exposure.

## Setup & Commands

```bash
# 1. Copy environment variables
cp .env.example .env

# 2. Install dependencies
npm run install:all

# 3. Train & evaluate ML models (optional; pre-exported in backend/src/ml/models/)
npm run ml:train

# 4. Run development servers (Backend :5000 + Frontend :5173)
npm run dev

# 5. Quality checks & production build
npm run typecheck
npm run lint
npm test
npm run build
```
