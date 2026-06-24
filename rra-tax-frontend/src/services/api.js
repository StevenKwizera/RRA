const API_BASE_URL = process.env.REACT_APP_API_URL || '';
const DEFAULT_API_PORTS = [5000, 5001, 5002, 5003, 5004, 5005];
let resolvedApiBasePromise = null;

const buildApiBase = (port) => `http://localhost:${port}/api`;

const probeApiBase = async (baseUrl) => {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 1500);

  try {
    const response = await fetch(baseUrl, { method: 'GET', signal: controller.signal });
    return response.ok;
  } catch (error) {
    return false;
  } finally {
    clearTimeout(timeout);
  }
};

const resolveApiBaseUrl = async () => {
  if (API_BASE_URL) {
    return API_BASE_URL.replace(/\/$/, '');
  }

  if (!resolvedApiBasePromise) {
    resolvedApiBasePromise = (async () => {
      for (const port of DEFAULT_API_PORTS) {
        const baseUrl = buildApiBase(port);
        if (await probeApiBase(baseUrl)) {
          return baseUrl;
        }
      }
      return buildApiBase(5000);
    })();
  }

  return resolvedApiBasePromise;
};

// Helper function to get auth token
const getToken = () => {
  return localStorage.getItem('token');
};

// Helper function to make API requests
const apiRequest = async (endpoint, options = {}) => {
  const token = getToken();
  const baseUrl = await resolveApiBaseUrl();
  const url = `${baseUrl}${endpoint}`;

  const config = {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token && { Authorization: `Bearer ${token}` }),
      ...options.headers,
    },
  };

  try {
    const response = await fetch(url, config);

    let data = null;
    try {
      data = await response.json();
    } catch (e) {
      data = null; // some endpoints may return empty bodies
    }

    console.log('API', url, response.status, data);

    if (!response.ok) {
      const message = (data && (data.message || data.error)) || `API request failed (status ${response.status})`;
      throw new Error(message);
    }

    return data;
  } catch (error) {
    console.error('API Error:', error);
    throw error;
  }
};

