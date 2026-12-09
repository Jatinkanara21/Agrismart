import React, { useCallback, useEffect, useState } from 'react';
import { Bell, Check, Plus, Trash2 } from 'lucide-react';
import { apiRequest } from '../lib/api';
import { Card, EmptyState, ErrorBanner, LoadingState } from '../components/ui';

interface NotificationItem {
  id: string;
  category: 'weather' | 'irrigation' | 'fertilizer' | 'harvest' | 'market';
  severity: 'info' | 'warning' | 'urgent';
  title: string;
  message: string;
  dueDate?: string;
  read: boolean;
  createdAt: string;
}

export const NotificationsPage: React.FC = () => {
  const [items, setItems] = useState<NotificationItem[]>([]);
  const [filter, setFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [form, setForm] = useState({
    category: 'irrigation' as NotificationItem['category'],
    severity: 'info' as NotificationItem['severity'],
    title: '',
    message: '',
    dueDate: '',
  });

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiRequest<{ notifications: NotificationItem[] }>('/notifications');
      setItems(res.notifications);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load notifications.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiRequest('/notifications', {
        method: 'POST',
        body: JSON.stringify(form),
      });
      setForm({ category: 'irrigation', severity: 'info', title: '', message: '', dueDate: '' });
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create reminder.');
    }
  };

  const markRead = async (id: string) => {
    await apiRequest(`/notifications/${id}/read`, { method: 'PATCH' });
    await load();
  };

  const remove = async (id: string) => {
    await apiRequest(`/notifications/${id}`, { method: 'DELETE' });
    await load();
  };

  const visible = filter === 'all' ? items : items.filter((i) => i.category === filter);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900">Notifications & Farm Reminders</h1>
        <p className="text-sm text-slate-500">
          Weather alerts, irrigation schedules, fertilizer reminders, harvest windows, and market updates.
        </p>
      </div>

      {error && <ErrorBanner message={error} />}

      <Card>
        <h2 className="flex items-center gap-2 text-sm font-bold text-slate-900">
          <Plus className="h-4 w-4 text-emerald-600" /> Schedule New Reminder
        </h2>
        <form onSubmit={handleCreate} className="mt-3 grid gap-3 sm:grid-cols-5">
          <select
            value={form.category}
            onChange={(e) =>
              setForm({ ...form, category: e.target.value as NotificationItem['category'] })
            }
            className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
          >
            {['irrigation', 'fertilizer', 'harvest', 'weather', 'market'].map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
          <input
            required
            placeholder="Reminder title"
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
            className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
          />
          <input
            required
            placeholder="Details / action"
            value={form.message}
            onChange={(e) => setForm({ ...form, message: e.target.value })}
            className="rounded-xl border border-slate-200 px-3 py-2 text-sm sm:col-span-2"
          />
          <button
            type="submit"
            className="rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700"
          >
            Add Reminder
          </button>
        </form>
      </Card>

      <div className="flex flex-wrap gap-2">
        {['all', 'weather', 'irrigation', 'fertilizer', 'harvest', 'market'].map((c) => (
          <button
            key={c}
            type="button"
            onClick={() => setFilter(c)}
            className={`rounded-xl px-3 py-1.5 text-xs font-semibold capitalize ${
              filter === c
                ? 'bg-emerald-600 text-white'
                : 'border border-slate-200 bg-white text-slate-700'
            }`}
          >
            {c}
          </button>
        ))}
      </div>

      {loading ? (
        <LoadingState />
      ) : visible.length === 0 ? (
        <EmptyState
          title="No notifications in this category"
          description="Schedule an irrigation, fertilizer, or harvest reminder above."
        />
      ) : (
        <div className="space-y-3">
          {visible.map((n) => (
            <Card
              key={n.id}
              className={`flex flex-wrap items-start justify-between gap-3 ${
                n.read ? 'opacity-70' : 'border-emerald-200'
              }`}
            >
              <div className="flex items-start gap-3">
                <Bell className="mt-0.5 h-5 w-5 text-emerald-600" />
                <div>
                  <div className="flex items-center gap-2">
                    <p className="font-bold text-slate-900">{n.title}</p>
                    <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold uppercase text-emerald-800">
                      {n.category}
                    </span>
                  </div>
                  <p className="mt-1 text-sm text-slate-600">{n.message}</p>
                  {n.dueDate && (
                    <p className="mt-1 text-xs text-slate-400">Due: {n.dueDate}</p>
                  )}
                </div>
              </div>
              <div className="flex items-center gap-2">
                {!n.read && (
                  <button
                    type="button"
                    onClick={() => markRead(n.id)}
                    className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-800"
                  >
                    <Check className="h-3.5 w-3.5" /> Mark Read
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => remove(n.id)}
                  className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
};
