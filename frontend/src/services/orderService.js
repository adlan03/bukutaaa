import api from './api';

export const orderService = {
  // Ambil semua pesanan (mendukung pagination dan filter status)
  getOrders: async (params = {}) => {
    const response = await api.get('/orders', { params });
    return response.data;
  },

  // Ambil detail pesanan berdasarkan ID
  getOrderById: async (id) => {
    const response = await api.get(`/orders/${id}`);
    return response.data;
  },

  // Buat pesanan baru (checkout)
  createOrder: async (data) => {
    const response = await api.post('/orders', data);
    return response.data;
  },

  // Update status pengiriman / pembayaran pesanan (Seller/Admin)
  updateOrderStatus: async (id, statusData) => {
    const response = await api.put(`/orders/${id}/status`, statusData);
    return response.data;
  },

  // Batalkan pesanan (Buyer/Admin)
  cancelOrder: async (id) => {
    const response = await api.put(`/orders/${id}/cancel`);
    return response.data;
  }
};
