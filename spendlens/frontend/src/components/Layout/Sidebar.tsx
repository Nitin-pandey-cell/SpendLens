import { NavLink, useNavigate } from 'react-router-dom';
import { LayoutDashboard, ArrowLeftRight, BarChart3, Wallet, CreditCard, RefreshCw, LogOut, Menu, ChevronLeft, ChevronRight } from 'lucide-react';
import { useAuthStore } from '../../store/authStore';
import { useUIStore } from '../../store/uiStore';
import clsx from 'clsx';

const navItems = [
  { to: '/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
  { to: '/transactions', icon: ArrowLeftRight, label: 'Transactions' },
  { to: '/analytics', icon: BarChart3, label: 'Analytics' },
  { to: '/budgets', icon: Wallet, label: 'Budgets' },
  { to: '/accounts', icon: CreditCard, label: 'Accounts' },
  { to: '/recurring', icon: RefreshCw, label: 'Recurring' },
];

export default function Sidebar() {
  const { user, logout } = useAuthStore();
  const { sidebarOpen, toggleSidebar } = useUIStore();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <aside className={clsx(
      'fixed left-0 top-0 h-screen z-40 flex flex-col transition-all duration-300 border-r border-white/5',
      'bg-navy-900/95 backdrop-blur-2xl',
      sidebarOpen ? 'w-64' : 'w-20'
    )}>
      {/* Logo */}
      <div className="flex items-center gap-3 px-6 py-6 border-b border-white/5">
        <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-accent to-purple-400 flex items-center justify-center font-bold text-lg flex-shrink-0">
          S
        </div>
        {sidebarOpen && (
          <span className="text-xl font-bold bg-gradient-to-r from-accent-light to-purple-300 bg-clip-text text-transparent animate-fade-in">
            SpendLens
          </span>
        )}
      </div>

      {/* Nav */}
      <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
        {navItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            className={({ isActive }) => clsx(
              'flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200 group',
              isActive
                ? 'bg-accent/15 text-accent-light border border-accent/20'
                : 'text-gray-400 hover:text-white hover:bg-white/5'
            )}
          >
            <item.icon size={20} className="flex-shrink-0" />
            {sidebarOpen && <span className="font-medium text-sm animate-fade-in">{item.label}</span>}
          </NavLink>
        ))}
      </nav>

      {/* User section */}
      <div className="px-3 py-4 border-t border-white/5">
        {sidebarOpen && user && (
          <div className="px-4 py-2 mb-2 animate-fade-in">
            <p className="text-sm font-medium text-white truncate">{user.full_name}</p>
            <p className="text-xs text-gray-500 truncate">{user.email}</p>
          </div>
        )}
        <button onClick={handleLogout} className="flex items-center gap-3 px-4 py-3 rounded-xl text-gray-400 hover:text-rose hover:bg-rose/10 transition-all w-full">
          <LogOut size={20} />
          {sidebarOpen && <span className="text-sm">Logout</span>}
        </button>
      </div>

      {/* Collapse toggle */}
      <button
        onClick={toggleSidebar}
        className="absolute -right-3 top-20 w-6 h-6 rounded-full bg-navy-700 border border-white/10 flex items-center justify-center text-gray-400 hover:text-white transition-colors"
      >
        {sidebarOpen ? <ChevronLeft size={14} /> : <ChevronRight size={14} />}
      </button>
    </aside>
  );
}
