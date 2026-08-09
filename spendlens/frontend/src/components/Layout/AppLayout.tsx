import { Outlet } from 'react-router-dom';
import Sidebar from './Sidebar';
import { useUIStore } from '../../store/uiStore';
import clsx from 'clsx';

export default function AppLayout() {
  const { sidebarOpen } = useUIStore();

  return (
    <div className="min-h-screen bg-navy-900">
      <Sidebar />
      <main className={clsx('transition-all duration-300 min-h-screen', sidebarOpen ? 'ml-64' : 'ml-20')}>
        <div className="p-8 max-w-7xl mx-auto">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
