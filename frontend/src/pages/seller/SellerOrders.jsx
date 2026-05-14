import React, { useState, useEffect } from 'react';
import { orderService } from '../../services/orderService';
import Typography from '../../components/atoms/Typography';
import Badge from '../../components/atoms/Badge';
import Button from '../../components/atoms/Button';
import Spinner from '../../components/atoms/Spinner';
import { Package, Truck, CheckCircle, XCircle } from 'lucide-react';
import '../admin/AdminPages.css';

const SellerOrders = () => {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchOrders = async () => {
    try {
      setLoading(true);
      const res = await orderService.getOrders({ limit: 50 });
      if (res.success) {
        setOrders(res.data);
      } else {
        setError(res.message);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Gagal memuat pesanan');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOrders();
  }, []);

  const handleUpdateStatus = async (id, newStatus) => {
    try {
      const res = await orderService.updateOrderStatus(id, { delivery_status: newStatus });
      if (res.success) {
        setOrders(orders.map(o => o.id === id ? { ...o, delivery_status: newStatus } : o));
      } else {
        alert(res.message || 'Gagal mengubah status');
      }
    } catch (err) {
      alert(err.response?.data?.message || 'Terjadi kesalahan saat mengubah status');
    }
  };

  if (loading) {
    return (
      <div className="admin-loading">
        <Spinner size="lg" color="primary" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="admin-error">
        <Typography color="error">{error}</Typography>
        <Button onClick={fetchOrders} variant="outline" className="mt-4">Coba Lagi</Button>
      </div>
    );
  }

  const getStatusBadge = (status) => {
    switch(status) {
      case 'pending': return <Badge variant="warning">Menunggu Diproses</Badge>;
      case 'processing': return <Badge variant="info">Sedang Diproses</Badge>;
      case 'shipped': return <Badge variant="primary">Dikirim</Badge>;
      case 'delivered': return <Badge variant="success">Selesai</Badge>;
      case 'cancelled': return <Badge variant="error">Dibatalkan</Badge>;
      default: return <Badge>{status}</Badge>;
    }
  };

  return (
    <div className="admin-page">
      <div className="admin-page-header">
        <div>
          <Typography variant="h3" weight="bold">Pesanan Masuk</Typography>
          <Typography variant="body" color="muted">Kelola pesanan dari pembeli</Typography>
        </div>
      </div>

      <div className="admin-card">
        {orders.length === 0 ? (
          <div className="admin-empty">
            <Package size={48} color="var(--color-surface-400)" />
            <Typography variant="h5" className="mt-4">Belum ada pesanan</Typography>
            <Typography color="muted">Belum ada pembeli yang memesan buku Anda.</Typography>
          </div>
        ) : (
          <div className="admin-table-container">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Order ID</th>
                  <th>Pembeli</th>
                  <th>Item yang Dipesan</th>
                  <th>Total & Pembayaran</th>
                  <th>Status Pengiriman</th>
                  <th>Aksi</th>
                </tr>
              </thead>
              <tbody>
                {orders.map(order => {
                  // Karena ini seller dashboard, kita bisa menampilkan semua item yang diorder,
                  // atau hanya item milik seller. Query backend sudah memfilter order yang berisi
                  // minimal 1 item milik seller. Untuk sederhana, kita tampilkan semua item dalam order tersebut.
                  return (
                    <tr key={order.id}>
                      <td>
                        <Typography variant="small" weight="bold">ORD-{order.id}</Typography>
                        <Typography variant="xs" color="muted">
                          {new Date(order.created_at).toLocaleDateString('id-ID')}
                        </Typography>
                      </td>
                      <td>
                        <Typography variant="small" weight="bold">{order.buyer_name}</Typography>
                        <Typography variant="xs" color="muted">{order.buyer_email}</Typography>
                      </td>
                      <td>
                        <ul style={{ margin: 0, paddingLeft: '1rem', fontSize: '0.875rem' }}>
                          {order.items?.map((item, idx) => (
                            <li key={idx}>
                              {item.title} ({item.quantity}x)
                            </li>
                          ))}
                        </ul>
                      </td>
                      <td>
                        <div>
                          <Typography variant="small" weight="bold">
                            Rp {parseInt(order.total_amount).toLocaleString('id-ID')}
                          </Typography>
                          <Badge variant={order.payment_status === 'paid' ? 'success' : order.payment_status === 'pending' ? 'warning' : 'error'}>
                            {order.payment_status?.toUpperCase()}
                          </Badge>
                        </div>
                      </td>
                      <td>
                        {getStatusBadge(order.delivery_status)}
                      </td>
                      <td>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                          {order.delivery_status === 'pending' && order.payment_status === 'paid' && (
                            <Button size="sm" variant="primary" onClick={() => handleUpdateStatus(order.id, 'processing')}>
                              <Package size={14} style={{ marginRight: '4px' }} /> Proses
                            </Button>
                          )}
                          {order.delivery_status === 'processing' && (
                            <Button size="sm" variant="info" onClick={() => handleUpdateStatus(order.id, 'shipped')}>
                              <Truck size={14} style={{ marginRight: '4px' }} /> Kirim
                            </Button>
                          )}
                          {/* Seller tidak bisa set delivered, hanya pembeli yang bisa set delivered */}
                          <Typography variant="xs" color="muted" style={{ textAlign: 'center' }}>
                            {order.delivery_status === 'shipped' && 'Menunggu Konfirmasi Pembeli'}
                            {order.delivery_status === 'delivered' && 'Selesai'}
                            {order.delivery_status === 'cancelled' && 'Batal'}
                            {order.delivery_status === 'pending' && order.payment_status !== 'paid' && 'Menunggu Pembayaran'}
                          </Typography>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

export default SellerOrders;
