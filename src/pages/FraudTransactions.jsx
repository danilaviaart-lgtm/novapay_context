import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api/client';

const PAGE_SIZE = 500;

export default function FraudTransactions() {
  const [txs, setTxs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(true);

  const fetchData = (append = false) => {
    const params = { limite: PAGE_SIZE, es_fraude: true };
    if (append) params.offset = txs.length;

    if (append) setLoadingMore(true); else setLoading(true);

    api.getTransactions(params)
      .then((nuevas) => {
        if (nuevas.length < PAGE_SIZE) setHasMore(false);
        setTxs(append ? [...txs, ...nuevas] : nuevas);
      })
      .catch(console.error)
      .finally(() => { setLoading(false); setLoadingMore(false); });
  };

  useEffect(() => { fetchData(); }, []);

  const loadMore = () => fetchData(true);

  if (loading) return <div className="loading">Cargando transacciones fraudulentas...</div>;

  return (
    <div className="page">
      <h1>Transacciones Fraudulentas</h1>

      {txs.length === 0 ? (
        <div className="empty">No hay transacciones fraudulentas</div>
      ) : (
        <>
          <p className="text-muted" style={{ marginBottom: '1rem' }}>
            Mostrando {txs.length} transacciones fraudulentas
          </p>
          <div className="table-wrapper">
            <table className="table">
              <thead>
                <tr>
                  <th>ID Transacción</th>
                  <th>Usuario</th>
                  <th>Importe</th>
                  <th>Fecha</th>
                  <th>Tipo Fraude</th>
                  <th>Revisado</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {txs.map((tx) => (
                  <tr key={tx.id_transaccion}>
                    <td className="mono">{tx.id_transaccion?.slice(0, 8)}...</td>
                    <td className="mono">{tx.id_usuario?.slice(0, 8)}...</td>
                    <td>{Number(tx.importe).toFixed(2)} €</td>
                    <td>{tx.fecha ? new Date(tx.fecha).toLocaleDateString() : '-'}</td>
                    <td><span className="badge badge-danger">{tx.tipo_fraude || 'No especificado'}</span></td>
                    <td><span className={`badge ${tx.revisado === 'Confirmado Fraude' ? 'badge-danger' : tx.revisado === 'Revisado' ? 'badge-success' : 'badge-warning'}`}>{tx.revisado || 'Pendiente'}</span></td>
                    <td><Link to={`/transactions/${tx.id_transaccion}`} className="btn btn-sm">Detalle</Link></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {hasMore && (
            <div style={{ textAlign: 'center', marginTop: '1rem' }}>
              <button className="btn" onClick={loadMore} disabled={loadingMore}>
                {loadingMore ? 'Cargando...' : 'Cargar más'}
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
