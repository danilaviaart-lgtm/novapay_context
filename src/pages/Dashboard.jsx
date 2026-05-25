import { useState, useEffect, useRef, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api/client';
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell,
  AreaChart, Area, PieChart, Pie
} from 'recharts';

const COLORS = { clean: '#16a34a', pending: '#f59e0b', fraud: '#dc2626', total: '#2563eb' };

function processTx(txs) {
  const total = txs.length;
  const fraud = txs.filter((t) => t.es_fraude).length;
  const pending = txs.filter((t) => !t.es_fraude && t.f_score !== null && Number(t.f_score) > 0.3).length;
  const clean = total - fraud - pending;

  const distData = [
    { name: 'Legítimas', value: clean, color: COLORS.clean },
    { name: 'Pendientes', value: pending, color: COLORS.pending },
    { name: 'Fraudes', value: fraud, color: COLORS.fraud },
  ];

  const byDay = {};
  for (const t of txs) {
    const day = t.fecha ? new Date(t.fecha).toISOString().slice(0, 10) : 'desconocido';
    if (!byDay[day]) byDay[day] = { date: day, total: 0, fraud: 0 };
    byDay[day].total++;
    if (t.es_fraude) byDay[day].fraud++;
  }
  const trendData = Object.values(byDay).sort((a, b) => a.date.localeCompare(b.date));
  const recent = trendData.slice(-14);

  const buckets = [
    { label: '0-10%', min: 0, max: 0.1 },
    { label: '10-30%', min: 0.1, max: 0.3 },
    { label: '30-50%', min: 0.3, max: 0.5 },
    { label: '50-70%', min: 0.5, max: 0.7 },
    { label: '70-100%', min: 0.7, max: 1.01 },
  ];
  for (const b of buckets) b.count = 0;
  for (const t of txs) {
    if (t.f_score !== null) {
      const score = Number(t.f_score);
      const b = buckets.find((b) => score >= b.min && score < b.max);
      if (b) b.count++;
    }
  }
  const scoreData = buckets.map((b) => ({ range: b.label, value: b.count }));

  return { total, fraud, pending, clean, distData, trendData: recent, scoreData };
}

