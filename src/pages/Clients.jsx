import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api/client';

export default function Clients() {
  const [clients, setClients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filters, setFilters] = useState({ q: '', bloqueado: '' });

  const fetchData = () => {
    setLoading(true);
    setError('');
    const params = {};
    if (filters.q) params.q = filters.q;
    if (filters.bloqueado !== '') params.bloqueado = filters.bloqueado === 'true';

    api.getClients(params)
      .then(setClients)
      .catch((err) => {
        setError(err.message);
        console.error(err);
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => { fetchData(); }, []);

  const handleFilter = (e) => {
    e.preventDefault();
    fetchData();
  };

  return (
    <div className="page">
      <h1>Clientes</h1>

      <form onSubmit={handleFilter} className="filters">
        <div className="filter-group">
          <label>Buscar (nombre, email, DNI)</label>
          <input
            type="text"
            value={filters.q}
            onChange={(e) => setFilters({ ...filters, q: e.target.value })}
            placeholder="término de búsqueda..."
          />
        </div>
        <div className="filter-group">
          <label>Estado</label>
          <select value={filters.bloqueado} onChange={(e) => setFilters({ ...filters, bloqueado: e.target.value })}>
            <option value="">Todos</option>
            <option value="false">Activos</option>
            <option value="true">Bloqueados</option>
          </select>
        </div>
        <button type="submit" className="btn btn-primary">Filtrar</button>
      </form>

      {error && <div className="alert alert-error">{error}</div>}

      {loading ? <div className="loading">Cargando clientes...</div> : (
        <div className="table-wrapper">
          <table className="table">
            <thead>
              <tr>
                <th>ID Usuario</th>
                <th>Nombre</th>
                <th>Apellido</th>
                <th>Email</th>
                <th>DNI</th>
                <th>País</th>
                <th>Antigüedad</th>
                <th>3DS</th>
                <th>Estado</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {clients.length === 0 ? (
                <tr><td colSpan={10} className="empty">No hay clientes</td></tr>
              ) : clients.map((c) => (
                <tr key={c.Clienteid}>
                  <td className="mono">{c.Clienteid?.slice(0, 8)}...</td>
                  <td>{c.nombre}</td>
                  <td>{c.apellido}</td>
                  <td>{c.email}</td>
                  <td>{c.dni}</td>
                  <td>{c.pais_emision}</td>
                  <td>{c.dias_antiguedad_cuenta}d</td>
                  <td>{c.paso_3d_secure ? 'Sí' : 'No'}</td>
                  <td>
                    {c.bloqueado
                      ? <span className="badge badge-danger">Bloqueado</span>
                      : <span className="badge badge-success">Activo</span>
                    }
                  </td>
                  <td>
                    <Link to={`/clients/${c.Clienteid}`} className="btn btn-sm">Detalle</Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
