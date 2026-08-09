import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, Trash2, Bell, BellOff } from 'lucide-react';
import Header from '../components/Layout/Header';
import { useUIStore } from '../store/uiStore';
import { budgetsApi, categoriesApi } from '../api';
import clsx from 'clsx';
import toast from 'react-hot-toast';

const formatCurrency = (val: number) =>
  new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(val);

export default function BudgetsPage() {
  const { selectedMonth, selectedYear } = useUIStore();
  const queryClient = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [formData, setFormData] = useState({ categoryId: '', limitAmount: '' });

  const { data: budgetStatus } = useQuery({
    queryKey: ['budget-status', selectedMonth, selectedYear],
    queryFn: () => budgetsApi.status(selectedMonth, selectedYear),
  });

  const { data: budgets } = useQuery({
    queryKey: ['budgets'],
    queryFn: budgetsApi.list,
  });

  const { data: categories } = useQuery({
    queryKey: ['categories'],
    queryFn: categoriesApi.list,
  });

  const createMut = useMutation({
    mutationFn: (data: any) => budgetsApi.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['budgets'] });
      queryClient.invalidateQueries({ queryKey: ['budget-status'] });
      toast.success('Budget created');
      setShowForm(false);
      setFormData({ categoryId: '', limitAmount: '' });
    },
    onError: (err: any) => toast.error(err.response?.data?.error || 'Failed'),
  });

  const deleteMut = useMutation({
    mutationFn: (id: string) => budgetsApi.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['budgets'] });
      queryClient.invalidateQueries({ queryKey: ['budget-status'] });
      toast.success('Budget deleted');
    },
  });

  return (
    <div>
      <Header title="Budgets" />

      {/* Budget Status Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 mb-8">
        {budgetStatus && budgetStatus.length > 0 ? budgetStatus.map((b: any) => {
          const pct = parseFloat(b.pct || '0');
          const spent = parseFloat(b.spent || '0');
          const limit = parseFloat(b.budget_limit || '0');
          const remaining = limit - spent;
          const color = pct < 60 ? 'emerald' : pct < 90 ? 'amber' : 'rose';

          return (
            <div key={b.category_name} className="glass-card-hover p-6 animate-slide-up">
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-semibold text-white">{b.category_name}</h3>
                <span className={clsx('badge', `bg-${color}/10 text-${color}`)}>{pct}%</span>
              </div>

              <div className="h-3 bg-white/5 rounded-full overflow-hidden mb-3">
                <div
                  className={clsx('h-full rounded-full transition-all duration-1000', `bg-${color}`)}
                  style={{ width: `${Math.min(pct, 100)}%` }}
                />
              </div>

              <div className="flex justify-between text-sm">
                <span className="text-gray-400">Spent: <span className="text-white font-medium">{formatCurrency(spent)}</span></span>
                <span className="text-gray-400">Limit: <span className="text-white font-medium">{formatCurrency(limit)}</span></span>
              </div>

              <div className={clsx('mt-2 text-xs', remaining >= 0 ? 'text-emerald' : 'text-rose')}>
                {remaining >= 0 ? `${formatCurrency(remaining)} remaining` : `${formatCurrency(Math.abs(remaining))} over budget!`}
              </div>
            </div>
          );
        }) : (
          <div className="col-span-full glass-card p-12 text-center text-gray-500">
            <p className="mb-2">No budgets set for this month</p>
            <p className="text-sm">Create budgets below to start tracking</p>
          </div>
        )}
      </div>

      {/* Add Budget */}
      <div className="glass-card p-6 animate-slide-up">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold">Manage Budgets</h2>
          <button onClick={() => setShowForm(!showForm)} className="btn-primary flex items-center gap-2 py-2 text-sm">
            <Plus size={16} /> Add Budget
          </button>
        </div>

        {showForm && (
          <div className="flex flex-wrap gap-3 mb-6 p-4 bg-white/[0.02] rounded-xl border border-white/5 animate-fade-in">
            <select value={formData.categoryId} onChange={(e) => setFormData({ ...formData, categoryId: e.target.value })}
              className="input-field py-2 flex-1 min-w-[200px]">
              <option value="">Select Category</option>
              {categories?.map((c: any) => <option key={c.category_id} value={c.category_id}>{c.icon} {c.name}</option>)}
            </select>
            <input type="number" value={formData.limitAmount} onChange={(e) => setFormData({ ...formData, limitAmount: e.target.value })}
              className="input-field py-2 w-40" placeholder="Limit (₹)" />
            <button onClick={() => createMut.mutate({
              categoryId: formData.categoryId,
              limitAmount: parseFloat(formData.limitAmount),
              month: selectedMonth,
              year: selectedYear,
            })} disabled={!formData.categoryId || !formData.limitAmount}
              className="btn-primary py-2 disabled:opacity-40">Save</button>
          </div>
        )}

        {/* Existing budgets list */}
        <div className="space-y-2">
          {budgets?.map((b: any) => (
            <div key={b.budget_id} className="flex items-center justify-between py-3 px-4 border-b border-white/5 last:border-0">
              <div>
                <span className="text-sm font-medium text-white">{b.category?.name || 'Unknown'}</span>
                <span className="text-xs text-gray-500 ml-2">{b.month}/{b.year}</span>
              </div>
              <div className="flex items-center gap-3">
                <span className="text-sm text-gray-300">{formatCurrency(parseFloat(b.limit_amount))}</span>
                <button onClick={() => deleteMut.mutate(b.budget_id)}
                  className="p-1.5 hover:bg-rose/10 rounded-lg text-gray-500 hover:text-rose transition-colors">
                  <Trash2 size={14} />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
