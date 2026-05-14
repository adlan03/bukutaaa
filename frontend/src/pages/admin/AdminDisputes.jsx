import React, { useState, useEffect } from 'react';
import { adminService } from '../../services/adminService';
import Typography from '../../components/atoms/Typography';
import Badge from '../../components/atoms/Badge';
import Button from '../../components/atoms/Button';
import Spinner from '../../components/atoms/Spinner';
import { ShieldAlert, CheckCircle, RefreshCw } from 'lucide-react';
import './AdminPages.css';

const AdminDisputes = () => {
  const [disputes, setDisputes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchDisputes = async () => {
    try {
      setLoading(true);
      const res = await adminService.getDisputes();
      if (res.success) setDisputes(res.data);
    } catch (err) {
      setError('Gagal memuat data dispute');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDisputes();
  }, []);

  const handleMarkReview = async (id) => {
    try {
      await adminService.markDisputeReview(id);
      fetchDisputes();
    } catch (err) {
      alert('Gagal menandai dispute');
    }
  };

  const handleResolve = async (id, decision) => {
    const notes = window.prompt(`Masukkan catatan admin untuk keputusan ${decision.toUpperCase()}:`);
    if (notes === null) return;
    try {
      await adminService.resolveDispute(id, { decision, admin_notes: notes });
      fetchDisputes();
    } catch (err) {
      alert(err.response?.data?.message || 'Gagal menyelesaikan dispute');
    }
  };

  const formatCurrency = (val) =>
    new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(val);

  if (loading) return <Spinner size="lg" className="mt-8" />;
  if (error) return <Typography color="danger">{error}</Typography>;

  return (
    <div className="admin-page-container">
      <div className="admin-header">
        <div>
          <Typography variant="h4" weight="bold">Dispute & Komplain</Typography>
          <Typography variant="small" color="muted">Tengahi masalah antara pembeli dan penjual.</Typography>
        </div>
      </div>

      <div className="admin-table-card">
        <div className="admin-table-responsive">
          <table className="admin-table">
            <thead>
              <tr>
                <th>ID Order</th>
                <th>Masalah</th>
                <th>Pihak Terkait</th>
                <th>Status</th>
                <th>Aksi</th>
              </tr>
            </thead>
            <tbody>
              {disputes.map(dis => (
                <tr key={dis.id}>
                  <td>
                    <span style={{ fontWeight: 600 }}>#{dis.order_id}</span>
                    <br/>
                    <span style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)' }}>
                      {new Date(dis.created_at).toLocaleDateString('id-ID')}
                    </span>
                  </td>
                  <td>
                    <span style={{ fontWeight: 500 }}>{dis.reason}</span>
                    <p style={{ fontSize: '0.8125rem', marginTop: '0.25rem', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                      {dis.description}
                    </p>
                  </td>
                  <td style={{ fontSize: '0.8125rem' }}>
                    <div><span style={{ color: 'var(--color-text-muted)' }}>Pembeli:</span> {dis.buyer_name}</div>
                    <div><span style={{ color: 'var(--color-text-muted)' }}>Penjual:</span> {dis.seller_name}</div>
                  </td>
                  <td>
                    <Badge variant={
                      dis.status === 'open' ? 'danger' : 
                      dis.status === 'under_review' ? 'warning' : 'success'
                    }>
                      {dis.status === 'open' ? 'Baru' : 
                       dis.status === 'under_review' ? 'Direview' : 'Selesai'}
                    </Badge>
                  </td>
                  <td>
                    <div className="admin-action-buttons">
                      {dis.status === 'open' && (
                        <Button variant="warning" size="sm" onClick={() => handleMarkReview(dis.id)}>
                          <ShieldAlert size={14} /> Tinjau
                        </Button>
                      )}
                      {dis.status === 'under_review' && (
                        <>
                          <Button variant="danger" size="sm" onClick={() => handleResolve(dis.id, 'refund')} title="Kembalikan dana ke pembeli">
                            <RefreshCw size={14} /> Refund
                          </Button>
                          <Button variant="success" size="sm" onClick={() => handleResolve(dis.id, 'release')} title="Teruskan dana ke penjual">
                            <CheckCircle size={14} /> Release
                          </Button>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
              {disputes.length === 0 && (
                <tr>
                  <td colSpan="5" style={{ textAlign: 'center', padding: '2rem' }}>Tidak ada komplain aktif.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default AdminDisputes;
