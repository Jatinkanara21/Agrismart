import React, { useCallback, useEffect, useState } from 'react';
import { Plus, Trash2, Tractor } from 'lucide-react';
import { apiRequest } from '../lib/api';
import { Card, EmptyState, ErrorBanner, LoadingState } from '../components/ui';

interface CropItem {
  id: string;
  name: string;
  season: string;
  areaHa: number;
  plantingDate: string;
  expectedHarvestDate: string;
  irrigationType: string;
  fertilizerPlan?: string;
  status: 'active' | 'harvested' | 'planned';
}

interface ExpenseItem {
  id: string;
  category: 'Seeds' | 'Fertilizer' | 'Irrigation' | 'Labor' | 'Equipment' | 'Pesticide' | 'Other';
  amountInr: number;
  date: string;
  notes?: string;
}

interface Farm {
  id: string;
  name: string;
  location: string;
  state: string;
  district: string;
  areaHa: number;
  soilType: string;
  soilPh?: number;
  irrigationSource: string;
  crops: CropItem[];
  expenses: ExpenseItem[];
}

export const FarmManagementPage: React.FC = () => {
  const [farms, setFarms] = useState<Farm[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showNewFarm, setShowNewFarm] = useState(false);

  const [newFarm, setNewFarm] = useState({
    name: '',
    location: '',
    state: 'Gujarat',
    district: '',
    areaHa: 2.5,
    soilType: 'Alluvial',
    soilPh: 7.0,
    irrigationSource: 'Drip',
  });

  const [cropDraft, setCropDraft] = useState<Record<string, { name: string; season: string; areaHa: number; plantingDate: string; expectedHarvestDate: string; fertilizerPlan: string }>>({});
  const [expenseDraft, setExpenseDraft] = useState<Record<string, { category: ExpenseItem['category']; amountInr: number; date: string; notes: string }>>({});

  const loadFarms = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiRequest<{ farms: Farm[] }>('/farms');
      setFarms(res.farms);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load farms.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadFarms();
  }, [loadFarms]);

  const handleCreateFarm = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      await apiRequest('/farms', {
        method: 'POST',
        body: JSON.stringify({ ...newFarm, crops: [], expenses: [] }),
      });
      setShowNewFarm(false);
      setNewFarm({
        name: '',
        location: '',
        state: 'Gujarat',
        district: '',
        areaHa: 2.5,
        soilType: 'Alluvial',
        soilPh: 7.0,
        irrigationSource: 'Drip',
      });
      await loadFarms();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create farm.');
    }
  };

  const handleDeleteFarm = async (id: string) => {
    try {
      await apiRequest(`/farms/${id}`, { method: 'DELETE' });
      await loadFarms();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete farm.');
    }
  };

  const handleAddCrop = async (farm: Farm) => {
    const draft = cropDraft[farm.id];
    if (!draft?.name) return;
    try {
      await apiRequest(`/farms/${farm.id}`, {
        method: 'PUT',
        body: JSON.stringify({
          ...farm,
          crops: [
            ...farm.crops,
            {
              name: draft.name,
              season: draft.season || 'Rabi',
              areaHa: Number(draft.areaHa) || 1,
              plantingDate: draft.plantingDate || '2026-11-15',
              expectedHarvestDate: draft.expectedHarvestDate || '2027-03-20',
              irrigationType: farm.irrigationSource,
              fertilizerPlan: draft.fertilizerPlan || 'Standard basal + top-dress',
              status: 'active',
            },
          ],
        }),
      });
      setCropDraft((prev) => ({
        ...prev,
        [farm.id]: { name: '', season: 'Rabi', areaHa: 1, plantingDate: '2026-11-15', expectedHarvestDate: '2027-03-20', fertilizerPlan: '' },
      }));
      await loadFarms();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to add crop.');
    }
  };

  const handleAddExpense = async (farm: Farm) => {
    const draft = expenseDraft[farm.id];
    if (!draft || !draft.amountInr) return;
    try {
      await apiRequest(`/farms/${farm.id}`, {
        method: 'PUT',
        body: JSON.stringify({
          ...farm,
          expenses: [
            ...farm.expenses,
            {
              category: draft.category || 'Fertilizer',
              amountInr: Number(draft.amountInr),
              date: draft.date || new Date().toISOString().slice(0, 10),
              notes: draft.notes || '',
            },
          ],
        }),
      });
      setExpenseDraft((prev) => ({
        ...prev,
        [farm.id]: { category: 'Fertilizer', amountInr: 0, date: new Date().toISOString().slice(0, 10), notes: '' },
      }));
      await loadFarms();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to add expense.');
    }
  };

  if (loading) return <LoadingState message="Loading your farms..." />;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">Farm & Crop Management</h1>
          <p className="text-sm text-slate-500">
            Manage land parcels, soil profiles, crop schedules, irrigation, fertilizers, and expenses.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowNewFarm((v) => !v)}
          className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700"
        >
          <Plus className="h-4 w-4" /> Add Farm
        </button>
      </div>

      {error && <ErrorBanner message={error} />}

      {showNewFarm && (
        <Card className="border-emerald-200 bg-emerald-50/40">
          <h2 className="text-base font-bold text-slate-900">Register New Farm Plot</h2>
          <form onSubmit={handleCreateFarm} className="mt-4 grid gap-3 sm:grid-cols-4">
            <input
              required
              placeholder="Farm Name"
              value={newFarm.name}
              onChange={(e) => setNewFarm({ ...newFarm, name: e.target.value })}
              className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
            />
            <input
              required
              placeholder="Village / Location"
              value={newFarm.location}
              onChange={(e) => setNewFarm({ ...newFarm, location: e.target.value })}
              className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
            />
            <input
              required
              placeholder="District"
              value={newFarm.district}
              onChange={(e) => setNewFarm({ ...newFarm, district: e.target.value })}
              className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
            />
            <input
              required
              placeholder="State"
              value={newFarm.state}
              onChange={(e) => setNewFarm({ ...newFarm, state: e.target.value })}
              className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
            />
            <input
              type="number"
              step="0.1"
              min={0.1}
              placeholder="Area (ha)"
              value={newFarm.areaHa}
              onChange={(e) => setNewFarm({ ...newFarm, areaHa: Number(e.target.value) })}
              className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
            />
            <select
              value={newFarm.soilType}
              onChange={(e) => setNewFarm({ ...newFarm, soilType: e.target.value })}
              className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
            >
              {['Alluvial', 'Black', 'Red', 'Laterite', 'Loamy', 'Sandy', 'Clay'].map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
            <select
              value={newFarm.irrigationSource}
              onChange={(e) => setNewFarm({ ...newFarm, irrigationSource: e.target.value })}
              className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
            >
              {['Drip', 'Canal', 'Sprinkler', 'Tubewell', 'Rainfed'].map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
            <button
              type="submit"
              className="rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700"
            >
              Save Farm
            </button>
          </form>
        </Card>
      )}

      {farms.length === 0 ? (
        <EmptyState
          title="No farms registered yet"
          description="Click 'Add Farm' to record your land parcel, soil type, crops, and expenses."
        />
      ) : (
        <div className="space-y-6">
          {farms.map((farm) => {
            const totalExp = farm.expenses.reduce((s, e) => s + e.amountInr, 0);
            const cd = cropDraft[farm.id] || {
              name: '',
              season: 'Rabi',
              areaHa: 1,
              plantingDate: '2026-11-15',
              expectedHarvestDate: '2027-03-20',
              fertilizerPlan: '',
            };
            const ed = expenseDraft[farm.id] || {
              category: 'Fertilizer' as const,
              amountInr: 0,
              date: new Date().toISOString().slice(0, 10),
              notes: '',
            };

            return (
              <Card key={farm.id} className="space-y-5">
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-4">
                  <div className="flex items-center gap-3">
                    <div className="rounded-xl bg-emerald-50 p-2.5 text-emerald-700">
                      <Tractor className="h-5 w-5" />
                    </div>
                    <div>
                      <h2 className="text-lg font-bold text-slate-900">{farm.name}</h2>
                      <p className="text-xs text-slate-500">
                        {farm.location}, {farm.district}, {farm.state} • {farm.areaHa} ha •{' '}
                        {farm.soilType} Soil (pH {farm.soilPh ?? '7.0'}) • {farm.irrigationSource}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="rounded-full bg-amber-50 px-3 py-1 text-xs font-bold text-amber-800">
                      Expenses: ₹{totalExp.toLocaleString('en-IN')}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleDeleteFarm(farm.id)}
                      className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                      title="Delete Farm"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                {/* Crops Section */}
                <div>
                  <h3 className="text-sm font-bold text-slate-800">Crops & Cultivation Schedule</h3>
                  <div className="mt-2 grid gap-2 sm:grid-cols-2">
                    {farm.crops.map((c) => (
                      <div key={c.id} className="rounded-xl border border-slate-100 bg-slate-50 p-3 text-xs">
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-slate-900">
                            {c.name} ({c.areaHa} ha)
                          </span>
                          <span className="rounded-full bg-emerald-100 px-2 py-0.5 font-semibold text-emerald-800">
                            {c.season}
                          </span>
                        </div>
                        <p className="mt-1 text-slate-600">
                          Planted: {c.plantingDate} • Harvest: {c.expectedHarvestDate}
                        </p>
                        {c.fertilizerPlan && (
                          <p className="mt-0.5 text-slate-500">Fertilizer: {c.fertilizerPlan}</p>
                        )}
                      </div>
                    ))}
                  </div>
                  <div className="mt-3 grid gap-2 sm:grid-cols-6">
                    <input
                      placeholder="Crop name"
                      value={cd.name}
                      onChange={(e) =>
                        setCropDraft({ ...cropDraft, [farm.id]: { ...cd, name: e.target.value } })
                      }
                      className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs"
                    />
                    <select
                      value={cd.season}
                      onChange={(e) =>
                        setCropDraft({ ...cropDraft, [farm.id]: { ...cd, season: e.target.value } })
                      }
                      className="rounded-lg border border-slate-200 px-2 py-1.5 text-xs"
                    >
                      {['Rabi', 'Kharif', 'Zaid', 'Whole Year'].map((s) => (
                        <option key={s}>{s}</option>
                      ))}
                    </select>
                    <input
                      type="number"
                      step="0.1"
                      placeholder="Area ha"
                      value={cd.areaHa}
                      onChange={(e) =>
                        setCropDraft({ ...cropDraft, [farm.id]: { ...cd, areaHa: Number(e.target.value) } })
                      }
                      className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs"
                    />
                    <input
                      type="date"
                      value={cd.plantingDate}
                      onChange={(e) =>
                        setCropDraft({ ...cropDraft, [farm.id]: { ...cd, plantingDate: e.target.value } })
                      }
                      className="rounded-lg border border-slate-200 px-2 py-1.5 text-xs"
                    />
                    <input
                      placeholder="Fertilizer plan"
                      value={cd.fertilizerPlan}
                      onChange={(e) =>
                        setCropDraft({ ...cropDraft, [farm.id]: { ...cd, fertilizerPlan: e.target.value } })
                      }
                      className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs"
                    />
                    <button
                      type="button"
                      onClick={() => handleAddCrop(farm)}
                      className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
                    >
                      + Add Crop
                    </button>
                  </div>
                </div>

                {/* Expenses Section */}
                <div>
                  <h3 className="text-sm font-bold text-slate-800">Farm Expenses</h3>
                  <div className="mt-2 space-y-1.5">
                    {farm.expenses.map((exp) => (
                      <div
                        key={exp.id}
                        className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2 text-xs"
                      >
                        <div>
                          <span className="font-semibold text-slate-800">{exp.category}</span>
                          <span className="ml-2 text-slate-500">
                            {exp.date} {exp.notes ? `• ${exp.notes}` : ''}
                          </span>
                        </div>
                        <span className="font-bold text-slate-900">
                          ₹{exp.amountInr.toLocaleString('en-IN')}
                        </span>
                      </div>
                    ))}
                  </div>
                  <div className="mt-3 grid gap-2 sm:grid-cols-5">
                    <select
                      value={ed.category}
                      onChange={(e) =>
                        setExpenseDraft({
                          ...expenseDraft,
                          [farm.id]: { ...ed, category: e.target.value as ExpenseItem['category'] },
                        })
                      }
                      className="rounded-lg border border-slate-200 px-2 py-1.5 text-xs"
                    >
                      {['Seeds', 'Fertilizer', 'Irrigation', 'Labor', 'Equipment', 'Pesticide', 'Other'].map((c) => (
                        <option key={c}>{c}</option>
                      ))}
                    </select>
                    <input
                      type="number"
                      placeholder="Amount (INR)"
                      value={ed.amountInr || ''}
                      onChange={(e) =>
                        setExpenseDraft({
                          ...expenseDraft,
                          [farm.id]: { ...ed, amountInr: Number(e.target.value) },
                        })
                      }
                      className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs"
                    />
                    <input
                      type="date"
                      value={ed.date}
                      onChange={(e) =>
                        setExpenseDraft({ ...expenseDraft, [farm.id]: { ...ed, date: e.target.value } })
                      }
                      className="rounded-lg border border-slate-200 px-2 py-1.5 text-xs"
                    />
                    <input
                      placeholder="Notes"
                      value={ed.notes}
                      onChange={(e) =>
                        setExpenseDraft({ ...expenseDraft, [farm.id]: { ...ed, notes: e.target.value } })
                      }
                      className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs"
                    />
                    <button
                      type="button"
                      onClick={() => handleAddExpense(farm)}
                      className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-800 hover:bg-emerald-100"
                    >
                      + Log Expense
                    </button>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
};
