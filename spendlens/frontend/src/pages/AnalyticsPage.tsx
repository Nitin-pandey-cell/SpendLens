import { useQuery } from '@tanstack/react-query';
import {
  LineChart, Line, AreaChart, Area, PieChart, Pie, Cell, BarChart, Bar,
  XAxis, YAxis, Tooltip, ResponsiveContainer, Legend, CartesianGrid,
} from 'recharts';
import Header from '../components/Layout/Header';
import { useUIStore } from '../store/uiStore';
import { analyticsApi } from '../api';
import clsx from 'clsx';

const COLORS = ['#7c3aed', '#10b981', '#f43f5e', '#f59e0b', '#3b82f6', '#ec4899', '#14b8a6', '#6366f1', '#ef4444', '#22c55e'];
const formatCurrency = (val: number) => `₹${(val / 1000).toFixed(1)}k`;
const tooltipStyle = { background: '#1e2642', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '12px', color: '#e2e8f0' };

export default function AnalyticsPage() {
  const { selectedMonth, selectedYear } = useUIStore();

  const { data: trend } = useQuery({
    queryKey: ['trend'], queryFn: () => analyticsApi.trend(6),
  });
  const { data: categories } = useQuery({
    queryKey: ['cat-breakdown', selectedMonth, selectedYear],
    queryFn: () => analyticsApi.categoryBreakdown(selectedMonth, selectedYear),
  });
  const { data: topMerchants } = useQuery({
    queryKey: ['top-merchants', selectedMonth, selectedYear],
    queryFn: () => analyticsApi.topMerchants(selectedMonth, selectedYear),
  });
  const { data: heatmap } = useQuery({
    queryKey: ['heatmap', selectedMonth, selectedYear],
    queryFn: () => analyticsApi.dayHeatmap(selectedMonth, selectedYear),
  });

  const trendData = (trend || []).map((t: any) => ({
    month: new Date(t.month).toLocaleDateString('en-IN', { month: 'short' }),
    income: parseFloat(t.income),
    expense: parseFloat(t.expense),
  }));

  // Build heatmap grid (7 cols × 5 rows)
  const heatmapGrid: any[][] = Array.from({ length: 5 }, () => Array(7).fill(null));
  (heatmap || []).forEach((h: any) => {
    const week = Math.min(h.week_num - 1, 4);
    const dow = h.day_of_week;
    heatmapGrid[week][dow] = h;
  });
  const dayLabels = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

  const maxHeat = Math.max(...(heatmap || []).map((h: any) => parseFloat(h.amount) || 0), 1);

  return (
    <div>
      <Header title="Analytics" />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Income vs Expense Trend (6 months) */}
        <div className="glass-card p-6 animate-slide-up">
          <h2 className="text-lg font-semibold mb-4">Income vs Expense Trend</h2>
          <ResponsiveContainer width="100%" height={280}>
            <LineChart data={trendData}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
              <XAxis dataKey="month" stroke="#64748b" fontSize={12} />
              <YAxis tickFormatter={formatCurrency} stroke="#64748b" fontSize={12} />
              <Tooltip contentStyle={tooltipStyle} />
              <Legend />
              <Line type="monotone" dataKey="income" stroke="#10b981" strokeWidth={2.5} dot={{ fill: '#10b981', r: 4 }} name="Income" />
              <Line type="monotone" dataKey="expense" stroke="#f43f5e" strokeWidth={2.5} dot={{ fill: '#f43f5e', r: 4 }} name="Expense" />
            </LineChart>
          </ResponsiveContainer>
        </div>

        {/* Category Pie */}
        <div className="glass-card p-6 animate-slide-up" style={{ animationDelay: '100ms' }}>
          <h2 className="text-lg font-semibold mb-4">Category Share</h2>
          {categories && categories.length > 0 ? (
            <ResponsiveContainer width="100%" height={280}>
              <PieChart>
                <Pie data={categories} dataKey="amount" nameKey="category_name" cx="50%" cy="50%"
                  outerRadius={100} innerRadius={55} paddingAngle={2} strokeWidth={0}>
                  {categories.map((_: any, i: number) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                </Pie>
                <Tooltip contentStyle={tooltipStyle}
                  formatter={(value: any) => [`₹${parseFloat(value).toLocaleString('en-IN')}`, '']} />
                <Legend iconType="circle" wrapperStyle={{ fontSize: '12px' }} />
              </PieChart>
            </ResponsiveContainer>
          ) : <div className="flex items-center justify-center h-64 text-gray-500">No data</div>}
        </div>

        {/* Top 10 Merchants */}
        <div className="glass-card p-6 animate-slide-up" style={{ animationDelay: '200ms' }}>
          <h2 className="text-lg font-semibold mb-4">Top Merchants</h2>
          {topMerchants && topMerchants.length > 0 ? (
            <ResponsiveContainer width="100%" height={280}>
              <BarChart data={topMerchants} layout="vertical" margin={{ left: 80 }}>
                <XAxis type="number" tickFormatter={formatCurrency} stroke="#64748b" fontSize={12} />
                <YAxis type="category" dataKey="merchant_name" stroke="#64748b" fontSize={11} width={80} />
                <Tooltip contentStyle={tooltipStyle} formatter={(v: any) => [`₹${parseFloat(v).toLocaleString('en-IN')}`, 'Spent']} />
                <Bar dataKey="total" fill="#7c3aed" radius={[0, 6, 6, 0]} maxBarSize={20}>
                  {topMerchants.map((_: any, i: number) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          ) : <div className="flex items-center justify-center h-64 text-gray-500">No data</div>}
        </div>

        {/* Day-of-week Heatmap */}
        <div className="glass-card p-6 animate-slide-up" style={{ animationDelay: '300ms' }}>
          <h2 className="text-lg font-semibold mb-4">Spending Heatmap</h2>
          <div className="space-y-1.5">
            {/* Header row */}
            <div className="flex gap-1.5 mb-2">
              <div className="w-10" />
              {dayLabels.map((d) => (
                <div key={d} className="flex-1 text-center text-xs text-gray-500">{d}</div>
              ))}
            </div>
            {heatmapGrid.map((week, wi) => (
              <div key={wi} className="flex gap-1.5">
                <div className="w-10 text-xs text-gray-500 flex items-center">W{wi + 1}</div>
                {week.map((cell, di) => {
                  const amount = cell ? parseFloat(cell.amount) : 0;
                  const intensity = amount / maxHeat;
                  return (
                    <div
                      key={di}
                      className="flex-1 aspect-square rounded-lg flex items-center justify-center text-[10px] font-medium transition-all hover:scale-110 cursor-default"
                      style={{
                        background: amount > 0
                          ? `rgba(124, 58, 237, ${0.1 + intensity * 0.7})`
                          : 'rgba(255,255,255,0.02)',
                      }}
                      title={cell ? `Day ${cell.day_of_month}: ₹${amount.toLocaleString('en-IN')}` : ''}
                    >
                      {cell ? cell.day_of_month : ''}
                    </div>
                  );
                })}
              </div>
            ))}
          </div>
          <div className="flex items-center gap-2 mt-4 justify-end">
            <span className="text-xs text-gray-500">Less</span>
            {[0.1, 0.3, 0.5, 0.7, 0.9].map((o) => (
              <div key={o} className="w-4 h-4 rounded" style={{ background: `rgba(124,58,237,${o})` }} />
            ))}
            <span className="text-xs text-gray-500">More</span>
          </div>
        </div>
      </div>
    </div>
  );
}
