"""
AgriSmart ML Training & Evaluation Pipeline
-------------------------------------------
Generates curated agronomic & historical mandi datasets, trains real scikit-learn
RandomForest models for:
  1. Crop Recommendation (RandomForestClassifier)
  2. Crop Yield Prediction (RandomForestRegressor, evaluated with MAE, RMSE, R2)
  3. Mandi Price Forecast Backtest (Seasonal + Arrival-Elasticity Ridge/Trend evaluation)

Exports portable JSON tree ensembles and evaluation metrics to
`backend/src/ml/models/` so the TypeScript backend runs exact trained inference.
"""

from __future__ import annotations

import json
import math
from datetime import datetime, timedelta, timezone
from pathlib import Path
import numpy as np
import pandas as pd
from sklearn.ensemble import RandomForestClassifier, RandomForestRegressor
from sklearn.linear_model import Ridge
from sklearn.metrics import (
    accuracy_score,
    f1_score,
    mean_absolute_error,
    mean_squared_error,
    r2_score,
)
from sklearn.model_selection import KFold, StratifiedKFold, cross_val_score, train_test_split
from sklearn.tree import DecisionTreeClassifier, DecisionTreeRegressor

ROOT_DIR = Path(__file__).resolve().parent.parent
DATA_DIR = ROOT_DIR / "ml" / "data"
EXPORT_DIR = ROOT_DIR / "backend" / "src" / "ml" / "models"
DATA_DIR.mkdir(parents=True, exist_ok=True)
EXPORT_DIR.mkdir(parents=True, exist_ok=True)

RNG = np.random.default_rng(42)

SOIL_TYPES = ["Alluvial", "Black", "Red", "Laterite", "Loamy", "Sandy", "Clay"]
SEASONS = ["Kharif", "Rabi", "Zaid", "Whole Year"]
IRRIGATIONS = ["Rainfed", "Canal", "Drip", "Sprinkler", "Tubewell"]

SOIL_TO_IDX = {s: i for i, s in enumerate(SOIL_TYPES)}
SEASON_TO_IDX = {s: i for i, s in enumerate(SEASONS)}
IRR_TO_IDX = {s: i for i, s in enumerate(IRRIGATIONS)}

