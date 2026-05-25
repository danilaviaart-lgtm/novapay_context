import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api/client';

const PAGE_SIZE = 500;

export default function Transactions() {
  const [txs, setTxs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const [filters, setFilters] = useState({ es_fraude: '', revisado: '', q: '' });

  const fetchData = (append = false) => {
    const params = { limite: PAGE_SIZE };
    if (filters.es_fraude !== '') params.es_fraude = filters.es_fraude === 'true';
    if (filters.revisado) params.revisado = filters.revisado;
    if (filters.q) params.q = filters.q;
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

  const handleFilter = (e) => {
    e.preventDefault();
    setHasMore(true);
    setTxs([]);
    fetchData();
  };

  return (
    <div className="page">
      <h1>Transacciones</h1>

      <form onSubmit={handleFilter} className="filters">
        <div className="filter-group">
          <label>Fraude</label>
          <select value={filters.es_fraude} onChange={(e) => setFilters({ ...filters, es_fraude: e.target.value })}>
            <option value="">Todos</option>
            <option value="true">Sí</option>
            <option value="false">No</option>
          </select>
        </div>
        <div className="filter-group">
          <label>Revisado</label>
          <select value={filters.revisado} onChange={(e) => setFilters({ ...filters, revisado: e.target.value })}>
            <option value="">Todos</option>
            <option value="Pendiente">Pendiente</option>
            <option value="Revisado">Revisado</option>
            <option value="No requerido">No requerido</option>
          </select>
        </div>
        <div className="filter-group">
          <label>Buscar (ID / Usuario)</label>
          <input
            type="text"
            value={filters.q}
            onChange={(e) => setFilters({ ...filters, q: e.target.value })}
            placeholder="UUID..."
          />
        </div>
        <button type="submit" className="btn btn-primary">Filtrar</button>
      </form>

      {loading ? <div className="loading">Cargando...</div> : (
        <>
          <div className="table-wrapper">
            <table className="table">
              <thead>
                <tr>
                  <th>ID Transacción</th>
                  <th>ID Usuario</th>
                  <th>Importe</th>
                  <th>Fecha</th>
                  <th>Categoría</th>
                  <th>Fraude</th>
                  <th>Score</th>
                  <th>Revisado</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {txs.length === 0 ? (
                  <tr><td colSpan={9} className="empty">No hay transacciones</td></tr>
                ) : txs.map((tx) => (
                  <tr key={tx.id_transaccion}>
                    <td className="mono">{tx.id_transaccion?.slice(0, 8)}...</td>
                    <td className="mono">{tx.id_usuario?.slice(0, 8)}...</td>
                    <td>{Number(tx.importe).toFixed(2)} €</td>
                    <td>{tx.fecha ? new Date(tx.fecha).toLocaleString() : '-'}</td>
                    <td>{tx.categoria || '-'}</td>
                    <td>{tx.es_fraude ? <span className="badge badge-danger">Sí</span> : <span className="badge badge-success">No</span>}</td>
                    <td>{tx.f_score !== null ? `${(Number(tx.f_score) * 100).toFixed(1)}%` : '-'}</td>
                    <td>{tx.revisado || '-'}</td>
                    <td>
                      <Link to={`/transactions/${tx.id_transaccion}`} className="btn btn-sm">Detalle</Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {hasMore && (
            <div style={{ textAlign: 'center', marginTop: '1rem' }}>
              <button className="btn btn-primary" onClick={() => fetchData(true)} disabled={loadingMore}>
                {loadingMore ? 'Cargando...' : `Cargar más (${txs.length} mostradas)`}
              </button>
            </div>
          )}
          {!hasMore && txs.length > 0 && (
            <p className="text-muted" style={{ textAlign: 'center', marginTop: '1rem', fontSize: '0.85rem' }}>
              Mostradas todas las transacciones ({txs.length})
            </p>
          )}
        </>
      )}
    </div>
  );
}
