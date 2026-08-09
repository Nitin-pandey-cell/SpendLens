import { useQuery } from '@tanstack/react-query';
import { TrendingUp, TrendingDown, Wallet, ArrowLeftRight } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import Header from '../components/Layout/Header';
import { useUIStore } from '../store/uiStore';
import { analyticsApi, budgetsApi, transactionsApi } from '../api';
import clsx from 'clsx';

const formatCurrency = (val: number) =>
  new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(val);

export default function DashboardPage() {
  const { selectedMonth, selectedYear } = useUIStore();

  const { data: summary } = useQuery({
    queryKey: ['monthly-summary', selectedMonth, selectedYear],
    queryFn: () => analyticsApi.monthlySummary(selectedMonth, selectedYear),
  });

  const { data: categories } = useQuery({
    queryKey: ['category-breakdown', selectedMonth, selectedYear],
    queryFn: () => analyticsApi.categoryBreakdown(selectedMonth, selectedYear),
  });

  const { data: budgetStatus } = useQuery({
    queryKey: ['budget-status', selectedMonth, selectedYear],
    queryFn: () => budgetsApi.status(selectedMonth, selectedYear),
  });

  const { data: recentTxns } = useQuery({
    queryKey: ['recent-txns', selectedMonth, selectedYear],
    queryFn: () => transactionsApi.list({
      startDate: `${selectedYear}-${String(selectedMonth).padStart(2, '0')}-01`,
      endDate: `${selectedYear}-${String(selectedMonth).padStart(2, '0')}-28`,
      limit: 5,
    }),
  });

  const income = parseFloat(summary?.total_income || '0');
  const expense = parseFloat(summary?.total_expense || '0');
  const savings = parseFloat(summary?.net_savings || '0');
  const txnCount = parseInt(summary?.txn_count || '0');

  const metrics = [
    { label: 'Income', value: income, icon: TrendingUp, color: 'text-emerald', bg: 'bg-emerald/10', border: 'border-emerald/20' },
    { label: 'Expense', value: expense, icon: TrendingDown, color: 'text-rose', bg: 'bg-rose/10', border: 'border-rose/20' },
    { label: 'Savings', value: savings, icon: Wallet, color: savings >= 0 ? 'text-emerald' : 'text-rose', bg: savings >= 0 ? 'bg-emerald/10' : 'bg-rose/10', border: savings >= 0 ? 'border-emerald/20' : 'border-rose/20' },
    { label: 'Transactions', value: txnCount, icon: ArrowLeftRight, color: 'text-accent-light', bg: 'bg-accent/10', border: 'border-accent/20', isCurrency: false },
  ];

  return (
    <div>
      <Header title="Dashboard" />

      {/* Metric Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5 mb-8">
        {metrics.map((m, i) => (
          <div key={m.label} className={clsx('metric-card border', m.border)} style={{ animationDelay: `${i * 100}ms` }}>
            <div className="flex items-center justify-between mb-3">
              <span className="text-sm text-gray-400">{m.label}</span>
              <div className={clsx('p-2 rounded-xl', m.bg)}>
                <m.icon size={20} className={m.color} />
              </div>
            </div>
            <p className={clsx('text-2xl font-bold', m.color)}>
              {m.isCurrency === false ? m.value : formatCurrency(m.value)}
            </p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Category Breakdown */}
        <div className="lg:col-span-2 glass-card p-6 animate-slide-up" style={{ animationDelay: '200ms' }}>
          <h2 className="text-lg font-semibold mb-4">Spending by Category</h2>
          {categories && categories.length > 0 ? (
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={categories} layout="vertical" margin={{ left: 80 }}>
                <XAxis type="number" tickFormatter={(v) => `₹${(v / 1000).toFixed(0)}k`} stroke="#64748b" fontSize={12} />
                <YAxis type="category" dataKey="category_name" stroke="#64748b" fontSize={12} width={80} />
                <Tooltip
                  contentStyle={{ background: '#1e2642', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '12px', color: '#e2e8f0' }}
                  formatter={(value: any) => [formatCurrency(parseFloat(value)), 'Spent']}
                />
                <Bar dataKey="amount" radius={[0, 6, 6, 0]} maxBarSize={24}>
                  {(categories || []).map((entry: any, index: number) => (
                    <Cell key={index} fill={entry.color_hex || '#7c3aed'} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="flex items-center justify-center h-64 text-gray-500">No data for this month</div>
          )}
        </div>

        {/* Budget Progress */}
        <div className="glass-card p-6 animate-slide-up" style={{ animationDelay: '300ms' }}>
          <h2 className="text-lg font-semibold mb-4">Budget Status</h2>
          <div className="space-y-4">
            {budgetStatus && budgetStatus.length > 0 ? budgetStatus.map((b: any) => {
              const pct = parseFloat(b.pct || '0');
              const color = pct < 60 ? 'bg-emerald' : pct < 90 ? 'bg-amber' : 'bg-rose';
              return (
                <div key={b.category_name}>
                  <div className="flex justify-between text-sm mb-1">
                    <span className="text-gray-300">{b.category_name}</span>
                    <span className="text-gray-400">{pct}%</span>
                  </div>
                  <div className="h-2 bg-white/5 rounded-full overflow-hidden">
                    <div className={clsx('h-full rounded-full transition-all duration-700', color)}
                      style={{ width: `${Math.min(pct, 100)}%` }} />
                  </div>
                  <div className="flex justify-between text-xs text-gray-500 mt-0.5">
                    <span>{formatCurrency(parseFloat(b.spent || '0'))}</span>
                    <span>{formatCurrency(parseFloat(b.budget_limit || '0'))}</span>
                  </div>
                </div>
              );
            }) : <p className="text-gray-500 text-sm">No budgets set</p>}
          </div>
        </div>
      </div>

      {/* Recent Transactions */}
      <div className="glass-card p-6 mt-6 animate-slide-up" style={{ animationDelay: '400ms' }}>
        <h2 className="text-lg font-semibold mb-4">Recent Transactions</h2>
        <div className="space-y-3">
          {recentTxns?.transactions?.length > 0 ? recentTxns.transactions.map((t: any) => (
            <div key={t.transaction_id} className="flex items-center justify-between py-3 border-b border-white/5 last:border-0">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl flex items-center justify-center text-lg" style={{ background: `${t.category_color}20` }}>
                  {t.category_icon || '💸'}
                </div>
                <div>
                  <p className="text-sm font-medium text-white">{t.merchant_name || t.description || 'Transaction'}</p>
                  <p className="text-xs text-gray-500">{t.category_name} • {new Date(t.transaction_date).toLocaleDateString('en-IN')}</p>
                </div>
              </div>
              <span className={clsx('font-semibold', t.type === 'credit' ? 'text-emerald' : 'text-rose')}>
                {t.type === 'credit' ? '+' : '-'}{formatCurrency(parseFloat(t.amount))}
              </span>
            </div>
          )) : <p className="text-gray-500 text-sm">No transactions yet</p>}
        </div>
      </div>
    </div>
  );
}
