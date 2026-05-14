import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { orderService } from '../services/orderService';
import { payService } from '../services/payService';
import Typography from '../components/atoms/Typography';
import Badge from '../components/atoms/Badge';
import Button from '../components/atoms/Button';
import Spinner from '../components/atoms/Spinner';
import DisputeModal from '../components/molecules/DisputeModal';
import {
  ShoppingBag, Package, Clock, CheckCircle, Truck,
  XCircle, ChevronDown, ChevronUp, RefreshCw, ShieldAlert
} from 'lucide-react';
import './BuyerOrders.css';

const statusMap = {
  pending:    { label: 'Menunggu Pembayaran', variant: 'warning', icon: <Clock size={14}/> },
  processing: { label: 'Diproses',            variant: 'info',    icon: <Package size={14}/> },
  shipped:    { label: 'Dikirim',              variant: 'primary', icon: <Truck size={14}/> },
  delivered:  { label: 'Selesai',              variant: 'success', icon: <CheckCircle size={14}/> },
  cancelled:  { label: 'Dibatalkan',           variant: 'error',   icon: <XCircle size={14}/> },
};

const paymentMap = {
  pending: { label: 'Belum Bayar', variant: 'warning' },
  paid:    { label: 'Sudah Bayar', variant: 'success' },
  failed:  { label: 'Gagal',       variant: 'error' },
};