// Auth API
export const authAPI = {
  login: async (email, password) => {
    return apiRequest('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
  },

  verifyOtp: async (email, otp, otpSessionToken) => {
    return apiRequest('/auth/verify-otp', {
      method: 'POST',
      body: JSON.stringify({ email, otp, otpSessionToken }),
    });
  },

  resendOtp: async (email, otpSessionToken) => {
    return apiRequest('/auth/resend-otp', {
      method: 'POST',
      body: JSON.stringify({ email, otpSessionToken }),
    });
  },

  register: async (userData) => {
    return apiRequest('/auth/register', {
      method: 'POST',
      body: JSON.stringify(userData),
    });
  },

  getCurrentUser: async () => {
    return apiRequest('/auth/me');
  },

  changePassword: async (currentPassword, newPassword) => {
    return apiRequest('/auth/change-password', {
      method: 'POST',
      body: JSON.stringify({ currentPassword, newPassword }),
    });
  },
};

// Dashboard API
export const dashboardAPI = {
  getStats: async (period = 'month') => {
    return apiRequest(`/dashboard/stats?period=${period}`);
  },

  getRevenueChart: async (months = 12) => {
    return apiRequest(`/dashboard/revenue-chart?months=${months}`);
  },

  getComplianceMetrics: async (period = 'month') => {
    return apiRequest(`/dashboard/compliance-metrics?period=${period}`);
  },

  getAuditSummary: async (period = 'month') => {
    return apiRequest(`/dashboard/audit-summary?period=${period}`);
  },

  getComplianceTrends: async (months = 12) => {
    return apiRequest(`/dashboard/compliance-trends?months=${months}`);
  },

  getProvinceCollections: async (period = 'month') => {
    return apiRequest(`/dashboard/province-collections?period=${period}`);
  },

  recalculateTotals: async () => {
    return apiRequest('/admin/totals/recalculate', {
      method: 'POST',
    });
  },
};

// Taxes API
export const taxesAPI = {
  getAll: async (filters = {}) => {
    const queryParams = new URLSearchParams(filters).toString();
    const res = await apiRequest(`/tax-collections?${queryParams}`);
    if (res && res.success) return res;
    if (Array.isArray(res)) return { success: true, data: { collections: res } };
    if (res && Array.isArray(res.collections)) return { success: true, data: res };
    return { success: true, data: res };
  },

  getById: async (id) => {
    return apiRequest(`/tax-collections/${id}`);
  },

  getTotal: async (year, period) => {
    const params = new URLSearchParams();
    if (year) params.append('year', year);
    if (period) params.append('period', period);
    return apiRequest(`/taxes/total?${params.toString()}`);
  },

  create: async (taxData) => {
    return apiRequest('/tax-collections', {
      method: 'POST',
      body: JSON.stringify(taxData),
    });
  },

  update: async (id, taxData) => {
    return apiRequest(`/tax-collections/${id}`, {
      method: 'PUT',
      body: JSON.stringify(taxData),
    });
  },

  delete: async (id) => {
    return apiRequest(`/tax-collections/${id}`, {
      method: 'DELETE',
    });
  },
};

// Declarations API
export const declarationsAPI = {
  getAll: async (filters = {}) => {
    const queryParams = new URLSearchParams(filters).toString();
    const res = await apiRequest(`/declarations?${queryParams}`);
    if (res && res.success) {
      return {
        success: true,
        data: {
          declarations: Array.isArray(res.data) ? res.data : (res.data?.declarations || []),
          currentPage: res.currentPage ?? res.data?.currentPage ?? 0,
          totalItems: res.totalItems ?? res.data?.totalItems ?? 0,
          totalPages: res.totalPages ?? res.data?.totalPages ?? 0,
          pageSize: res.pageSize ?? res.data?.pageSize ?? 0,
          hasNext: res.hasNext ?? res.data?.hasNext ?? false,
          hasPrevious: res.hasPrevious ?? res.data?.hasPrevious ?? false,
        }
      };
    }
    if (Array.isArray(res)) {
      return {
        success: true,
        data: {
          declarations: res,
          currentPage: 0,
          totalItems: res.length,
          totalPages: 1,
          pageSize: res.length,
          hasNext: false,
          hasPrevious: false,
        }
      };
    }
    if (res && Array.isArray(res.declarations)) {
      return {
        success: true,
        data: {
          declarations: res.declarations,
          currentPage: res.currentPage ?? 0,
          totalItems: res.totalItems ?? res.declarations.length,
          totalPages: res.totalPages ?? 1,
          pageSize: res.pageSize ?? res.declarations.length,
          hasNext: res.hasNext ?? false,
          hasPrevious: res.hasPrevious ?? false,
        }
      };
    }
    return { success: true, data: { declarations: [] } };
  },

  getLate: async (page = 1, limit = 50) => {
    const res = await apiRequest(`/declarations/late?page=${page}&size=${limit}`);
    if (res && res.success) {
      return {
        success: true,
        data: {
          declarations: Array.isArray(res.data) ? res.data : (res.data?.declarations || []),
          currentPage: res.currentPage ?? res.data?.currentPage ?? page,
          totalItems: res.totalItems ?? res.data?.totalItems ?? 0,
          totalPages: res.totalPages ?? res.data?.totalPages ?? 0,
          pageSize: res.pageSize ?? res.data?.pageSize ?? limit,
        }
      };
    }
    return { success: true, data: { declarations: [] } };
  },

  getComplianceRate: async (year, province) => {
    const params = new URLSearchParams();
    if (year) params.append('year', year);
    if (province) params.append('province', province);
    return apiRequest(`/declarations/compliance-rate?${params.toString()}`);
  },

  getSummary: async (filters = {}) => {
    const params = new URLSearchParams();
    if (filters.taxType) params.append('taxType', filters.taxType);
    if (filters.province) params.append('province', filters.province);
    if (filters.status) params.append('status', filters.status);
    if (filters.startDate) params.append('startDate', filters.startDate);
    if (filters.endDate) params.append('endDate', filters.endDate);
    if (filters.fiscalYear) params.append('fiscalYear', filters.fiscalYear);
    return apiRequest(`/declarations/summary?${params.toString()}`);
  },

  getComplianceTrends: async (months = 12) => {
    return apiRequest(`/declarations/charts/compliance-trends?months=${months}`);
  },

  getProvinceCollections: async (period = 'month') => {
    return apiRequest(`/declarations/charts/province-collections?period=${period}`);
  },

  getTotalAmount: async (filters = {}) => {
    const params = new URLSearchParams();
    if (filters.taxType) params.append('taxType', filters.taxType);
    if (filters.province) params.append('province', filters.province);
    if (filters.status) params.append('status', filters.status);
    if (filters.startDate) params.append('startDate', filters.startDate);
    if (filters.endDate) params.append('endDate', filters.endDate);
    if (filters.fiscalYear) params.append('fiscalYear', filters.fiscalYear);
    return apiRequest(`/declarations/total-amount?${params.toString()}`);
  },

  create: async (declarationData) => {
    return apiRequest('/declarations', {
      method: 'POST',
      body: JSON.stringify(declarationData),
    });
  },

  update: async (id, declarationData) => {
    return apiRequest(`/declarations/${id}`, {
      method: 'PUT',
      body: JSON.stringify(declarationData),
    });
  },

  delete: async (id) => {
    return apiRequest(`/declarations/${id}`, {
      method: 'DELETE',
    });
  },

  getById: async (id) => {
    return apiRequest(`/declarations/${id}`);
  },
};

// Users API
export const usersAPI = {
  getAll: async (filters = {}) => {
    const queryParams = new URLSearchParams(filters).toString();
    const res = await apiRequest(`/users?${queryParams}`);
    if (res && res.success) return res;
    if (Array.isArray(res)) return { success: true, data: { users: res } };
    if (res && Array.isArray(res.users)) return { success: true, data: res };
    return { success: true, data: res };
  },

  getById: async (id) => {
    return apiRequest(`/users/${id}`);
  },

  update: async (id, userData) => {
    return apiRequest(`/users/${id}`, {
      method: 'PUT',
      body: JSON.stringify(userData),
    });
  },

  suspend: async (id) => {
    return apiRequest(`/users/${id}`, {
      method: 'DELETE',
    });
  },

  createUser: async (userData) => {
    return apiRequest('/admin/users', {
      method: 'POST',
      body: JSON.stringify(userData),
    });
  },

  getAdminUsers: async () => {
    return apiRequest('/admin/users');
  },

  updateAdminUser: async (id, userData) => {
    return apiRequest(`/admin/users/${id}`, {
      method: 'PUT',
      body: JSON.stringify(userData),
    });
  },

  toggleUserStatus: async (id, adminMessage = '') => {
    return apiRequest(`/admin/users/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ adminMessage }),
    });
  },

  deleteAdminUser: async (id) => {
    return apiRequest(`/admin/users/${id}`, {
      method: 'DELETE',
    });
  },

  resetAdminUserPassword: async (id) => {
    return apiRequest(`/admin/users/${id}/reset-password`, {
      method: 'POST',
    });
  },

  sendAdminResetLink: async (id, note = '') => {
    const query = note ? `?note=${encodeURIComponent(note)}` : '';
    return apiRequest(`/password-reset/admin/send-link/${id}${query}`, {
      method: 'POST',
    });
  },

  getAuditLogs: async (page = 1, limit = 50) => {
    return apiRequest(`/users/audit-logs?page=${page}&limit=${limit}`);
  },
};

// Analytics API
export const analyticsAPI = {
  getOverview: async () => {
    return apiRequest('/analytics/overview');
  },
};

// Reports API
export const reportsAPI = {
  getCatalog: async () => {
    return apiRequest('/reports/catalog');
  },

  generate: async (type, startDate, endDate) => {
    const params = new URLSearchParams({
      type,
      startDate,
      endDate,
    });
    return apiRequest(`/reports/generate?${params.toString()}`);
  },

  getTaxSummary: async (filters = {}) => {
    const queryParams = new URLSearchParams(filters).toString();
    return apiRequest(`/reports/tax-summary?${queryParams}`);
  },

  getTaxSummaryReport: async (period = 'month', format = 'json') => {
    return apiRequest(`/reports/tax-summary?period=${encodeURIComponent(period)}&format=${encodeURIComponent(format)}`);
  },

  getComplianceReport: async (period = 'month', format = 'json') => {
    return apiRequest(`/reports/compliance-report?period=${encodeURIComponent(period)}&format=${encodeURIComponent(format)}`);
  },
};

export const kpisAPI = {
  getAll: async () => {
    const res = await apiRequest('/kpis');
    if (res?.success && Array.isArray(res.data)) {
      return res;
    }
    if (Array.isArray(res)) {
      return { success: true, data: res };
    }
    if (Array.isArray(res?.data)) {
      return { success: true, data: res.data };
    }
    return { success: true, data: [] };
  },

  create: async (kpiData) => {
    return apiRequest('/kpis', {
      method: 'POST',
      body: JSON.stringify(kpiData),
    });
  },

  update: async (id, kpiData) => {
    return apiRequest(`/kpis/${id}`, {
      method: 'PUT',
      body: JSON.stringify(kpiData),
    });
  },

  delete: async (id) => {
    return apiRequest(`/kpis/${id}`, {
      method: 'DELETE',
    });
  },
};

export const publicationsAPI = {
  getOverview: async (limit = 6) => {
    return apiRequest(`/admin/publications/overview?limit=${limit}`);
  },
  setPaidPublished: async (id, published) => {
    return apiRequest(`/admin/publications/paid/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ published }),
    });
  },
  setLatePublished: async (id, published) => {
    return apiRequest(`/admin/publications/late/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ published }),
    });
  },
  setAuditPublished: async (id, published) => {
    return apiRequest(`/admin/publications/audit/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ published }),
    });
  },
};

