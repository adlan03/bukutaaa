import api from './api';

export const disputeService = {
  /** POST /api/dispute/report — buyer submits a complaint */
  reportDispute: async (order_id, reason, description = '') => {
    const response = await api.post('/dispute/report', { order_id, reason, description });
    return response.data;
  },

  /** GET /api/dispute/:id — get a single dispute detail */
  getDispute: async (id) => {
    const response = await api.get(`/dispute/${id}`);
    return response.data;
  },

  /** GET /api/dispute/list — buyer's own disputes (admin-gated on backend, so used only by admin) */
  getMyDisputes: async () => {
    const response = await api.get('/dispute/list');
    return response.data;
  },
};
