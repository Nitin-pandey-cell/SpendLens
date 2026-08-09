import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { RefreshCw, Check, X, Zap, Calendar, DollarSign } from 'lucide-react';
import { recurringApi } from '../api';
import clsx from 'clsx';
import toast from 'react-hot-toast';

const formatCurrency = (val: number) =>
  new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(val);

const freqLabels: Record<string, string> = {
  weekly: 'Weekly', monthly: 'Monthly', quarterly: 'Quarterly', annual: 'Annual',
};

export default function RecurringPage() {
  const queryClient = useQueryClient();

  const { data: rules, isLoading } = useQuery({ queryKey: ['recurring'], queryFn: recurringApi.list });

  const detectMut = useMutation({
    mutationFn: recurringApi.detect,
    onSuccess: () => {
      toast.success('Detection job queued — refresh in a moment');
      setTimeout(() => queryClient.invalidateQueries({ queryKey: ['recurring'] }), 3000);
    },
  });

  const confirmMut = useMutation({
    mutationFn: (id: string) => recurringApi.confirm(id),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['recurring'] }); toast.success('Confirmed'); },
  });

  const dismissMut = useMutation({
    mutationFn: (id: string) => recurringApi.dismiss(id),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['recurring'] }); toast.success('Dismissed'); },
  });

  const confirmed = (rules || []).filter((r: any) => r.is_confirmed);
  const detected = (rules || []).filter((r: any) => !r.is_confirmed);

  const monthlyEstimate = confirmed.reduce((sum: number, r: any) => {
    const amt = parseFloat(r.typical_amount || '0');
    switch (r.frequency) {
      case 'weekly': return sum + amt * 4;
      case 'quarterly': return sum + amt / 3;
      case 'annual': return sum + amt / 12;
      default: return sum + amt;
    }
  }, 0);

  return (
    <div>
      <header className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold text-white">Recurring Transactions</h1>
          <p className="text-gray-500 mt-1">Estimated monthly: <span className="text-accent-light font-semibold">{formatCurrency(monthlyEstimate)}</span></p>
        </div>
        <button onClick={() => detectMut.mutate()} disabled={detectMut.isPending}
          className="btn-primary flex items-center gap-2">
          <Zap size={18} className={detectMut.isPending ? 'animate-spin' : ''} />
          Detect Subscriptions
        </button>
      </header>

      {/* Confirmed subscriptions */}
      {confirmed.length > 0 && (
        <div className="mb-8">
          <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
            <Check size={18} className="text-emerald" /> Confirmed ({confirmed.length})
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {confirmed.map((r: any, i: number) => (
              <div key={r.rule_id} className="glass-card-hover p-5 animate-slide-up" style={{ animationDelay: `${i * 50}ms` }}>
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-emerald/10 flex items-center justify-center">
                      <RefreshCw size={18} className="text-emerald" />
                    </div>
                    <div>
                      <p className="font-medium text-white">{r.merchant?.merchant_name || 'Unknown'}</p>
                      <p className="text-xs text-gray-500">{r.merchant?.city || ''}</p>
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-4 text-sm">
                  <span className="flex items-center gap-1 text-gray-400">
                    <DollarSign size={14} /> {formatCurrency(parseFloat(r.typical_amount || '0'))}
                  </span>
                  <span className="flex items-center gap-1 text-gray-400">
                    <Calendar size={14} /> {freqLabels[r.frequency] || r.frequency}
                  </span>
                </div>
                <button onClick={() => dismissMut.mutate(r.rule_id)}
                  className="mt-3 text-xs text-gray-500 hover:text-rose transition-colors">Remove</button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Detected (unconfirmed) */}
      {detected.length > 0 && (
        <div>
          <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
            <Zap size={18} className="text-amber" /> Detected ({detected.length})
          </h2>
          <div className="space-y-3">
            {detected.map((r: any) => (
              <div key={r.rule_id} className="glass-card p-4 flex items-center justify-between animate-fade-in">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-amber/10 flex items-center justify-center">
                    <RefreshCw size={18} className="text-amber" />
                  </div>
                  <div>
                    <p className="font-medium text-white">{r.merchant?.merchant_name || 'Unknown'}</p>
                    <p className="text-xs text-gray-500">
                      ~{formatCurrency(parseFloat(r.typical_amount || '0'))} • {freqLabels[r.frequency] || r.frequency}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button onClick={() => confirmMut.mutate(r.rule_id)}
                    className="p-2 hover:bg-emerald/10 rounded-lg text-gray-400 hover:text-emerald transition-colors" title="Confirm">
                    <Check size={16} />
                  </button>
                  <button onClick={() => dismissMut.mutate(r.rule_id)}
                    className="p-2 hover:bg-rose/10 rounded-lg text-gray-400 hover:text-rose transition-colors" title="Dismiss">
                    <X size={16} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {!isLoading && rules?.length === 0 && (
        <div className="glass-card p-16 text-center animate-fade-in">
          <RefreshCw size={48} className="text-gray-600 mx-auto mb-4" />
          <p className="text-gray-400 mb-2">No recurring transactions detected yet</p>
          <p className="text-sm text-gray-600">Click "Detect Subscriptions" to analyze your transaction history</p>
        </div>
      )}
    </div>
  );
}
