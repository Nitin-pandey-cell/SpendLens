import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, Trash2, CreditCard, Landmark, Wallet, Smartphone, Star } from 'lucide-react';
import { accountsApi } from '../api';
import clsx from 'clsx';
import toast from 'react-hot-toast';

const formatCurrency = (val: number) =>
  new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(val);

const typeIcons: Record<string, any> = {
  savings: Landmark, current: Landmark, credit: CreditCard, wallet: Wallet,
};

const typeColors: Record<string, string> = {
  savings: 'from-emerald/20 to-teal-500/20',
  current: 'from-blue-500/20 to-cyan-500/20',
  credit: 'from-rose/20 to-orange-500/20',
  wallet: 'from-accent/20 to-purple-500/20',
};

export default function AccountsPage() {
  const queryClient = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ accountName: '', accountType: 'savings', bankName: '', balance: '' });

  const { data: accounts } = useQuery({ queryKey: ['accounts'], queryFn: accountsApi.list });

  const createMut = useMutation({
    mutationFn: (data: any) => accountsApi.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['accounts'] });
      toast.success('Account added');
      setShowForm(false);
      setForm({ accountName: '', accountType: 'savings', bankName: '', balance: '' });
    },
    onError: (err: any) => toast.error(err.response?.data?.error || 'Failed'),
  });

  const deleteMut = useMutation({
    mutationFn: (id: string) => accountsApi.delete(id),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['accounts'] }); toast.success('Account deleted'); },
  });

  const totalBalance = (accounts || []).reduce((sum: number, a: any) => sum + parseFloat(a.balance), 0);

  return (
    <div>
      <header className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold text-white">Accounts</h1>
          <p className="text-gray-500 mt-1">Total Balance: <span className="text-white font-semibold">{formatCurrency(totalBalance)}</span></p>
        </div>
        <button onClick={() => setShowForm(!showForm)} className="btn-primary flex items-center gap-2">
          <Plus size={18} /> Add Account
        </button>
      </header>

      {/* Add Account Form */}
      {showForm && (
        <div className="glass-card p-6 mb-6 animate-slide-up">
          <h2 className="text-lg font-semibold mb-4">New Account</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <input type="text" value={form.accountName} onChange={(e) => setForm({ ...form, accountName: e.target.value })}
              className="input-field" placeholder="Account Name" />
            <select value={form.accountType} onChange={(e) => setForm({ ...form, accountType: e.target.value })}
              className="input-field">
              <option value="savings">Savings</option>
              <option value="current">Current</option>
              <option value="credit">Credit Card</option>
              <option value="wallet">Wallet</option>
            </select>
            <input type="text" value={form.bankName} onChange={(e) => setForm({ ...form, bankName: e.target.value })}
              className="input-field" placeholder="Bank Name" />
            <input type="number" value={form.balance} onChange={(e) => setForm({ ...form, balance: e.target.value })}
              className="input-field" placeholder="Initial Balance (₹)" />
          </div>
          <button onClick={() => createMut.mutate({ ...form, balance: parseFloat(form.balance) || 0 })}
            disabled={!form.accountName} className="btn-primary mt-4 disabled:opacity-40">
            Create Account
          </button>
        </div>
      )}

      {/* Account Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {(accounts || []).map((acc: any, i: number) => {
          const Icon = typeIcons[acc.account_type] || Wallet;
          const gradient = typeColors[acc.account_type] || typeColors.savings;
          const balance = parseFloat(acc.balance);

          return (
            <div key={acc.account_id} className="glass-card-hover p-6 relative overflow-hidden animate-slide-up"
              style={{ animationDelay: `${i * 100}ms` }}>
              {/* Background gradient */}
              <div className={clsx('absolute inset-0 bg-gradient-to-br opacity-30', gradient)} />

              <div className="relative z-10">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-white/10 flex items-center justify-center">
                      <Icon size={20} className="text-gray-300" />
                    </div>
                    <div>
                      <p className="font-semibold text-white">{acc.account_name}</p>
                      <p className="text-xs text-gray-400">{acc.bank_name || acc.account_type}</p>
                    </div>
                  </div>
                  {acc.is_primary && <Star size={16} className="text-amber fill-amber" />}
                </div>

                <p className={clsx('text-2xl font-bold', balance >= 0 ? 'text-white' : 'text-rose')}>
                  {formatCurrency(balance)}
                </p>
                <p className="text-xs text-gray-500 mt-1">{acc.currency} • {acc.account_type}</p>

                {/* Mini sparkline placeholder — shows a subtle wave */}
                <div className="mt-4 h-8 flex items-end gap-0.5">
                  {Array.from({ length: 20 }).map((_, j) => {
                    const h = 15 + Math.sin(j * 0.8 + i) * 12 + Math.random() * 5;
                    return <div key={j} className="flex-1 bg-accent/20 rounded-t" style={{ height: `${h}%` }} />;
                  })}
                </div>

                <button onClick={() => deleteMut.mutate(acc.account_id)}
                  className="absolute top-4 right-4 p-1.5 hover:bg-rose/10 rounded-lg text-gray-600 hover:text-rose transition-colors opacity-0 group-hover:opacity-100">
                  <Trash2 size={14} />
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