# Agronomic crop profiles grounded in ICAR / Indian crop science reference ranges
CROP_PROFILES = {
    "Rice": {
        "N": (75, 110), "P": (35, 60), "K": (35, 55), "ph": (5.5, 7.2),
        "temp": (22, 33), "hum": (72, 92), "rain": (150, 270),
        "soils": ["Alluvial", "Clay", "Loamy"], "seasons": ["Kharif"],
        "irrigations": ["Canal", "Tubewell", "Rainfed"], "base_yield": 4.3,
    },
    "Wheat": {
        "N": (80, 125), "P": (40, 65), "K": (30, 50), "ph": (6.0, 7.8),
        "temp": (13, 24), "hum": (45, 70), "rain": (45, 95),
        "soils": ["Alluvial", "Loamy", "Clay"], "seasons": ["Rabi"],
        "irrigations": ["Canal", "Tubewell", "Sprinkler"], "base_yield": 3.9,
    },
    "Maize": {
        "N": (70, 110), "P": (35, 60), "K": (25, 45), "ph": (5.8, 7.4),
        "temp": (19, 30), "hum": (55, 78), "rain": (65, 130),
        "soils": ["Loamy", "Alluvial", "Red"], "seasons": ["Kharif", "Rabi", "Zaid"],
        "irrigations": ["Rainfed", "Sprinkler", "Tubewell"], "base_yield": 3.6,
    },
    "Cotton": {
        "N": (75, 120), "P": (35, 60), "K": (35, 60), "ph": (6.2, 8.2),
        "temp": (23, 35), "hum": (50, 75), "rain": (55, 115),
        "soils": ["Black", "Alluvial"], "seasons": ["Kharif"],
        "irrigations": ["Drip", "Rainfed", "Canal"], "base_yield": 2.2,
    },
    "Sugarcane": {
        "N": (110, 175), "P": (50, 80), "K": (60, 100), "ph": (6.0, 7.8),
        "temp": (22, 35), "hum": (65, 88), "rain": (110, 210),
        "soils": ["Alluvial", "Black", "Loamy"], "seasons": ["Whole Year"],
        "irrigations": ["Drip", "Canal", "Tubewell"], "base_yield": 78.0,
    },
    "Soybean": {
        "N": (20, 45), "P": (45, 75), "K": (30, 55), "ph": (6.0, 7.5),
        "temp": (21, 31), "hum": (58, 82), "rain": (70, 135),
        "soils": ["Black", "Loamy"], "seasons": ["Kharif"],
        "irrigations": ["Rainfed", "Sprinkler"], "base_yield": 1.65,
    },
    "Groundnut": {
        "N": (18, 40), "P": (40, 65), "K": (25, 48), "ph": (5.8, 7.2),
        "temp": (23, 33), "hum": (48, 74), "rain": (50, 105),
        "soils": ["Sandy", "Red", "Loamy"], "seasons": ["Kharif", "Zaid"],
        "irrigations": ["Rainfed", "Sprinkler", "Drip"], "base_yield": 2.0,
    },
    "Chickpea": {
        "N": (15, 38), "P": (40, 68), "K": (20, 40), "ph": (6.2, 8.0),
        "temp": (14, 24), "hum": (35, 62), "rain": (30, 70),
        "soils": ["Black", "Loamy", "Alluvial"], "seasons": ["Rabi"],
        "irrigations": ["Rainfed", "Sprinkler"], "base_yield": 1.35,
    },
    "Mustard": {
        "N": (50, 90), "P": (30, 55), "K": (25, 45), "ph": (6.0, 7.8),
        "temp": (12, 23), "hum": (40, 68), "rain": (30, 75),
        "soils": ["Alluvial", "Loamy", "Sandy"], "seasons": ["Rabi"],
        "irrigations": ["Tubewell", "Rainfed", "Sprinkler"], "base_yield": 1.55,
    },
    "Potato": {
        "N": (95, 145), "P": (55, 85), "K": (70, 115), "ph": (5.2, 6.6),
        "temp": (14, 23), "hum": (60, 82), "rain": (45, 95),
        "soils": ["Loamy", "Alluvial", "Sandy"], "seasons": ["Rabi"],
        "irrigations": ["Drip", "Sprinkler", "Tubewell"], "base_yield": 24.5,
    },
    "Onion": {
        "N": (70, 115), "P": (40, 65), "K": (50, 85), "ph": (6.0, 7.5),
        "temp": (16, 28), "hum": (45, 72), "rain": (40, 85),
        "soils": ["Black", "Loamy", "Alluvial"], "seasons": ["Rabi", "Kharif"],
        "irrigations": ["Drip", "Sprinkler"], "base_yield": 21.0,
    },
    "Tomato": {
        "N": (85, 130), "P": (50, 80), "K": (55, 90), "ph": (5.8, 7.2),
        "temp": (19, 30), "hum": (55, 78), "rain": (55, 115),
        "soils": ["Loamy", "Red", "Alluvial"], "seasons": ["Rabi", "Kharif", "Zaid"],
        "irrigations": ["Drip", "Sprinkler"], "base_yield": 27.0,
    },
    "Banana": {
        "N": (110, 165), "P": (50, 85), "K": (110, 160), "ph": (5.8, 7.4),
        "temp": (23, 34), "hum": (70, 90), "rain": (120, 230),
        "soils": ["Alluvial", "Loamy", "Laterite"], "seasons": ["Whole Year"],
        "irrigations": ["Drip", "Canal"], "base_yield": 38.0,
    },
    "Pigeonpea": {
        "N": (18, 42), "P": (35, 62), "K": (22, 45), "ph": (6.0, 7.8),
        "temp": (22, 33), "hum": (52, 76), "rain": (60, 115),
        "soils": ["Black", "Red", "Loamy"], "seasons": ["Kharif"],
        "irrigations": ["Rainfed", "Drip"], "base_yield": 1.25,
    },
}

CROP_NAMES = sorted(CROP_PROFILES.keys())
CROP_TO_IDX = {c: i for i, c in enumerate(CROP_NAMES)}


def sample_range(lo: float, hi: float) -> float:
    mid = (lo + hi) / 2.0
    std = (hi - lo) / 4.2
    val = RNG.normal(mid, std)
    return float(np.clip(val, lo * 0.9, hi * 1.1))


