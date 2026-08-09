import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Search, Filter, Upload, X, Edit2, Trash2, ChevronLeft, ChevronRight } from 'lucide-react';
import Header from '../components/Layout/Header';
import { transactionsApi, categoriesApi } from '../api';
import { useUIStore } from '../store/uiStore';
import clsx from 'clsx';
import toast from 'react-hot-toast';

const formatCurrency = (val: number) =>
  new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(val);

export default function TransactionsPage() {
  const { selectedMonth, selectedYear } = useUIStore();
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [showImport, setShowImport] = useState(false);
  const [csvText, setCsvText] = useState('');

  const startDate = `${selectedYear}-${String(selectedMonth).padStart(2, '0')}-01`;
  const endDate = `${selectedYear}-${String(selectedMonth).padStart(2, '0')}-28`;

  const { data, isLoading } = useQuery({
    queryKey: ['transactions', selectedMonth, selectedYear, page, search, typeFilter, categoryFilter],
    queryFn: () => transactionsApi.list({
      startDate, endDate, page, limit: 15,
      ...(search && { search }),
      ...(typeFilter && { type: typeFilter }),
      ...(categoryFilter && { categoryId: categoryFilter }),
    }),
  });

  const { data: categories } = useQuery({ queryKey: ['categories'], queryFn: categoriesApi.list });

  const deleteMut = useMutation({
    mutationFn: (id: string) => transactionsApi.delete(id),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['transactions'] }); toast.success('Deleted'); },
  });

  const importMut = useMutation({
    mutationFn: (txns: any[]) => transactionsApi.bulkImport({ accountId: txns[0]?.accountId, transactions: txns }),
    onSuccess: (d) => { queryClient.invalidateQueries({ queryKey: ['transactions'] }); toast.success(`Imported ${d.imported} transactions`); setShowImport(false); },
    onError: () => toast.error('Import failed'),
  });

  const transactions = data?.transactions || [];
  const pagination = data?.pagination || { page: 1, totalPages: 1, total: 0 };

  return (
    <div>
      <Header title="Transactions" />

      {/* Filters Bar */}
      <div className="glass-card p-4 mb-6 flex flex-wrap items-center gap-3 animate-fade-in">
        <div className="relative flex-1 min-w-[200px]">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" />
          <input type="text" value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            className="input-field w-full pl-10 py-2" placeholder="Search transactions..." />
        </div>

        <select value={typeFilter} onChange={(e) => { setTypeFilter(e.target.value); setPage(1); }}
          className="input-field py-2 min-w-[130px]">
          <option value="">All Types</option>
          <option value="credit">Credit</option>
          <option value="debit">Debit</option>
        </select>

        <select value={categoryFilter} onChange={(e) => { setCategoryFilter(e.target.value); setPage(1); }}
          className="input-field py-2 min-w-[160px]">
          <option value="">All Categories</option>
          {categories?.map((c: any) => <option key={c.category_id} value={c.category_id}>{c.icon} {c.name}</option>)}
        </select>

        <button onClick={() => setShowImport(true)} className="btn-primary flex items-center gap-2 py-2">
          <Upload size={16} /> Import CSV
        </button>
      </div>

      {/* Table */}
      <div className="glass-card overflow-hidden animate-slide-up">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-white/5">
                <th className="text-left text-xs font-medium text-gray-500 uppercase px-6 py-4">Date</th>
                <th className="text-left text-xs font-medium text-gray-500 uppercase px-6 py-4">Description</th>
                <th className="text-left text-xs font-medium text-gray-500 uppercase px-6 py-4">Category</th>
                <th className="text-left text-xs font-medium text-gray-500 uppercase px-6 py-4">Tags</th>
                <th className="text-right text-xs font-medium text-gray-500 uppercase px-6 py-4">Amount</th>
                <th className="text-right text-xs font-medium text-gray-500 uppercase px-6 py-4">Actions</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                Array.from({ length: 5 }).map((_, i) => (
                  <tr key={i} className="border-b border-white/5">
                    {Array.from({ length: 6 }).map((_, j) => (
                      <td key={j} className="px-6 py-4"><div className="h-4 bg-white/5 rounded animate-pulse w-20" /></td>
                    ))}
                  </tr>
                ))
              ) : transactions.length === 0 ? (
                <tr><td colSpan={6} className="text-center py-12 text-gray-500">No transactions found</td></tr>
              ) : transactions.map((t: any) => (
                <tr key={t.transaction_id} className="border-b border-white/5 hover:bg-white/[0.02] transition-colors">
                  <td className="px-6 py-4 text-sm text-gray-300">
                    {new Date(t.transaction_date).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' })}
                  </td>
                  <td className="px-6 py-4">
                    <p className="text-sm font-medium text-white">{t.merchant_name || t.description || '—'}</p>
                    {t.merchant_name && t.description && <p className="text-xs text-gray-500 mt-0.5">{t.description}</p>}
                  </td>
                  <td className="px-6 py-4">
                    <span className="badge bg-white/5 text-gray-300">
                      {t.category_icon} {t.category_name || 'Uncategorized'}
                    </span>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex gap-1 flex-wrap">
                      {t.tags?.map((tag: any) => (
                        <span key={tag.tag_id} className="badge text-white text-[10px]"
                          style={{ background: `${tag.color_hex}30`, borderColor: tag.color_hex }}>
                          {tag.name}
                        </span>
                      ))}
                    </div>
                  </td>
                  <td className={clsx('px-6 py-4 text-right font-semibold text-sm', t.type === 'credit' ? 'text-emerald' : 'text-rose')}>
                    {t.type === 'credit' ? '+' : '-'}{formatCurrency(parseFloat(t.amount))}
                  </td>
                  <td className="px-6 py-4 text-right">
                    <button onClick={() => deleteMut.mutate(t.transaction_id)}
                      className="p-1.5 hover:bg-rose/10 rounded-lg transition-colors text-gray-500 hover:text-rose">
                      <Trash2 size={14} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="flex items-center justify-between px-6 py-4 border-t border-white/5">
          <span className="text-sm text-gray-500">{pagination.total} total transactions</span>
          <div className="flex items-center gap-2">
            <button disabled={page <= 1} onClick={() => setPage(page - 1)}
              className="p-2 hover:bg-white/5 rounded-lg disabled:opacity-30 transition-colors">
              <ChevronLeft size={16} className="text-gray-400" />
            </button>
            <span className="text-sm text-gray-300">Page {page} of {pagination.totalPages || 1}</span>
            <button disabled={page >= pagination.totalPages} onClick={() => setPage(page + 1)}
              className="p-2 hover:bg-white/5 rounded-lg disabled:opacity-30 transition-colors">
              <ChevronRight size={16} className="text-gray-400" />
            </button>
          </div>
        </div>
      </div>

      {/* CSV Import Modal */}
      {showImport && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm animate-fade-in">
          <div className="glass-card p-8 w-full max-w-lg mx-4 animate-slide-up">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold">Bulk Import (CSV)</h2>
              <button onClick={() => setShowImport(false)} className="p-1 hover:bg-white/10 rounded-lg"><X size={18} /></button>
            </div>
            <p className="text-sm text-gray-400 mb-3">
              Paste CSV data with columns: <code className="text-accent-light">amount, type, transactionDate, description, categoryId</code>
            </p>
            <textarea value={csvText} onChange={(e) => setCsvText(e.target.value)}
              className="input-field w-full h-40 font-mono text-xs" placeholder="1500,debit,2025-04-15,Swiggy order,..." />
            <button onClick={() => {
              const lines = csvText.trim().split('\n').map((line) => {
                const [amount, type, transactionDate, description] = line.split(',');
                return { amount: parseFloat(amount), type, transactionDate, description };
              });
              importMut.mutate(lines as any);
            }} disabled={importMut.isPending} className="btn-primary w-full mt-4">
              {importMut.isPending ? 'Importing...' : `Import ${csvText.trim().split('\n').length} rows`}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
