import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useUIStore } from '../../store/uiStore';
import { format, subMonths, addMonths } from 'date-fns';

export default function Header({ title }: { title: string }) {
  const { selectedMonth, selectedYear, setMonth } = useUIStore();
  const current = new Date(selectedYear, selectedMonth - 1, 1);

  const prev = () => {
    const d = subMonths(current, 1);
    setMonth(d.getMonth() + 1, d.getFullYear());
  };

  const next = () => {
    const d = addMonths(current, 1);
    setMonth(d.getMonth() + 1, d.getFullYear());
  };

  return (
    <header className="flex items-center justify-between mb-8">
      <h1 className="text-2xl font-bold text-white">{title}</h1>
      <div className="flex items-center gap-2 glass-card px-3 py-2">
        <button onClick={prev} className="p-1 hover:bg-white/10 rounded-lg transition-colors">
          <ChevronLeft size={18} className="text-gray-400" />
        </button>
        <span className="text-sm font-medium text-gray-200 w-28 text-center">
          {format(current, 'MMMM yyyy')}
        </span>
        <button onClick={next} className="p-1 hover:bg-white/10 rounded-lg transition-colors">
          <ChevronRight size={18} className="text-gray-400" />
        </button>
      </div>
    </header>
  );
}
