import { api, baseURL } from './client.js';

const query = (params) => {
  if (!params) return {};
  return Object.fromEntries(
    Object.entries(params).filter(([, value]) => value !== undefined && value !== null && value !== ''),
  );
};

export const authApi = {
  me: async () => (await api.get('/auth/me')).data.user,
  login: async (values) => (await api.post('/auth/login', values)).data.user,
  register: async (values) => (await api.post('/auth/register', values)).data.user,
  logout: async () => (await api.post('/auth/logout')).data,
  forgotPassword: async (values) => (await api.post('/auth/forgot-password', values)).data,
  resetPassword: async (values) => (await api.post('/auth/reset-password', values)).data,
  verifyEmail: async (values) => (await api.post('/auth/verify-email', values)).data,
};

export const accountApi = {
  profile: async (values) => (await api.patch('/account/profile', values)).data,
  changePassword: async (values) => (await api.post('/account/change-password', values)).data,
  resendVerification: async () => (await api.post('/account/resend-verification')).data,
  sessions: async () => (await api.get('/account/sessions')).data,
  revokeSession: async (id) => (await api.delete(`/account/sessions/${id}`)).data,
  revokeOtherSessions: async () => (await api.delete('/account/sessions/others')).data,
  audit: async (params) => (await api.get('/audit', { params: query(params) })).data,
};

export const hmsApi = {
  hotels: async (params) => (await api.get('/hms/hotels', { params: query(params) })).data,
  roomTypes: async (params) => (await api.get('/hms/room-types', { params: query(params) })).data,
  availability: async (params) => (await api.get('/hms/availability', { params: query(params) })).data,
  reservations: async (params) => (await api.get('/hms/reservations', { params: query(params) })).data,
  createReservation: async (values) => (await api.post('/hms/reservations', values)).data,
  reservation: async (id) => (await api.get(`/hms/reservations/${id}`)).data,
  guests: async (params) => (await api.get('/hms/guests', { params: query(params) })).data,
  createGuest: async (values) => (await api.post('/hms/guests', values)).data,
  stays: async (params) => (await api.get('/hms/stays', { params: query(params) })).data,
  stay: async (id) => (await api.get(`/hms/stays/${id}`)).data,
  bill: async (id) => (await api.get(`/hms/stays/${id}/bill`)).data,
  emailInvoice: async (id) => (await api.post(`/hms/stays/${id}/invoice/email`, {})).data,
  services: async (params) => (await api.get('/hms/services', { params: query(params) })).data,
  serviceRequests: async (params) => (await api.get('/hms/service-requests', { params: query(params) })).data,
  createServiceRequest: async (values) => (await api.post('/hms/service-requests', values)).data,
  feedback: async (params) => (await api.get('/hms/feedback', { params: query(params) })).data,
  policies: async (params) => (await api.get('/hms/policies', { params: query(params) })).data,
};

export const publicApi = {
  hotels: async (params) => (await api.get('/public/hotels', { params: query(params) })).data,
  roomTypes: async (params) => (await api.get('/public/room-types', { params: query(params) })).data,
  services: async (params) => (await api.get('/public/services', { params: query(params) })).data,
  content: async (kind, params) => (await api.get(`/public/content/${kind}`, { params: query(params) })).data,
  testimonials: async (params) => (await api.get('/public/testimonials', { params: query(params) })).data,
  inquiry: async (values) => (await api.post('/public/inquiries', values)).data,
  chat: async (values) => (await api.post('/public/chat', values)).data,
};

export const catalogApi = {
  categories: async (params) => (await api.get('/categories', { params: query(params) })).data,
  media: async (params) => (await api.get('/media', { params: query(params) })).data,
  mediaFileUrl: (id) => `${baseURL}/media/${id}/file`,
};

export const adminApi = {
  users: async (params) => (await api.get('/users', { params: query(params) })).data,
  dashboard: async (params) => (await api.get('/admin/dashboard', { params: query(params) })).data,
  audit: async (params) => (await api.get('/audit', { params: query(params) })).data,
  siteContent: async (params) => (await api.get('/site-content', { params: query(params) })).data,
  createSiteContent: async (values) => (await api.post('/site-content', values)).data,
  updateSiteContent: async ({ id, values }) => (await api.put(`/site-content/${id}`, values)).data,
  deleteSiteContent: async (id) => (await api.delete(`/site-content/${id}`)).data,
  siteInquiries: async (params) => (await api.get('/site-inquiries', { params: query(params) })).data,
  updateInquiryStatus: async ({ id, status }) => (await api.patch(`/site-inquiries/${id}/status`, { status })).data,
};