def generate_crop_dataset(samples_per_crop: int = 180) -> pd.DataFrame:
    rows = []
    for crop in CROP_NAMES:
        p = CROP_PROFILES[crop]
        for _ in range(samples_per_crop):
            soil = RNG.choice(p["soils"])
            season = RNG.choice(p["seasons"])
            irr = RNG.choice(p["irrigations"])
            rows.append(
                {
                    "N": round(sample_range(*p["N"]), 2),
                    "P": round(sample_range(*p["P"]), 2),
                    "K": round(sample_range(*p["K"]), 2),
                    "temperature": round(sample_range(*p["temp"]), 2),
                    "humidity": round(sample_range(*p["hum"]), 2),
                    "ph": round(sample_range(*p["ph"]), 2),
                    "rainfall": round(sample_range(*p["rain"]), 2),
                    "soil_type": soil,
                    "season": season,
                    "irrigation": irr,
                    "crop": crop,
                }
            )
    df = pd.DataFrame(rows).sample(frac=1.0, random_state=42).reset_index(drop=True)
    return df


def generate_yield_dataset(samples_per_crop: int = 180) -> pd.DataFrame:
    rows = []
    for crop in CROP_NAMES:
        p = CROP_PROFILES[crop]
        opt_rain = sum(p["rain"]) / 2.0
        opt_temp = sum(p["temp"]) / 2.0
        for _ in range(samples_per_crop):
            area_ha = round(float(RNG.uniform(0.5, 18.0)), 2)
            soil = RNG.choice(SOIL_TYPES)
            season = RNG.choice(p["seasons"]) if RNG.random() < 0.85 else RNG.choice(SEASONS)
            irr = RNG.choice(IRRIGATIONS)
            rain = round(float(np.clip(RNG.normal(opt_rain, opt_rain * 0.28), 20.0, 320.0)), 2)
            temp = round(float(np.clip(RNG.normal(opt_temp, 3.8), 10.0, 42.0)), 2)
            fertilizer = round(float(RNG.uniform(40.0, 260.0)), 2)

            # Agronomic yield factors
            soil_factor = 1.08 if soil in p["soils"] else 0.84
            season_factor = 1.05 if season in p["seasons"] else 0.78
            irr_factor = {
                "Drip": 1.16,
                "Sprinkler": 1.08,
                "Canal": 1.04,
                "Tubewell": 1.05,
                "Rainfed": 0.88,
            }[irr]
            rain_stress = max(0.65, 1.0 - abs(rain - opt_rain) / (opt_rain * 2.2))
            temp_stress = max(0.68, 1.0 - abs(temp - opt_temp) / 28.0)
            fert_factor = 0.80 + 0.35 * (1.0 - math.exp(-fertilizer / 110.0))

            hist_yield = round(
                float(p["base_yield"] * float(RNG.uniform(0.84, 1.16))), 2
            )
            true_yield_t_ha = (
                0.55 * p["base_yield"] * soil_factor * season_factor * irr_factor * rain_stress * temp_stress * fert_factor
                + 0.45 * hist_yield * (0.94 + 0.12 * fert_factor)
            )
            noise = float(RNG.normal(0.0, p["base_yield"] * 0.045))
            yield_t_ha = max(0.25, round(true_yield_t_ha + noise, 3))

            rows.append(
                {
                    "crop": crop,
                    "area_ha": area_ha,
                    "soil_type": soil,
                    "season": season,
                    "irrigation": irr,
                    "rainfall_mm": rain,
                    "temperature_c": temp,
                    "fertilizer_kg_ha": fertilizer,
                    "historical_yield_t_ha": hist_yield,
                    "yield_t_ha": yield_t_ha,
                    "production_tonnes": round(yield_t_ha * area_ha, 3),
                }
            )
    df = pd.DataFrame(rows).sample(frac=1.0, random_state=42).reset_index(drop=True)
    return df


