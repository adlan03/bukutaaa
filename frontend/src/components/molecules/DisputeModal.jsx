import React, { useState } from 'react';
import { X, AlertTriangle, Send } from 'lucide-react';
import { disputeService } from '../../services/disputeService';
import Button from '../atoms/Button';
import './DisputeModal.css';

const REASONS = [
  'Buku tidak sesuai deskripsi',
  'Buku tidak diterima',
  'Kondisi buku lebih buruk dari yang tercantum',
  'Buku salah dikirim',
  'Penjual tidak merespons',
  'Lainnya',
];

const DisputeModal = ({ order, onClose, onSuccess }) => {
  const [reason, setReason]         = useState('');
  const [description, setDescription] = useState('');
  const [loading, setLoading]       = useState(false);
  const [error, setError]           = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!reason) { setError('Pilih alasan komplain terlebih dahulu'); return; }
    setError('');
    setLoading(true);
    try {
      const res = await disputeService.reportDispute(order.id, reason, description);
      if (res.success) {
        onSuccess(order.id);
      } else {
        setError(res.message || 'Gagal mengajukan komplain');
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Terjadi kesalahan, coba lagi');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="dispute-overlay" onClick={onClose}>
      <div className="dispute-modal" onClick={e => e.stopPropagation()}>
        {/* Header */}
        <div className="dispute-modal-header">
          <div className="dispute-modal-title-row">
            <div className="dispute-modal-icon-wrap">
              <AlertTriangle size={20} color="#F59E0B" />
            </div>
            <div>
              <h3 className="dispute-modal-title">Ajukan Komplain</h3>
              <p className="dispute-modal-subtitle">Pesanan #{order.id}</p>
            </div>
          </div>
          <button className="dispute-modal-close" onClick={onClose} aria-label="Tutup">
            <X size={20} />
          </button>
        </div>

        {/* Info strip */}
        <div className="dispute-modal-info">
          <AlertTriangle size={14} />
          <span>
            Mengajukan komplain akan <strong>membekukan dana escrow</strong> hingga admin menyelesaikan
            tinjauan. Pastikan komplain Anda valid.
          </span>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="dispute-modal-form">
          <div className="dispute-form-group">
            <label className="dispute-label">Alasan Komplain <span>*</span></label>
            <div className="dispute-reason-grid">
              {REASONS.map(r => (
                <button
                  key={r}
                  type="button"
                  className={`dispute-reason-chip ${reason === r ? 'selected' : ''}`}
                  onClick={() => setReason(r)}
                >
                  {r}
                </button>
              ))}
            </div>
          </div>

          <div className="dispute-form-group">
            <label className="dispute-label" htmlFor="dispute-desc">
              Keterangan Tambahan
              <span className="dispute-label-optional">(opsional)</span>
            </label>
            <textarea
              id="dispute-desc"
              className="dispute-textarea"
              rows={4}
              value={description}
              onChange={e => setDescription(e.target.value)}
              placeholder="Jelaskan lebih detail situasi yang terjadi..."
              maxLength={1000}
            />
            <span className="dispute-char-count">{description.length}/1000</span>
          </div>

          {error && (
            <div className="dispute-error">
              <AlertTriangle size={14} />
              <span>{error}</span>
            </div>
          )}

          <div className="dispute-modal-footer">
            <Button type="button" variant="outline" onClick={onClose} disabled={loading}>
              Batal
            </Button>
            <Button
              type="submit"
              variant="warning"
              isLoading={loading}
              leftIcon={!loading && <Send size={15} />}
            >
              Kirim Komplain
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default DisputeModal;
