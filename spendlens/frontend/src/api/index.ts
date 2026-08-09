import api from './client';

export const authApi = {
  register: (data: { email: string; fullName: string; password: string; phone?: string }) =>
    api.post('/auth/register', data).then((r) => r.data),
  login: (data: { email: string; password: string }) =>
    api.post('/auth/login', data).then((r) => r.data),
  logout: () => api.post('/auth/logout').then((r) => r.data),
};

export const accountsApi = {
  list: () => api.get('/accounts').then((r) => r.data),
  create: (data: any) => api.post('/accounts', data).then((r) => r.data),
  update: (id: string, data: any) => api.patch(`/accounts/${id}`, data).then((r) => r.data),
  delete: (id: string) => api.delete(`/accounts/${id}`).then((r) => r.data),
};

export const transactionsApi = {
  list: (params: Record<string, any>) => api.get('/transactions', { params }).then((r) => r.data),
  create: (data: any) => api.post('/transactions', data).then((r) => r.data),
  update: (id: string, data: any) => api.patch(`/transactions/${id}`, data).then((r) => r.data),
  delete: (id: string) => api.delete(`/transactions/${id}`).then((r) => r.data),
  bulkImport: (data: { accountId: string; transactions: any[] }) =>
    api.post('/transactions/bulk-import', data).then((r) => r.data),
};

export const analyticsApi = {
  monthlySummary: (month: number, year: number) =>
    api.get('/analytics/monthly-summary', { params: { month, year } }).then((r) => r.data),
  trend: (months: number = 6) =>
    api.get('/analytics/trend', { params: { months } }).then((r) => r.data),
  topMerchants: (month: number, year: number) =>
    api.get('/analytics/top-merchants', { params: { month, year } }).then((r) => r.data),
  categoryBreakdown: (month: number, year: number) =>
    api.get('/analytics/category-breakdown', { params: { month, year } }).then((r) => r.data),
  dayHeatmap: (month: number, year: number) =>
    api.get('/analytics/day-heatmap', { params: { month, year } }).then((r) => r.data),
};

export const budgetsApi = {
  list: () => api.get('/budgets').then((r) => r.data),
  create: (data: any) => api.post('/budgets', data).then((r) => r.data),
  status: (month: number, year: number) =>
    api.get('/budgets/status', { params: { month, year } }).then((r) => r.data),
  delete: (id: string) => api.delete(`/budgets/${id}`).then((r) => r.data),
};

export const tagsApi = {
  list: () => api.get('/tags').then((r) => r.data),
  create: (data: { name: string; colorHex?: string }) => api.post('/tags', data).then((r) => r.data),
  addToTransaction: (txnId: string, tagId: string) =>
    api.post(`/tags/${txnId}/transactions`, { tagId }).then((r) => r.data),
  removeFromTransaction: (txnId: string, tagId: string) =>
    api.delete(`/tags/${txnId}/transactions/${tagId}`).then((r) => r.data),
};

export const recurringApi = {
  list: () => api.get('/recurring').then((r) => r.data),
  detect: () => api.post('/recurring/detect').then((r) => r.data),
  confirm: (id: string) => api.patch(`/recurring/${id}/confirm`).then((r) => r.data),
  dismiss: (id: string) => api.delete(`/recurring/${id}`).then((r) => r.data),
};

export const categoriesApi = {
  list: () => api.get('/categories').then((r) => r.data),
};