const BuyerOrders = () => {
  const [orders, setOrders]         = useState([]);
  const [loading, setLoading]       = useState(true);
  const [error, setError]           = useState(null);
  const [expanded, setExpanded]     = useState({});
  const [cancelling, setCancelling] = useState(null);
  const [disputeOrder, setDisputeOrder] = useState(null);   // order being disputed
  const [disputedIds, setDisputedIds]   = useState(new Set()); // orders already in dispute
  const [searchParams, setSearchParams] = useSearchParams();
  const [paymentSuccessOrder, setPaymentSuccessOrder] = useState(null);

  const fetchOrders = async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await orderService.getOrders({ limit: 50 });
      if (res.success) {
        setOrders(res.data);

        // Background sync for pending orders to cover missing webhooks/redirects
        const pendingOrders = res.data.filter(o => o.payment_status === 'pending' && o.pakasir_order_id);
        if (pendingOrders.length > 0) {
          Promise.allSettled(pendingOrders.map(o => payService.checkStatus(o.id)))
            .then(() => {
              // Re-fetch quietly to update the UI if any status changed
              orderService.getOrders({ limit: 50 }).then(r => {
                if (r.success) setOrders(r.data);
              });
            });
        }
      } else {
        setError(res.message || 'Gagal memuat pesanan');
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Gagal memuat pesanan');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchOrders(); }, []);

  useEffect(() => {
    const paymentRedirect = searchParams.get('payment_redirect');
    const redirectOrderId = searchParams.get('ref_id');

    if (paymentRedirect === 'true' && redirectOrderId) {
      setPaymentSuccessOrder(redirectOrderId);
      // Clean up the URL to prevent showing on refresh
      setSearchParams(new URLSearchParams());
      
      // Force sync the status with Pakasir just in case the webhook was delayed
      payService.checkStatus(redirectOrderId).then(() => {
        fetchOrders();
      }).catch(console.error);
    }
  }, [searchParams, setSearchParams]);

  const toggleExpand = (id) =>
    setExpanded(prev => ({ ...prev, [id]: !prev[id] }));

  const handleCancel = async (id) => {
    try {
      setCancelling(id);
      const res = await orderService.cancelOrder(id);
      if (res.success) {
        setOrders(prev =>
          prev.map(o => o.id === id
            ? { ...o, delivery_status: 'cancelled', payment_status: 'failed' }
            : o
          )
        );
      } else {
        alert(res.message || 'Gagal membatalkan pesanan');
      }
    } catch (err) {
      alert(err.response?.data?.message || 'Gagal membatalkan pesanan');
    } finally {
      setCancelling(null);
    }
  };

  const handleDisputeSuccess = (orderId) => {
    setDisputedIds(prev => new Set([...prev, orderId]));
    setDisputeOrder(null);
    alert('✅ Komplain berhasil dikirim. Admin akan meninjau dalam 1×24 jam.');
  };

  const fmt = (val) =>
    new Intl.NumberFormat('id-ID', {
      style: 'currency', currency: 'IDR', minimumFractionDigits: 0
    }).format(val || 0);

  if (loading) return (
    <div className="buyer-orders-loading">
      <Spinner size="lg" color="primary" />
      <p>Memuat pesanan...</p>
    </div>
  );

  if (error) return (
    <div className="buyer-orders-error">
      <XCircle size={48} color="#EF4444" />
      <Typography variant="h5" className="mt-4">{error}</Typography>
      <Button onClick={fetchOrders} variant="outline" className="mt-4" leftIcon={<RefreshCw size={16}/>}>
        Coba Lagi
      </Button>
    </div>
  );

  return (
    <div className="buyer-orders-page">
      {/* Dispute Modal */}
      {disputeOrder && (
        <DisputeModal
          order={disputeOrder}
          onClose={() => setDisputeOrder(null)}
          onSuccess={handleDisputeSuccess}
        />
      )}

      {/* Header */}
      {paymentSuccessOrder && (
        <div className="buyer-orders-success-banner">
          <CheckCircle size={24} />
          <div className="banner-text">
            <strong>Pembayaran Sedang Diproses!</strong>
            <p>Terima kasih. Kami sedang memverifikasi pembayaran Anda untuk Order #{paymentSuccessOrder}.</p>
          </div>
          <button className="close-banner-btn" onClick={() => setPaymentSuccessOrder(null)}>
            <XCircle size={18} />
          </button>
        </div>
      )}

      <div className="buyer-orders-header">
        <div>
          <Typography variant="h3" weight="bold">Pesanan Saya</Typography>
          <Typography variant="body" color="muted">
            Total {orders.length} pesanan
          </Typography>
        </div>
        <Button onClick={fetchOrders} variant="outline" size="sm" leftIcon={<RefreshCw size={15}/>}>
          Refresh
        </Button>
      </div>

      {/* Empty state */}
      {orders.length === 0 ? (
        <div className="buyer-orders-empty">
          <ShoppingBag size={64} color="var(--color-surface-300)" />
          <Typography variant="h5" className="mt-4">Belum ada pesanan</Typography>
          <Typography color="muted" className="mt-1">
            Yuk belanja buku pertamamu!
          </Typography>
          <a href="/" className="buyer-orders-shop-btn">
            Mulai Belanja
          </a>
        </div>
      ) : (
        <div className="buyer-orders-list">
          {orders.map(order => {
            const ds   = statusMap[order.delivery_status] || { label: order.delivery_status, variant: 'default' };
            const ps   = paymentMap[order.payment_status] || { label: order.payment_status, variant: 'default' };
            const open = expanded[order.id];
            const canCancel  = order.payment_status !== 'paid' && order.delivery_status !== 'cancelled';
            // Allow dispute when: paid + not cancelled + not already disputed
            const canDispute = order.payment_status === 'paid'
              && order.delivery_status !== 'cancelled'
              && !disputedIds.has(order.id);
            const hasDisputed = disputedIds.has(order.id);

            return (
              <div className="buyer-order-card" key={order.id}>
                {/* Card Header */}
                <div className="buyer-order-card-header">
                  <div className="buyer-order-meta">
                    <span className="buyer-order-id">#{order.id}</span>
                    <span className="buyer-order-date">
                      {new Date(order.created_at).toLocaleDateString('id-ID', {
                        day: 'numeric', month: 'long', year: 'numeric'
                      })}
                    </span>
                  </div>
                  <div className="buyer-order-badges">
                    <Badge variant={ds.variant}>
                      {ds.icon} {ds.label}
                    </Badge>
                    <Badge variant={ps.variant}>
                      {ps.label}
                    </Badge>
                    {hasDisputed && (
                      <Badge variant="warning">
                        <ShieldAlert size={12} /> Dalam Komplain
                      </Badge>
                    )}
                  </div>
                </div>

                {/* Items preview */}
                <div className="buyer-order-items-preview">
                  {order.items?.slice(0, 2).map((item, idx) => (
                    <div className="buyer-order-item-row" key={idx}>
                      {item.cover_url ? (
                        <img src={item.cover_url} alt={item.title} className="buyer-order-item-img" />
                      ) : (
                        <div className="buyer-order-item-img-placeholder">
                          <Package size={20} color="var(--color-surface-400)" />
                        </div>
                      )}
                      <div className="buyer-order-item-info">
                        <p className="buyer-order-item-title">{item.title}</p>
                        <p className="buyer-order-item-sub">{item.author} · {item.quantity}x · {fmt(item.price_at_purchase)}</p>
                      </div>
                    </div>
                  ))}
                  {(order.items?.length || 0) > 2 && !open && (
                    <p className="buyer-order-more">+{order.items.length - 2} item lainnya</p>
                  )}
                  {open && order.items?.slice(2).map((item, idx) => (
                    <div className="buyer-order-item-row" key={`extra-${idx}`}>
                      {item.cover_url ? (
                        <img src={item.cover_url} alt={item.title} className="buyer-order-item-img" />
                      ) : (
                        <div className="buyer-order-item-img-placeholder">
                          <Package size={20} color="var(--color-surface-400)" />
                        </div>
                      )}
                      <div className="buyer-order-item-info">
                        <p className="buyer-order-item-title">{item.title}</p>
                        <p className="buyer-order-item-sub">{item.author} · {item.quantity}x · {fmt(item.price_at_purchase)}</p>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Detail expand */}
                {open && (
                  <div className="buyer-order-detail">
                    <div className="buyer-order-detail-row">
                      <span>Alamat Pengiriman</span>
                      <span>{order.shipping_address || '-'}</span>
                    </div>
                    {order.notes && (
                      <div className="buyer-order-detail-row">
                        <span>Catatan</span>
                        <span>{order.notes}</span>
                      </div>
                    )}
                    {/* Seller WhatsApp per item */}
                    {order.items?.some(i => i.seller_whatsapp) && (
                      <div className="buyer-order-detail-row" style={{ alignItems: 'flex-start' }}>
                        <span>Hubungi Penjual</span>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                          {order.items.filter(i => i.seller_whatsapp).map((item, idx) => (
                            <a
                              key={idx}
                              href={item.seller_whatsapp}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="buyer-order-wa-btn"
                            >
                              💬 WhatsApp {item.seller_name}
                            </a>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Dispute info banner if already disputed */}
                    {hasDisputed && (
                      <div className="buyer-order-dispute-banner">
                        <ShieldAlert size={16} />
                        <span>Komplain sedang ditinjau oleh admin. Kami akan menghubungi Anda jika ada perkembangan.</span>
                      </div>
                    )}
                  </div>
                )}

                {/* Card Footer */}
                <div className="buyer-order-card-footer">
                  <div className="buyer-order-total">
                    <span>Total</span>
                    <strong>{fmt(order.total_amount)}</strong>
                  </div>
                  <div className="buyer-order-actions">
                    <button
                      className="buyer-order-toggle-btn"
                      onClick={() => toggleExpand(order.id)}
                    >
                      {open ? <><ChevronUp size={15}/> Sembunyikan</> : <><ChevronDown size={15}/> Lihat Detail</>}
                    </button>
                    {canCancel && (
                      <Button
                        size="sm"
                        variant="danger"
                        isLoading={cancelling === order.id}
                        onClick={() => handleCancel(order.id)}
                      >
                        Batalkan
                      </Button>
                    )}
                    {canDispute && (
                      <Button
                        size="sm"
                        variant="warning"
                        leftIcon={<ShieldAlert size={14} />}
                        onClick={() => setDisputeOrder(order)}
                      >
                        Komplain
                      </Button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default BuyerOrders;