export default function Dashboard() {
  const [allTx, setAllTx] = useState([]);
  const [loading, setLoading] = useState(true);
  const [lastUpdate, setLastUpdate] = useState(null);
  const intervalRef = useRef(null);

  const data = useMemo(() => processTx(allTx), [allTx]);

  const fetchData = () => {
    api.getTransactions()
      .then((txs) => {
        setAllTx(txs);
        setLastUpdate(new Date());
      }).catch(console.error).finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchData();
    intervalRef.current = setInterval(fetchData, 10000);
    return () => clearInterval(intervalRef.current);
  }, []);

  if (loading) return <div className="loading">Cargando dashboard...</div>;
  if (!data) return null;

  const pieData = data.distData.filter(d => d.value > 0);

  return (
    <div className="dashboard-page">
      <div className="dash-header">
        <h1>Dashboard</h1>
        <div className="dash-header-right">
          {lastUpdate && <span className="text-muted">Actualizado: {lastUpdate.toLocaleTimeString()}</span>}
        </div>
      </div>

      <div className="stats-grid">
        <div className="stat-card total">
          <span className="stat-value">{data.total.toLocaleString()}</span>
          <span className="stat-label">Total Transacciones</span>
        </div>
        <div className="stat-card fraud">
          <span className="stat-value">{data.fraud.toLocaleString()}</span>
          <span className="stat-label">Fraudes Detectados</span>
        </div>
        <div className="stat-card pending">
          <span className="stat-value">{data.pending.toLocaleString()}</span>
          <span className="stat-label">Pendientes de Revisión</span>
        </div>
        <div className="stat-card clean">
          <span className="stat-value">{data.clean.toLocaleString()}</span>
          <span className="stat-label">Transacciones Legítimas</span>
        </div>
      </div>

      <div className="charts-row charts-row-4">
        <div className="chart-card">
          <h3>Distribución General</h3>
          <ResponsiveContainer width="100%" height={240}>
            <BarChart data={data.distData} barSize={50}>
              <XAxis dataKey="name" tick={{ fontSize: 11, fontWeight: 600 }} axisLine={false} tickLine={false} />
              <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 11 }} width={36} />
              <Tooltip
                contentStyle={{ borderRadius: 8, border: '1px solid var(--border)', boxShadow: '0 4px 12px rgba(0,0,0,0.1)' }}
                formatter={(value) => [value.toLocaleString(), 'Transacciones']}
              />
              <Bar dataKey="value" radius={[6, 6, 0, 0]}>
                {data.distData.map((entry, i) => <Cell key={i} fill={entry.color} />)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="chart-card">
          <h3>Proporción</h3>
          <ResponsiveContainer width="100%" height={240}>
            <PieChart>
              <Pie
                data={pieData}
                dataKey="value"
                nameKey="name"
                cx="50%" cy="50%"
                innerRadius={45}
                outerRadius={80}
                paddingAngle={3}
              >
                {pieData.map((entry, i) => <Cell key={i} fill={entry.color} />)}
              </Pie>
              <Tooltip
                contentStyle={{ borderRadius: 8, border: '1px solid var(--border)', boxShadow: '0 4px 12px rgba(0,0,0,0.1)' }}
                formatter={(value, name) => [value.toLocaleString(), name]}
              />
            </PieChart>
          </ResponsiveContainer>
          <div className="pie-legend">
            {pieData.map((d) => (
              <span key={d.name} className="pie-legend-item">
                <span className="pie-dot" style={{ background: d.color }} />
                {d.name}
              </span>
            ))}
          </div>
        </div>

        <div className="chart-card">
          <h3>Tendencia (14 días)</h3>
          <ResponsiveContainer width="100%" height={240}>
            <AreaChart data={data.trendData}>
              <XAxis
                dataKey="date"
                tick={{ fontSize: 10 }}
                axisLine={false}
                tickLine={false}
                tickFormatter={(v) => v.slice(5)}
              />
              <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 10 }} width={30} />
              <Tooltip
                contentStyle={{ borderRadius: 8, border: '1px solid var(--border)', boxShadow: '0 4px 12px rgba(0,0,0,0.1)' }}
                labelFormatter={(v) => `Fecha: ${v}`}
              />
              <Area type="monotone" dataKey="total" stroke={COLORS.total} fill="#2563eb15" strokeWidth={2} name="Total" />
              <Area type="monotone" dataKey="fraud" stroke={COLORS.fraud} fill="#dc262615" strokeWidth={2} name="Fraudes" />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        <div className="chart-card">
          <h3>Score</h3>
          <ResponsiveContainer width="100%" height={240}>
            <BarChart data={data.scoreData} barSize={28}>
              <XAxis
                dataKey="range"
                tick={{ fontSize: 10 }}
                axisLine={false}
                tickLine={false}
                interval={0}
              />
              <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 10 }} width={30} />
              <Tooltip
                contentStyle={{ borderRadius: 8, border: '1px solid var(--border)', boxShadow: '0 4px 12px rgba(0,0,0,0.1)' }}
                formatter={(value) => [value.toLocaleString(), 'Transacciones']}
              />
              <Bar dataKey="value" radius={[3, 3, 0, 0]}>
                {data.scoreData.map((entry, i) => {
                  const colors = [COLORS.clean, COLORS.clean, COLORS.pending, COLORS.pending, COLORS.fraud];
                  return <Cell key={i} fill={colors[i]} />;
                })}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="section">
        <div className="section-header">
          <h2>Últimas Transacciones</h2>
          <Link to="/transactions" className="btn btn-sm">Ver todas</Link>
        </div>
        <div className="table-wrapper">
          <table className="table">
            <thead>
              <tr>
                <th>ID Transacción</th>
                <th>Usuario</th>
                <th>Importe</th>
                <th>Fecha</th>
                <th>Fraude</th>
                <th>Revisado</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {allTx.slice(0, 10).map((tx) => (
                <tr key={tx.id_transaccion}>
                  <td className="mono">{tx.id_transaccion?.slice(0, 8)}...</td>
                  <td className="mono">{tx.id_usuario?.slice(0, 8)}...</td>
                  <td>{Number(tx.importe).toFixed(2)} €</td>
                  <td>{tx.fecha ? new Date(tx.fecha).toLocaleDateString() : '-'}</td>
                  <td>{tx.es_fraude ? <span className="badge badge-danger">Sí</span> : <span className="badge badge-success">No</span>}</td>
                  <td>{tx.revisado || '-'}</td>
                  <td><Link to={`/transactions/${tx.id_transaccion}`} className="btn btn-sm">Detalle</Link></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
