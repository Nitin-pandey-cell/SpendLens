import { create } from 'zustand';

interface UIState {
  sidebarOpen: boolean;
  selectedMonth: number;
  selectedYear: number;
  toggleSidebar: () => void;
  setMonth: (month: number, year: number) => void;
}

const now = new Date();

export const useUIStore = create<UIState>((set) => ({
  sidebarOpen: true,
  selectedMonth: now.getMonth() + 1,
  selectedYear: now.getFullYear(),
  toggleSidebar: () => set((s) => ({ sidebarOpen: !s.sidebarOpen })),
  setMonth: (month, year) => set({ selectedMonth: month, selectedYear: year }),
}));
