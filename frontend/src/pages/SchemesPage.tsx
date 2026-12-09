import React, { useEffect, useState } from 'react';
import { ExternalLink, Landmark, Search } from 'lucide-react';
import { apiRequest } from '../lib/api';
import { Card, ErrorBanner, LoadingState, ProvenanceBadge } from '../components/ui';

interface Scheme {
  id: string;
  name: string;
  shortName: string;
  ministry: string;
  category: string;
  benefitSummary: string;
  eligibility: string[];
  documentsRequired: string[];
  officialUrl: string;
  sourceLabel: string;
  lastVerified: string;
}

export const SchemesPage: React.FC = () => {
  const [schemes, setSchemes] = useState<Scheme[]>([]);
  const [categories, setCategories] = useState<string[]>([]);
  const [category, setCategory] = useState('All');
  const [q, setQ] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    const qs = new URLSearchParams();
    if (category !== 'All') qs.set('category', category);
    if (q.trim()) qs.set('q', q.trim());

    apiRequest<{ schemes: Scheme[]; categories: string[] }>(`/schemes?${qs.toString()}`)
      .then((res) => {
        if (!active) return;
        setSchemes(res.schemes);
        if (categories.length === 0) setCategories(['All', ...res.categories]);
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : 'Failed to load schemes.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [category, q, categories.length]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">
            Verified Indian Government Schemes
          </h1>
          <p className="text-sm text-slate-500">
            Official central agricultural welfare, insurance, credit, solar & market programs.
          </p>
        </div>
        <ProvenanceBadge type="live" label="Official .gov.in Sources" />
      </div>

      <Card>
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative flex-1 min-w-[220px]">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search PM-KISAN, crop insurance, solar pump, credit..."
              className="w-full rounded-xl border border-slate-200 py-2 pl-9 pr-3 text-sm"
            />
          </div>
          <div className="flex flex-wrap gap-1.5">
            {categories.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setCategory(c)}
                className={`rounded-xl px-3 py-1.5 text-xs font-semibold ${
                  category === c
                    ? 'bg-emerald-600 text-white'
                    : 'bg-slate-100 text-slate-700 hover:bg-emerald-50'
                }`}
              >
                {c}
              </button>
            ))}
          </div>
        </div>
      </Card>

      {error && <ErrorBanner message={error} />}
      {loading ? (
        <LoadingState message="Loading verified government schemes..." />
      ) : (
        <div className="grid gap-5 md:grid-cols-2">
          {schemes.map((s) => (
            <Card key={s.id} className="flex flex-col justify-between space-y-4">
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Landmark className="h-5 w-5 shrink-0 text-emerald-600" />
                    <h2 className="text-base font-bold text-slate-900">{s.name}</h2>
                  </div>
                  <span className="shrink-0 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-800">
                    {s.category}
                  </span>
                </div>
                <p className="mt-1 text-xs text-slate-500">{s.ministry}</p>
                <p className="mt-3 text-sm text-slate-700">{s.benefitSummary}</p>

                <div className="mt-3">
                  <p className="text-xs font-bold uppercase text-slate-500">Eligibility</p>
                  <ul className="mt-1 list-disc space-y-1 pl-4 text-xs text-slate-600">
                    {s.eligibility.map((e, i) => (
                      <li key={i}>{e}</li>
                    ))}
                  </ul>
                </div>

                <div className="mt-3">
                  <p className="text-xs font-bold uppercase text-slate-500">Required Documents</p>
                  <div className="mt-1 flex flex-wrap gap-1.5">
                    {s.documentsRequired.map((d) => (
                      <span
                        key={d}
                        className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] text-slate-700"
                      >
                        {d}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between border-t border-slate-100 pt-3 text-xs">
                <span className="text-slate-400">Verified: {s.lastVerified}</span>
                <a
                  href={s.officialUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 font-semibold text-emerald-700 hover:underline"
                >
                  Visit {s.sourceLabel} <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
};