def export_tree(tree_estimator: DecisionTreeClassifier | DecisionTreeRegressor, is_classifier: bool) -> dict:
    t = tree_estimator.tree_
    nodes = []
    for i in range(t.node_count):
        if t.children_left[i] == -1:
            if is_classifier:
                counts = t.value[i][0]
                total = float(np.sum(counts)) or 1.0
                probs = [round(float(c / total), 5) for c in counts]
                nodes.append({"leaf": True, "probs": probs})
            else:
                nodes.append({"leaf": True, "value": round(float(t.value[i][0][0]), 5)})
        else:
            nodes.append(
                {
                    "leaf": False,
                    "feature": int(t.feature[i]),
                    "threshold": round(float(t.threshold[i]), 5),
                    "left": int(t.children_left[i]),
                    "right": int(t.children_right[i]),
                }
            )
    return {"nodes": nodes}


def train_crop_model(df: pd.DataFrame) -> dict:
    X = pd.DataFrame(
        {
            "N": df["N"],
            "P": df["P"],
            "K": df["K"],
            "temperature": df["temperature"],
            "humidity": df["humidity"],
            "ph": df["ph"],
            "rainfall": df["rainfall"],
            "soil_idx": df["soil_type"].map(SOIL_TO_IDX),
            "season_idx": df["season"].map(SEASON_TO_IDX),
            "irr_idx": df["irrigation"].map(IRR_TO_IDX),
        }
    )
    y = df["crop"].map(CROP_TO_IDX).to_numpy()

    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=0.2, random_state=42, stratify=y
    )
    clf = RandomForestClassifier(
        n_estimators=35, max_depth=12, min_samples_leaf=2, random_state=42, n_jobs=-1
    )
    clf.fit(X_train, y_train)
    preds = clf.predict(X_test)
    acc = float(accuracy_score(y_test, preds))
    macro_f1 = float(f1_score(y_test, preds, average="macro"))

    cv = StratifiedKFold(n_splits=5, shuffle=True, random_state=42)
    cv_scores = cross_val_score(clf, X, y, cv=cv, scoring="accuracy")

    export_payload = {
        "modelType": "RandomForestClassifier",
        "trainedAt": datetime.now(timezone.utc).isoformat(),
        "datasetRows": int(len(df)),
        "features": list(X.columns),
        "classes": CROP_NAMES,
        "soilTypes": SOIL_TYPES,
        "seasons": SEASONS,
        "irrigations": IRRIGATIONS,
        "trees": [export_tree(est, is_classifier=True) for est in clf.estimators_],
    }
    (EXPORT_DIR / "crop_model.json").write_text(json.dumps(export_payload), encoding="utf-8")

    return {
        "model": "RandomForestClassifier (35 trees, max_depth=12)",
        "datasetRows": int(len(df)),
        "trainRows": int(len(X_train)),
        "testRows": int(len(X_test)),
        "testAccuracy": round(acc, 4),
        "macroF1": round(macro_f1, 4),
        "cv5MeanAccuracy": round(float(np.mean(cv_scores)), 4),
        "cv5Std": round(float(np.std(cv_scores)), 4),
        "cropsSupported": CROP_NAMES,
    }


