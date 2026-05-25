import { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { api } from '../api/client';

function ScoreMeter({ score }) {
  const pct = score !== null ? Math.min(Number(score) * 100, 100) : 0;
  const color = pct >= 70 ? 'var(--danger)' : pct >= 30 ? 'var(--warning)' : 'var(--success)';
  return (
    <div className="score-meter">
      <div className="score-ring">
        <svg viewBox="0 0 120 120">
          <circle cx="60" cy="60" r="54" fill="none" stroke="var(--border)" strokeWidth="8" />
          <circle cx="60" cy="60" r="54" fill="none" stroke={color} strokeWidth="8"
            strokeDasharray={`${(pct / 100) * 339.292} 339.292`}
            strokeLinecap="round" transform="rotate(-90 60 60)" />
        </svg>
        <span className="score-value">{pct.toFixed(0)}%</span>
      </div>
      <span className="score-label">Score Fraude</span>
    </div>
  );
}

function ShapBar({ feature, impact, maxAbs }) {
  const absVal = Math.abs(impact);
  const pct = maxAbs > 0 ? (absVal / maxAbs) * 100 : 0;
  const isFraud = impact > 0;
  return (
      <div className="shap-bar-item">
      <div className="shap-bar-label">{feature}</div>
      <div className="shap-bar-track">
        <div
          className={`shap-bar-fill ${isFraud ? 'positive' : 'negative'}`}
          style={{
            left: isFraud ? '50%' : `${50 - pct / 2}%`,
            right: isFraud ? `${50 - pct / 2}%` : '50%',
            width: `${pct / 2}%`,
          }}
        />
      </div>
      <div className="shap-bar-value" style={{ color: isFraud ? 'var(--danger)' : 'var(--success)' }}>
        {impact.toFixed(4)}
      </div>
    </div>
  );
}

export default function TransactionDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [tx, setTx] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [showContact, setShowContact] = useState(false);
  const [phone, setPhone] = useState('');
  const [form, setForm] = useState({ revisado: '', tipo_fraude: '', es_fraude: null });

  useEffect(() => {
    api.getTransaction(id)
      .then((data) => {
        setTx(data);
        setForm({
          revisado: data.revisado || '',
          tipo_fraude: data.tipo_fraude || '',
          es_fraude: data.es_fraude,
        });
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [id]);

  const handleSave = async (overrides = {}) => {
    setSaving(true);
    try {
      const payload = {
        revisado: overrides.revisado !== undefined ? overrides.revisado : (form.revisado || null),
        tipo_fraude: overrides.tipo_fraude !== undefined ? overrides.tipo_fraude : (form.tipo_fraude || null),
        auditor_fraude: overrides.auditor_fraude !== undefined ? overrides.auditor_fraude : undefined,
      };
      const updated = await api.updateTransaction(id, payload);
      setTx(updated);
      setForm({
        revisado: updated.revisado || '',
        tipo_fraude: updated.tipo_fraude || '',
      });
    } catch (err) {
      alert('Error: ' + err.message);
    } finally {
      setSaving(false);
    }
  };

  const quickAction = (action) => {
    switch (action) {
      case 'approve':
        handleSave({ revisado: 'Revisado', auditor_fraude: false });
        break;
      case 'fraud':
        handleSave({ revisado: 'Confirmado Fraude', tipo_fraude: form.tipo_fraude || 'otros', auditor_fraude: true });
        break;

    }
  };

  if (loading) return <div className="loading">Cargando transacción...</div>;
  if (error) return <div className="alert alert-error">{error}</div>;
  if (!tx) return null;

  const score = tx.f_score !== null ? Number(tx.f_score) : null;
  const shapData = tx.shap_reasons && tx.shap_reasons.length > 0 ? tx.shap_reasons : [];
  const maxAbsShap = shapData.length > 0 ? Math.max(...shapData.map((r) => Math.abs(r.impacto || r.valor || r.value || 0))) : 1;

  const field = (label, val) => (
    <div className="detail-field">
      <span className="detail-label">{label}</span>
      <span className="detail-value">{val ?? '-'}</span>
    </div>
  );

  const isPending = tx.revisado === 'Pendiente' || !tx.revisado;

  return (
    <div className="page">
      <div className="breadcrumb">
        <Link to="/transactions">Transacciones</Link> / {id.slice(0, 8)}...
      </div>

      {/* Header con Score y estado */}
      <div className="tx-header">
        <div className="tx-header-info">
          <h1>Detalle de Transacción</h1>
          <div className="tx-meta">
            <span className="mono">{tx.id_transaccion}</span>
            <span className="tx-separator">|</span>
            <span>{tx.fecha ? new Date(tx.fecha).toLocaleString() : '-'}</span>
            <span className="tx-separator">|</span>
            <span className="mono">{Number(tx.importe).toFixed(2)} €</span>
          </div>
        </div>
        <div className="tx-header-badges">
          {tx.es_fraude
            ? <span className="badge badge-danger badge-lg">Fraude Detectado</span>
            : <span className="badge badge-success badge-lg">No Fraude</span>
          }
          <span className={`badge badge-lg ${isPending ? 'badge-warning' : tx.revisado === 'Revisado' ? 'badge-success' : tx.revisado === 'No requerido' ? 'badge-warning' : 'badge-info'}`}>
            {tx.revisado || 'Pendiente'}
          </span>
          {tx.analista
            ? <span className="badge badge-lg badge-info">Auditor: {tx.analista.slice(0, 8)}...</span>
            : <span className="badge badge-lg badge-info">Auditor: Pendiente</span>
          }
        </div>
      </div>

      {/* Acciones rápidas arriba */}
      <div className="tx-actions-bar">
        <button className="btn btn-success btn-lg" onClick={() => quickAction('approve')} disabled={saving}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"/></svg>
          Aprobar Transacción
        </button>
        <button className="btn btn-danger btn-lg" onClick={() => quickAction('fraud')} disabled={saving}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
          Marcar como Fraude
        </button>
        <Link to={`/clients/${tx.id_usuario}`} className="btn btn-primary btn-lg">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>
          Ver Cliente
        </Link>
        <button className="btn btn-lg" onClick={() => setShowContact(true)}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/></svg>
          Contactar Cliente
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
                Cliente: <span className="mono">{tx.id_usuario?.slice(0, 8)}...</span>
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

      {/* Fila superior: Score + SHAP */}
      <div className="tx-top-row">
        <div className="tx-score-card">
          <ScoreMeter score={score} />
          <div className="tx-score-details">
            {field('Es Fraude', tx.es_fraude ? <span className="badge badge-danger">Sí</span> : <span className="badge badge-success">No</span>)}
            {field('Requiere Revisión', tx.revisar ? <span className="badge badge-warning">Sí</span> : 'No')}
            {field('Tipo de Fraude', tx.tipo_fraude || '-')}
            {field('Analista', tx.analista ? `${tx.analista}`.slice(0, 8) + '...' : '-')}
          </div>
        </div>

        <div className="tx-shap-card">
          <h3>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/></svg>
            Explicabilidad
          </h3>
          {shapData.length > 0 ? (
            <div className="shap-bars">
              <div className="shap-bars-legend">
                <span style={{ color: 'var(--success)' }}>− Legítimo</span>
                <span style={{ color: 'var(--danger)' }}>+ Fraude</span>
              </div>
              {shapData.map((r, i) => (
                <ShapBar
                  key={i}
                  feature={r.feature || r.característica || r.nombre || `Feature ${i + 1}`}
                  impact={r.impacto || r.valor || r.value || 0}
                  maxAbs={maxAbsShap}
                />
              ))}
            </div>
          ) : (
            <p className="text-muted">No hay datos SHAP disponibles</p>
          )}
        </div>
      </div>

      {/* Información detallada en cards */}
      <div className="detail-grid">
        <div className="detail-card">
          <h3>Información General</h3>
          {field('ID Transacción', <span className="mono">{tx.id_transaccion}</span>)}
          {field('ID Usuario', <Link to={`/clients/${tx.id_usuario}`} className="mono">{tx.id_usuario}</Link>)}
          {field('Fecha', tx.fecha ? new Date(tx.fecha).toLocaleString() : '-')}
          {field('Importe', `${Number(tx.importe).toFixed(2)} €`)}
          {field('Categoría', tx.categoria)}
          {field('Hora', tx.hora !== undefined ? `${tx.hora}:00` : '-')}
        </div>

        <div className="detail-card">
          <h3>Información de Pago</h3>
          {field('País de Pago', tx.pais_pago)}
          {field('Tipo de Tarjeta', tx.tipo_tarjeta)}
          {field('Online', tx.es_online ? 'Sí' : 'No')}
          {field('Mismo Envío/Facturación', tx.mismo_envio_facturacion !== null ? (tx.mismo_envio_facturacion ? 'Sí' : 'No') : '-')}
          {field('VPN/Proxy', tx.uso_vpn_proxy !== null ? (tx.uso_vpn_proxy ? 'Sí' : 'No') : '-')}
          {field('3D Secure', tx.paso_3d_secure ? 'Sí' : 'No')}
        </div>

        <div className="detail-card">
          <h3>Dispositivo y Cuenta</h3>
          {field('Tipo Dispositivo', tx.tipo_dispositivo)}
          {field('Min desde última TX', tx.minutos_desde_ultima_tx !== null ? `${tx.minutos_desde_ultima_tx} min` : '-')}
          {field('Antigüedad Cuenta', tx.dias_antiguedad_cuenta !== null ? `${tx.dias_antiguedad_cuenta} días` : '-')}
          {field('Email Verificado', tx.email_verificado ? 'Sí' : 'No')}
          {field('País Emisión', tx.pais_emision)}
        </div>
      </div>

      {/* Acciones del Analista */}
      <div className="detail-card tx-actions-card">
        <details className="tx-actions-advanced" open>
          <summary className="tx-actions-summary">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/></svg>
            Opciones avanzadas
            <svg className="summary-chevron" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="6 9 12 15 18 9"/></svg>
          </summary>
          <div className="tx-advanced-form">
            <div className="form-group">
              <label>Estado de Revisión</label>
              <select value={form.revisado} onChange={(e) => setForm({ ...form, revisado: e.target.value })}>
                <option value="">Seleccionar...</option>
                <option value="Revisado">Revisado - No Fraude</option>
                <option value="Confirmado Fraude">Confirmado Fraude</option>
                <option value="No requerido">No requerido</option>
              </select>
            </div>
            <div className="form-group">
              <label>Tipo de Fraude</label>
              <select value={form.tipo_fraude} onChange={(e) => setForm({ ...form, tipo_fraude: e.target.value })}>
                <option value="">No especificado</option>
                <option value="phishing">Phishing</option>
                <option value="carding">Carding</option>
                <option value="account_takeover">Account Takeover</option>
                <option value="chargeback_fraud">Chargeback Fraud</option>
                <option value="sintetico">Identidad Sintética</option>
                <option value="otros">Otros</option>
              </select>
            </div>

            <button className="btn btn-primary" onClick={() => handleSave()} disabled={saving}>
              {saving ? 'Guardando...' : 'Guardar Cambios'}
            </button>
          </div>
        </details>
      </div>
    </div>
  );
}
