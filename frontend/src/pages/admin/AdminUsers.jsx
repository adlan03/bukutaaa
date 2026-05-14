import React, { useState, useEffect } from 'react';
import { adminService } from '../../services/adminService';
import Typography from '../../components/atoms/Typography';
import Badge from '../../components/atoms/Badge';
import Button from '../../components/atoms/Button';
import Spinner from '../../components/atoms/Spinner';
import { CheckCircle, XCircle, Trash2, Ban, Eye, X, ImageOff } from 'lucide-react';
import './AdminPages.css';

// ─── Image Preview Modal ─────────────────────────────────
const ImageModal = ({ src, title, onClose }) => {
  if (!src) return null;
  return (
    <div className="img-modal-overlay" onClick={onClose}>
      <div className="img-modal-box" onClick={e => e.stopPropagation()}>
        <div className="img-modal-header">
          <span className="img-modal-title">{title}</span>
          <button className="img-modal-close" onClick={onClose}><X size={20} /></button>
        </div>
        <div className="img-modal-body">
          <img src={src} alt={title} className="img-modal-image" />
        </div>
      </div>
    </div>
  );
};

// ─── Dokumen Cell ─────────────────────────────────────────
const DokumenCell = ({ user, onPreview }) => {
  const hasKtm = !!user.ktm_url;
  const hasSelfie = !!user.selfie_ktm_url;

  if (!hasKtm && !hasSelfie) {
    return (
      <div className="doc-empty">
        <ImageOff size={14} />
        <span>Belum upload</span>
      </div>
    );
  }

  return (
    <div className="doc-buttons">
      {hasKtm ? (
        <button
          className="doc-btn doc-btn--ktm"
          onClick={() => onPreview(user.ktm_url, `KTM — ${user.name}`)}
          title="Lihat KTM"
        >
          <Eye size={13} /> KTM
        </button>
      ) : (
        <span className="doc-missing">KTM kosong</span>
      )}
      {hasSelfie ? (
        <button
          className="doc-btn doc-btn--selfie"
          onClick={() => onPreview(user.selfie_ktm_url, `Selfie — ${user.name}`)}
          title="Lihat Selfie"
        >
          <Eye size={13} /> Selfie
        </button>
      ) : (
        <span className="doc-missing">Selfie kosong</span>
      )}
    </div>
  );
};

// ─── Main Component ───────────────────────────────────────
const AdminUsers = () => {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);
  const [preview, setPreview] = useState(null); // { src, title }

  const fetchUsers = async () => {
    try {
      setLoading(true);
      const res = await adminService.getUsers({ limit: 50 });
      if (res.success) setUsers(res.data);
    } catch (err) {
      setError('Gagal memuat data user');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  const handleVerify = async (id) => {
    if (!window.confirm('Verifikasi KTM user ini?')) return;
    try {
      await adminService.verifyUserKtm(id);
      fetchUsers();
    } catch (err) {
      alert('Gagal memverifikasi user');
    }
  };

  const handleBan = async (id, isBanned) => {
    if (!window.confirm(`Yakin ingin ${isBanned ? 'mengaktifkan' : 'memblokir'} user ini?`)) return;
    try {
      await adminService.banUser(id);
      fetchUsers();
    } catch (err) {
      alert('Gagal mengupdate status user');
    }
  };

  const handleDeleteClick = (id) => {
    if (confirmDeleteId === id) {
      handleDeleteConfirm(id);
      setConfirmDeleteId(null);
    } else {
      setConfirmDeleteId(id);
      setTimeout(() => setConfirmDeleteId(null), 3000);
    }
  };

  const handleDeleteConfirm = async (id) => {
    try {
      await adminService.deleteUser(id);
      fetchUsers();
    } catch (err) {
      alert(err.response?.data?.message || 'Gagal menghapus user');
    }
  };

  if (loading) return <Spinner size="lg" className="mt-8" />;
  if (error) return <Typography color="danger">{error}</Typography>;

  return (
    <div className="admin-page-container">
      {/* Image Preview Modal */}
      {preview && (
        <ImageModal
          src={preview.src}
          title={preview.title}
          onClose={() => setPreview(null)}
        />
      )}

      <div className="admin-header">
        <div>
          <Typography variant="h4" weight="bold">Manajemen User</Typography>
          <Typography variant="small" color="muted">Kelola akun, verifikasi KTM, dan blokir pengguna bermasalah.</Typography>
        </div>
      </div>

      <div className="admin-table-card">
        <div className="admin-table-responsive">
          <table className="admin-table">
            <thead>
              <tr>
                <th>User</th>
                <th>Role</th>
                <th>Dokumen</th>
                <th>Status</th>
                <th>Aksi</th>
              </tr>
            </thead>
            <tbody>
              {users.map(user => (
                <tr key={user.id}>
                  <td>
                    <div className="admin-user-cell">
                      <img
                        src={user.avatar || `https://ui-avatars.com/api/?name=${encodeURIComponent(user.name)}&background=1877F2&color=fff`}
                        alt={user.name}
                        className="admin-user-avatar"
                      />
                      <div className="admin-user-details">
                        <span className="admin-user-name">{user.name}</span>
                        <span className="admin-user-email">{user.email}</span>
                        {user.nim && (
                          <span className="admin-user-nim">NIM: {user.nim} · {user.university}</span>
                        )}
                      </div>
                    </div>
                  </td>
                  <td>
                    <span className="capitalize">{user.role}</span>
                  </td>
                  <td>
                    <DokumenCell
                      user={user}
                      onPreview={(src, title) => setPreview({ src, title })}
                    />
                  </td>
                  <td>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem', alignItems: 'flex-start' }}>
                      <Badge variant={user.is_verified ? 'success' : 'warning'}>
                        {user.is_verified ? 'Terverifikasi' : 'Menunggu KTM'}
                      </Badge>
                      {!user.is_active && (
                        <Badge variant="danger">Diblokir</Badge>
                      )}
                    </div>
                  </td>
                  <td>
                    <div className="admin-action-buttons">
                      {!user.is_verified && user.ktm_url && (
                        <Button variant="success" size="sm" onClick={() => handleVerify(user.id)} title="Verifikasi KTM">
                          <CheckCircle size={14} /> Verifikasi
                        </Button>
                      )}
                      {user.role !== 'admin' && (
                        <Button
                          variant={user.is_active ? 'warning' : 'success'}
                          size="sm"
                          onClick={() => handleBan(user.id, !user.is_active)}
                        >
                          {user.is_active ? <Ban size={14} /> : <CheckCircle size={14} />}
                          {user.is_active ? 'Blokir' : 'Aktifkan'}
                        </Button>
                      )}
                      {user.role !== 'admin' && (
                        <Button
                          variant={confirmDeleteId === user.id ? "warning" : "danger"}
                          size="sm"
                          onClick={() => handleDeleteClick(user.id)}
                        >
                          <Trash2 size={14} /> {confirmDeleteId === user.id ? "Yakin?" : "Hapus"}
                        </Button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
              {users.length === 0 && (
                <tr>
                  <td colSpan="5" style={{ textAlign: 'center', padding: '2rem' }}>Tidak ada user.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default AdminUsers;
