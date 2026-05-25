import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { api } from '../api/client';

export default function ClientDetail() {
  const { id } = useParams();
  const [client, setClient] = useState(null);
  const [txs, setTxs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [showContact, setShowContact] = useState(false);
  const [phone, setPhone] = useState('');

  useEffect(() => {
    Promise.all([
      api.getClient(id),
      api.getClientTransactions(id),
    ])
      .then(([cliente, transacciones]) => {
        setClient(cliente);
        setTxs(transacciones.sort((a, b) => {
          const aPend = !a.revisado || a.revisado === 'Pendiente' ? 0 : 1;
          const bPend = !b.revisado || b.revisado === 'Pendiente' ? 0 : 1;
          return aPend - bPend;
        }));
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [id]);

  const handleBlockToggle = async () => {
    setSaving(true);
    try {
      const updated = await api.updateClient(id, { bloqueado: !client.bloqueado });
      setClient(updated);
    } catch (err) {
      alert('Error: ' + err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleUpdateField = async (field, value) => {
    setSaving(true);
    try {
      const updated = await api.updateClient(id, { [field]: value });
      setClient(updated);
    } catch (err) {
      alert('Error: ' + err.message);
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <div className="loading">Cargando cliente...</div>;
  if (error) return <div className="alert alert-error">{error}</div>;
  if (!client) return null;

  const fraudCount = txs.filter((t) => t.es_fraude).length;
  const pendingCount = txs.filter((t) => t.revisar).length;
  const totalAmount = txs.reduce((s, t) => s + Number(t.importe), 0);

  return (
    <div className="page">
      <h1>Detalle del Cliente</h1>

      <div className="client-header">
        <div className="client-avatar">
          {client.nombre?.[0]}{client.apellido?.[0]}
        </div>
        <div className="client-info">
          <h2>{client.nombre} {client.apellido}</h2>
          <p className="mono">{client.email}</p>
          <p className="mono">DNI: {client.dni}</p>
        </div>
        <div className="client-status">
          {client.bloqueado ? (
            <span className="badge badge-danger">BLOQUEADO</span>
          ) : (
            <span className="badge badge-success">ACTIVO</span>
          )}
        </div>
      </div>

      <div className="stats-grid">
        <div className="stat-card total">
          <span className="stat-value">{txs.length}</span>
          <span className="stat-label">Transacciones</span>
        </div>
        <div className="stat-card fraud">
          <span className="stat-value">{fraudCount}</span>
          <span className="stat-label">Fraudes</span>
        </div>
        <div className="stat-card pending">
          <span className="stat-value">{pendingCount}</span>
          <span className="stat-label">Pendientes</span>
        </div>
        <div className="stat-card clean">
          <span className="stat-value">{totalAmount.toFixed(2)} €</span>
          <span className="stat-label">Volumen Total</span>
        </div>
      </div>

      <div className="tx-actions-bar">
        <button className="btn btn-lg" onClick={() => setShowContact(true)}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/></svg>
          Contactar Cliente
        </button>
        <button className="btn btn-lg" onClick={handleBlockToggle} disabled={saving}>
          {client.bloqueado ? 'Desbloquear Cliente' : 'Bloquear Cliente'}
        </button>
      </div>

      {showContact && (
        <div className="modal-overlay" onClick={() => setShowContact(false)}>
          <div className="modal-dialog" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Contactar Cliente</h3>
              <button className="modal-close" onClick={() => setShowContact(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <p className="text-muted" style={{ marginBottom: '1rem' }}>
                Cliente: {client.nombre} {client.apellido}
              </p>
              <div className="form-group" style={{ marginBottom: '1rem' }}>
                <label>Número de teléfono</label>
                <input
                  type="tel"
                  placeholder="+34 600 000 000"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                />
              </div>
              <div className="contact-options">
                <a
                  href={`tel:${phone}`}
                  className={`contact-btn ${!phone ? 'disabled' : ''}`}
                  onClick={(e) => !phone && e.preventDefault()}
                >
                  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/></svg>
                  Llamar
                </a>
                <a
                  href={`sms:${phone}`}
                  className={`contact-btn ${!phone ? 'disabled' : ''}`}
                  onClick={(e) => !phone && e.preventDefault()}
                >
                  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>
                  SMS
                </a>
                <a
                  href={`https://wa.me/${phone.replace(/[^0-9]/g, '')}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`contact-btn ${!phone ? 'disabled' : ''}`}
                  onClick={(e) => !phone && e.preventDefault()}
                >
                  <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 0 1-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 0 1-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 0 1 2.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0 0 12.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 0 0 5.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 0 0-3.48-8.413z"/></svg>
                  WhatsApp
                </a>
              </div>
            </div>
          </div>
        </div>
      )}

      <div className="detail-grid">
        <div className="detail-card">
          <h3>Información del Cliente</h3>
          <div className="detail-field">
            <span className="detail-label">ID Usuario</span>
            <span className="detail-value mono">{client.Clienteid}</span>
          </div>
          <div className="detail-field">
            <span className="detail-label">Nombre</span>
            <span className="detail-value">{client.nombre}</span>
          </div>
          <div className="detail-field">
            <span className="detail-label">Apellido</span>
            <span className="detail-value">{client.apellido}</span>
          </div>
          <div className="detail-field">
            <span className="detail-label">Email</span>
            <span className="detail-value">{client.email}</span>
          </div>
          <div className="detail-field">
            <span className="detail-label">Email Verificado</span>
            <span className="detail-value">{client.email_verificado ? 'Sí' : 'No'}</span>
          </div>
          <div className="detail-field">
            <span className="detail-label">DNI</span>
            <span className="detail-value">{client.dni}</span>
          </div>
        </div>

        <div className="detail-card">
          <h3>Seguridad y Cuenta</h3>
          <div className="detail-field">
            <span className="detail-label">Antigüedad Cuenta</span>
            <span className="detail-value">{client.dias_antiguedad_cuenta} días</span>
          </div>
          <div className="detail-field">
            <span className="detail-label">País Emisión</span>
            <span className="detail-value">{client.pais_emision}</span>
          </div>
          <div className="detail-field">
            <span className="detail-label">3D Secure</span>
            <span className="detail-value">{client.paso_3d_secure ? 'Sí' : 'No'}</span>
          </div>
          <div className="detail-field">
            <span className="detail-label">Intentos Fallidos</span>
            <span className="detail-value">{client.intentos}</span>
          </div>
          <div className="detail-field">
            <span className="detail-label">Bloqueado</span>
            <span className="detail-value">{client.bloqueado ? 'Sí' : 'No'}</span>
          </div>
          <div className="detail-field">
            <span className="detail-label">Última Actualización</span>
            <span className="detail-value">{client.ultima_actualizacion ? new Date(client.ultima_actualizacion).toLocaleString() : '-'}</span>
          </div>
        </div>
      </div>

      <div className="detail-card">
        <h3>Acciones del Analista</h3>
        <div className="action-buttons">

          <div className="form-group">
            <label>Verificar Email</label>
            <select
              value={client.email_verificado ? 'true' : 'false'}
              onChange={(e) => handleUpdateField('email_verificado', e.target.value === 'true')}
              disabled={saving}
            >
              <option value="true">Verificado</option>
              <option value="false">No verificado</option>
            </select>
          </div>

          <div className="form-group">
            <label>3D Secure</label>
            <select
              value={client.paso_3d_secure ? 'true' : 'false'}
              onChange={(e) => handleUpdateField('paso_3d_secure', e.target.value === 'true')}
              disabled={saving}
            >
              <option value="true">Aprobado</option>
              <option value="false">No aprobado</option>
            </select>
          </div>
        </div>
      </div>

      <div className="detail-card">
        <h3>Transacciones del Cliente ({txs.length})</h3>
        <div className="table-wrapper">
          <table className="table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Fecha</th>
                <th>Importe</th>
                <th>Categoría</th>
                <th>Fraude</th>
                <th>Score</th>
                <th>Revisado</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {txs.length === 0 ? (
                <tr><td colSpan={8} className="empty">Sin transacciones</td></tr>
              ) : txs.map((tx) => {
                const isPend = !tx.revisado || tx.revisado === 'Pendiente';
                return (
                <tr key={tx.id_transaccion} className={isPend ? 'row-pending' : ''}>
                  <td className="mono">{tx.id_transaccion?.slice(0, 8)}...</td>
                  <td>{tx.fecha ? new Date(tx.fecha).toLocaleString() : '-'}</td>
                  <td>{Number(tx.importe).toFixed(2)} €</td>
                  <td>{tx.categoria || '-'}</td>
                  <td>{tx.es_fraude ? <span className="badge badge-danger">Sí</span> : <span className="badge badge-success">No</span>}</td>
                  <td>{tx.f_score !== null ? `${(Number(tx.f_score) * 100).toFixed(1)}%` : '-'}</td>
                  <td><span className={`badge ${isPend ? 'badge-warning' : 'badge-info'}`}>{tx.revisado || 'Pendiente'}</span></td>
                  <td><Link to={`/transactions/${tx.id_transaccion}`} className="btn btn-sm">Detalle</Link></td>
                </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
