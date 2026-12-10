const API_BASE = import.meta.env.VITE_API_URL || '/api';

/**
 * Core HTTP helper wrapping Fetch API with HTTP-only cookie credentials
 * and normalized error handling.
 */
async function request(path, options = {}) {
  const isFormData = typeof FormData !== 'undefined' && options.body instanceof FormData;
  const config = {
    credentials: 'include',
    headers: {
      ...(isFormData ? {} : { 'Content-Type': 'application/json' }),
      ...(options.headers || {}),
    },
    ...options,
  };

  if (config.body && typeof config.body !== 'string' && !isFormData) {
    config.body = JSON.stringify(config.body);
  }

  const response = await fetch(`${API_BASE}${path}`, config);

  if (response.status === 204) {
    return { success: true, data: null };
  }

  let payload;
  try {
    payload = await response.json();
  } catch {
    payload = { success: false, message: 'Invalid server response.' };
  }

  if (!response.ok) {
    const err = new Error(payload.message || `Request failed (${response.status})`);
    err.status = response.status;
    err.errors = payload.errors || [];
    throw err;
  }

  return payload;
}

const buildQueryString = (params = {}) => {
  const qs = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') {
      qs.set(key, String(value));
    }
  });
  const str = qs.toString();
  return str ? `?${str}` : '';
};

export const authService = {
  register: (data) => request('/auth/register', { method: 'POST', body: data }),
  login: (data) => request('/auth/login', { method: 'POST', body: data }),
  logout: () => request('/auth/logout', { method: 'POST' }),
  me: () => request('/auth/me'),
  updateAccount: (data) => request('/auth/account', { method: 'PUT', body: data }),
  changePassword: (data) => request('/auth/password', { method: 'PUT', body: data }),
};

export const opportunityService = {
  list: (params) => request(`/opportunities${buildQueryString(params)}`),
  featured: () => request('/opportunities/featured'),
  stats: () => request('/opportunities/stats'),
  categories: () => request('/categories'),
  getById: (id) => request(`/opportunities/${id}`),
  create: (data) => request('/opportunities', { method: 'POST', body: data }),
  update: (id, data) => request(`/opportunities/${id}`, { method: 'PUT', body: data }),
  remove: (id) => request(`/opportunities/${id}`, { method: 'DELETE' }),
};

export const userService = {
  getProfile: () => request('/users/profile'),
  updateProfile: (data) => request('/users/profile', { method: 'PUT', body: data }),
  getRecommendations: () => request('/users/recommendations'),
};

export const savedService = {
  list: (folderTag) => request(`/saved-opportunities${buildQueryString({ folder_tag: folderTag })}`),
  save: (opportunity_id, folder_tag = 'General') =>
    request('/saved-opportunities', { method: 'POST', body: { opportunity_id, folder_tag } }),
  remove: (opportunityId) => request(`/saved-opportunities/${opportunityId}`, { method: 'DELETE' }),
};

export const applicationService = {
  list: (status) => request(`/applications${buildQueryString({ status })}`),
  upsert: (data) => request('/applications', { method: 'POST', body: data }),
  update: (id, data) => request(`/applications/${id}`, { method: 'PUT', body: data }),
  remove: (id) => request(`/applications/${id}`, { method: 'DELETE' }),
  analytics: (range = '90d') => request(`/applications/analytics${buildQueryString({ range })}`),
};

export const submissionService = {
  suggestPublic: (data) => request('/submissions/suggest', { method: 'POST', body: data }),
  submit: (data) => request('/submissions', { method: 'POST', body: data }),
  mine: () => request('/submissions/mine'),
  updatePending: (id, data) => request(`/submissions/${id}`, { method: 'PUT', body: data }),
};

export const requestService = {
  create: (data) => request('/requests', { method: 'POST', body: data }),
  mine: () => request('/requests/mine'),
};

export const adminService = {
  overview: () => request('/admin/overview'),
  opportunities: (params) => request(`/admin/opportunities${buildQueryString(params)}`),
  bulkCreateOpportunities: (opportunities) =>
    request('/admin/opportunities/bulk', { method: 'POST', body: { opportunities } }),
  archiveExpired: () => request('/admin/opportunities/archive-expired', { method: 'POST' }),
  submissions: (params) => request(`/admin/submissions${buildQueryString(params)}`),
  approveSubmission: (id, body = {}) =>
    request(`/admin/submissions/${id}/approve`, { method: 'PUT', body }),
  rejectSubmission: (id, body) =>
    request(`/admin/submissions/${id}/reject`, { method: 'PUT', body }),
  bulkReviewSubmissions: (body) =>
    request('/admin/submissions/bulk-review', { method: 'POST', body }),
  users: (params) => request(`/admin/users${buildQueryString(params)}`),
  updateUser: (id, body) => request(`/admin/users/${id}`, { method: 'PUT', body }),
  deleteUser: (id, body) => request(`/admin/users/${id}`, { method: 'DELETE', body }),
  requests: (params) => request(`/admin/requests${buildQueryString(params)}`),
  updateRequestStatus: (id, body) => request(`/admin/requests/${id}`, { method: 'PUT', body }),
  decideRequest: (id, body) => request(`/admin/requests/${id}/decision`, { method: 'POST', body }),
  activityLogs: (params) => request(`/admin/activity-logs${buildQueryString(params)}`),
  categories: () => request('/admin/categories'),
  createCategory: (body) => request('/admin/categories', { method: 'POST', body }),
  updateCategory: (id, body) => request(`/admin/categories/${id}`, { method: 'PUT', body }),
  deleteCategory: (id) => request(`/admin/categories/${id}`, { method: 'DELETE' }),
  sources: () => request('/admin/sources'),
  createSource: (body) => request('/admin/sources', { method: 'POST', body }),
  updateSource: (id, body) => request(`/admin/sources/${id}`, { method: 'PUT', body }),
  deleteSource: (id) => request(`/admin/sources/${id}`, { method: 'DELETE' }),
  syncSources: (source_id) => request('/admin/sources/sync', { method: 'POST', body: { source_id } }),
};

export const notificationService = {
  list: (params) => request(`/notifications${buildQueryString(params)}`),
  markRead: (id) => request(`/notifications/${id}/read`, { method: 'PATCH' }),
  markAllRead: () => request('/notifications/read-all', { method: 'PATCH' }),
  remove: (id) => request(`/notifications/${id}`, { method: 'DELETE' }),
  triggerDeadlineCheck: () => request('/notifications/check-deadlines', { method: 'POST' }),
};

export const documentService = {
  list: () => request('/documents'),
  upload: (formData) => request('/documents', { method: 'POST', body: formData }),
  getFileUrl: (id, download = false) =>
    `${API_BASE}/documents/${id}/file${download ? '?download=1' : ''}`,
  remove: (id) => request(`/documents/${id}`, { method: 'DELETE' }),
};