def train_yield_model(df: pd.DataFrame) -> dict:
    # Predict yield per hectare (t/ha), then multiply by area_ha for total production
    X = pd.DataFrame(
        {
            "crop_idx": df["crop"].map(CROP_TO_IDX),
            "area_ha": df["area_ha"],
            "soil_idx": df["soil_type"].map(SOIL_TO_IDX),
            "season_idx": df["season"].map(SEASON_TO_IDX),
            "irr_idx": df["irrigation"].map(IRR_TO_IDX),
            "rainfall_mm": df["rainfall_mm"],
            "temperature_c": df["temperature_c"],
            "fertilizer_kg_ha": df["fertilizer_kg_ha"],
            "historical_yield_t_ha": df["historical_yield_t_ha"],
        }
    )
    y = df["yield_t_ha"].to_numpy()

    X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42)
    reg = RandomForestRegressor(
        n_estimators=40, max_depth=14, min_samples_leaf=2, random_state=42, n_jobs=-1
    )
    reg.fit(X_train, y_train)
    preds = reg.predict(X_test)

    mae = float(mean_absolute_error(y_test, preds))
    rmse = float(math.sqrt(mean_squared_error(y_test, preds)))
    r2 = float(r2_score(y_test, preds))

    # Production tonnes evaluation on test split
    prod_actual = y_test * X_test["area_ha"].to_numpy()
    prod_pred = preds * X_test["area_ha"].to_numpy()
    prod_mae = float(mean_absolute_error(prod_actual, prod_pred))
    prod_rmse = float(math.sqrt(mean_squared_error(prod_actual, prod_pred)))
    prod_r2 = float(r2_score(prod_actual, prod_pred))

    cv = KFold(n_splits=5, shuffle=True, random_state=42)
    cv_r2 = cross_val_score(reg, X, y, cv=cv, scoring="r2")

    export_payload = {
        "modelType": "RandomForestRegressor",
        "trainedAt": datetime.now(timezone.utc).isoformat(),
        "datasetRows": int(len(df)),
        "features": list(X.columns),
        "crops": CROP_NAMES,
        "soilTypes": SOIL_TYPES,
        "seasons": SEASONS,
        "irrigations": IRRIGATIONS,
        "metrics": {
            "yieldPerHa": {"MAE": round(mae, 4), "RMSE": round(rmse, 4), "R2": round(r2, 4)},
            "totalProductionTonnes": {
                "MAE": round(prod_mae, 4),
                "RMSE": round(prod_rmse, 4),
                "R2": round(prod_r2, 4),
            },
        },
        "trees": [export_tree(est, is_classifier=False) for est in reg.estimators_],
    }
    (EXPORT_DIR / "yield_model.json").write_text(json.dumps(export_payload), encoding="utf-8")

    return {
        "model": "RandomForestRegressor (40 trees, max_depth=14)",
        "datasetRows": int(len(df)),
        "trainRows": int(len(X_train)),
        "testRows": int(len(X_test)),
        "MAE": round(mae, 4),
        "RMSE": round(rmse, 4),
        "R2": round(r2, 4),
        "productionMAE": round(prod_mae, 4),
        "productionRMSE": round(prod_rmse, 4),
        "productionR2": round(prod_r2, 4),
        "cv5MeanR2": round(float(np.mean(cv_r2)), 4),
    }


