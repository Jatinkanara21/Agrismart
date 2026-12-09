import React from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Bot,
  CloudSun,
  IndianRupee,
  Landmark,
  Leaf,
  Microscope,
  ShieldCheck,
  Sprout,
  TrendingUp,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const FEATURES = [
  {
    icon: Sprout,
    title: 'ML Crop Recommendation',
    desc: 'Trained Random Forest classifier evaluates NPK, pH, soil type, rainfall, season & irrigation.',
  },
  {
    icon: Microscope,
    title: 'Plant Disease Vision',
    desc: 'Upload leaf photos for real Ollama Cloud vision diagnosis, symptoms & treatment steps.',
  },
  {
    icon: TrendingUp,
    title: 'Yield Prediction (MAE / RMSE / R²)',
    desc: 'Trained regression ensemble forecasts output tonnes with transparent error metrics.',
  },
  {
    icon: CloudSun,
    title: 'Live Open-Meteo Weather',
    desc: 'Current weather, 24h hourly & 7-day forecasts with automated agronomic field alerts.',
  },
  {
    icon: IndianRupee,
    title: 'Mandi Intelligence & Price AI',
    desc: 'Agmarknet / data.gov.in market quotes + 7/15/30-day seasonal price forecasts.',
  },
  {
    icon: Bot,
    title: 'AgriBot Assistant & Govt Schemes',
    desc: 'Farmer-friendly llama3.2 guidance plus verified PM-KISAN, PMFBY, e-NAM & KCC info.',
  },
];

export const LandingPage: React.FC = () => {
  const { user } = useAuth();

  return (
    <div className="min-h-screen bg-gradient-to-b from-emerald-50 via-white to-slate-50">
      <header className="mx-auto flex max-w-7xl items-center justify-between px-6 py-5">
        <div className="flex items-center gap-2.5">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-600 text-white shadow-sm">
            <Leaf className="h-5 w-5" />
          </div>
          <span className="text-xl font-extrabold text-emerald-950">AgriSmart</span>
        </div>
        <div className="flex items-center gap-3">
          {user ? (
            <Link
              to="/dashboard"
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-emerald-700"
            >
              Go to Dashboard <ArrowRight className="h-4 w-4" />
            </Link>
          ) : (
            <Link
              to="/auth"
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-emerald-700"
            >
              Sign In / Register <ArrowRight className="h-4 w-4" />
            </Link>
          )}
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-6 pb-20 pt-10">
        <div className="mx-auto max-w-3xl text-center">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-100/70 px-3 py-1 text-xs font-semibold text-emerald-800">
            <ShieldCheck className="h-3.5 w-3.5" /> Precision Farming • Open-Meteo • Agmarknet • Ollama AI
          </span>
          <h1 className="mt-5 text-4xl font-extrabold tracking-tight text-slate-900 sm:text-5xl">
            Data-Driven Decisions for Every Acre You Farm
          </h1>
          <p className="mt-4 text-base text-slate-600 sm:text-lg">
            AgriSmart unites trained machine learning models, live agricultural weather, Indian mandi
            market intelligence, farm record-keeping, and verified government schemes into one modern
            platform.
          </p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
            <Link
              to={user ? '/dashboard' : '/auth'}
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-6 py-3 text-sm font-semibold text-white shadow-md hover:bg-emerald-700"
            >
              Launch Farmer Workspace <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              to="/schemes"
              className="inline-flex items-center gap-2 rounded-xl border border-emerald-200 bg-white px-6 py-3 text-sm font-semibold text-emerald-800 hover:bg-emerald-50"
            >
              <Landmark className="h-4 w-4" /> Explore Govt Schemes
            </Link>
          </div>
        </div>

        <div className="mt-16 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map(({ icon: Icon, title, desc }) => (
            <div
              key={title}
              className="rounded-2xl border border-emerald-100 bg-white p-6 shadow-xs transition hover:border-emerald-300 hover:shadow-md"
            >
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
                <Icon className="h-5 w-5" />
              </div>
              <h2 className="mt-4 text-lg font-bold text-slate-900">{title}</h2>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">{desc}</p>
            </div>
          ))}
        </div>
      </main>
    </div>
  );
};