export const taxpayersAPI = {
  getAll: async (query = '') => {
    const params = query ? `?query=${encodeURIComponent(query)}` : '';
    return apiRequest(`/admin/taxpayers${params}`);
  },

  getById: async (taxpayerId) => {
    return apiRequest(`/admin/taxpayers/${encodeURIComponent(taxpayerId)}`);
  },
};

export const passwordResetAPI = {
  requestReset: async (email) => {
    return apiRequest('/password-reset/request', {
      method: 'POST',
      body: JSON.stringify({ email }),
    });
  },

  confirmReset: async (token, newPassword) => {
    return apiRequest('/password-reset/confirm', {
      method: 'POST',
      body: JSON.stringify({ token, newPassword }),
    });
  },
};

export const messagesAPI = {
  getContacts: async () => {
    return apiRequest('/messages/contacts');
  },

  getInbox: async () => {
    return apiRequest('/messages/inbox');
  },

  getSent: async () => {
    return apiRequest('/messages/sent');
  },

  getAll: async () => {
    return apiRequest('/messages/all');
  },

  getThread: async (userId) => {
    return apiRequest(`/messages/thread/${userId}`);
  },

  getUnreadCount: async () => {
    return apiRequest('/messages/unread-count');
  },

  sendMessage: async ({ recipientId, subject, content }) => {
    return apiRequest('/messages', {
      method: 'POST',
      body: JSON.stringify({ recipientId, subject, content }),
    });
  },

  markRead: async (id) => {
    return apiRequest(`/messages/${id}/read`, {
      method: 'PATCH',
    });
  },
};

export default {
  authAPI,
  dashboardAPI,
  taxesAPI,
  declarationsAPI,
  usersAPI,
  analyticsAPI,
  reportsAPI,
  kpisAPI,
  publicationsAPI,
  taxpayersAPI,
  passwordResetAPI,
  messagesAPI,
};