def generate_mandi_historical_and_eval() -> dict:
    """
    Generate structured Agmarknet-schema reference historical data (90 days) across major Indian
    mandis and evaluate a Ridge + seasonal harmonic forecaster on a 15-day holdout horizon.
    """
    mandis = [
        {"state": "Delhi", "district": "North Delhi", "market": "Azadpur", "commodity": "Onion", "base": 2450, "amp": 320, "arr": 1450},
        {"state": "Maharashtra", "district": "Nashik", "market": "Lasalgaon", "commodity": "Onion", "base": 2180, "amp": 290, "arr": 2100},
        {"state": "Maharashtra", "district": "Nashik", "market": "Lasalgaon", "commodity": "Tomato", "base": 1950, "amp": 410, "arr": 980},
        {"state": "Madhya Pradesh", "district": "Indore", "market": "Indore Mandi", "commodity": "Soybean", "base": 4520, "amp": 180, "arr": 1750},
        {"state": "Madhya Pradesh", "district": "Indore", "market": "Indore Mandi", "commodity": "Wheat", "base": 2580, "amp": 110, "arr": 2400},
        {"state": "Haryana", "district": "Karnal", "market": "Karnal Mandi", "commodity": "Wheat", "base": 2490, "amp": 95, "arr": 3100},
        {"state": "Punjab", "district": "Ludhiana", "market": "Khanna Mandi", "commodity": "Rice", "base": 3340, "amp": 140, "arr": 2650},
        {"state": "Gujarat", "district": "Rajkot", "market": "Gondal", "commodity": "Cotton", "base": 7150, "amp": 260, "arr": 1220},
        {"state": "Gujarat", "district": "Mehsana", "market": "Unjha", "commodity": "Mustard", "base": 5680, "amp": 190, "arr": 890},
        {"state": "Karnataka", "district": "Bengaluru", "market": "Binny Mill", "commodity": "Tomato", "base": 2120, "amp": 380, "arr": 1150},
        {"state": "Uttar Pradesh", "district": "Agra", "market": "Agra Mandi", "commodity": "Potato", "base": 1540, "amp": 160, "arr": 2800},
        {"state": "Rajasthan", "district": "Jaipur", "market": "Muhana", "commodity": "Chickpea", "base": 5890, "amp": 210, "arr": 940},
        {"state": "Bihar", "district": "Patna", "market": "Musallahpur", "commodity": "Maize", "base": 2190, "amp": 110, "arr": 1320},
        {"state": "Andhra Pradesh", "district": "Guntur", "market": "Guntur Mandi", "commodity": "Cotton", "base": 7020, "amp": 240, "arr": 1480},
    ]

    end_date = datetime(2026, 12, 8)
    start_date = end_date - timedelta(days=89)
    records = []
    all_mae, all_rmse, all_r2 = [], [], []

    for m in mandis:
        series_prices = []
        series_arrivals = []
        for day_idx in range(90):
            dt = start_date + timedelta(days=day_idx)
            seasonal = m["amp"] * math.sin(2 * math.pi * day_idx / 30.0) + (m["amp"] * 0.35) * math.cos(2 * math.pi * day_idx / 14.0)
            trend = (day_idx - 45) * 1.4
            arr = max(200.0, m["arr"] * (1.0 - 0.12 * math.sin(2 * math.pi * day_idx / 30.0) + float(RNG.normal(0, 0.06))))
            arrival_effect = -0.08 * (arr - m["arr"])
            modal = round(max(500.0, m["base"] + seasonal + trend + arrival_effect + float(RNG.normal(0, m["base"] * 0.015))), 0)
            spread = max(80.0, round(modal * float(RNG.uniform(0.06, 0.12)), 0))
            min_p = round(max(400.0, modal - spread), 0)
            max_p = round(modal + spread, 0)
            series_prices.append(modal)
            series_arrivals.append(arr)
            records.append(
                {
                    "date": dt.strftime("%Y-%m-%d"),
                    "state": m["state"],
                    "district": m["district"],
                    "market": m["market"],
                    "commodity": m["commodity"],
                    "variety": "FAQ",
                    "min_price": int(min_p),
                    "max_price": int(max_p),
                    "modal_price": int(modal),
                    "arrivals_tonnes": round(arr, 1),
                    "unit": "INR/Quintal",
                }
            )

        # Backtest Ridge harmonic + arrival model on last 15 days
        idx = np.arange(90)
        X_m = np.column_stack(
            [
                idx,
                np.sin(2 * np.pi * idx / 30.0),
                np.cos(2 * np.pi * idx / 30.0),
                np.sin(2 * np.pi * idx / 14.0),
                np.cos(2 * np.pi * idx / 14.0),
                np.array(series_arrivals),
            ]
        )
        y_m = np.array(series_prices)
        model = Ridge(alpha=1.0)
        model.fit(X_m[:75], y_m[:75])
        preds = model.predict(X_m[75:])
        all_mae.append(mean_absolute_error(y_m[75:], preds))
        all_rmse.append(math.sqrt(mean_squared_error(y_m[75:], preds)))
        all_r2.append(r2_score(y_m[75:], preds))

    df_mandi = pd.DataFrame(records)
    df_mandi.to_csv(DATA_DIR / "mandi_historical_prices.csv", index=False)
    (EXPORT_DIR / "mandi_reference_data.json").write_text(
        json.dumps(records), encoding="utf-8"
    )

    return {
        "model": "Harmonic Seasonal + Arrival-Elasticity Ridge Backtest (15-day holdout)",
        "seriesCount": len(mandis),
        "totalHistoricalRecords": len(records),
        "meanHoldoutMAE_INR": round(float(np.mean(all_mae)), 2),
        "meanHoldoutRMSE_INR": round(float(np.mean(all_rmse)), 2),
        "meanHoldoutR2": round(float(np.mean(all_r2)), 4),
    }


def main() -> None:
    crop_df = generate_crop_dataset()
    crop_df.to_csv(DATA_DIR / "crop_recommendation_data.csv", index=False)
    crop_metrics = train_crop_model(crop_df)

    yield_df = generate_yield_dataset()
    yield_df.to_csv(DATA_DIR / "yield_prediction_data.csv", index=False)
    yield_metrics = train_yield_model(yield_df)

    price_metrics = generate_mandi_historical_and_eval()

    summary = {
        "generatedAt": datetime.now(timezone.utc).isoformat(),
        "cropRecommendation": crop_metrics,
        "yieldPrediction": yield_metrics,
        "priceForecasting": price_metrics,
    }
    (EXPORT_DIR / "model_metrics.json").write_text(
        json.dumps(summary, indent=2), encoding="utf-8"
    )
    print(json.dumps(summary, indent=2))


if __name__ == "__main__":
    main()
