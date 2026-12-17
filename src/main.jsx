import React, { useEffect, useMemo, useState } from 'react';
import { createRoot } from 'react-dom/client';
import './styles.css';

const API = import.meta.env.VITE_API_URL || 'http://localhost:3001/api';
const formatNumber = (value) => new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 }).format(value || 0);

function MetricCard({ label, value, detail, accent }) { return <article className="metric-card"><div className={`metric-icon ${accent}`}></div><p>{label}</p><strong>{value}</strong><span>{detail}</span></article>; }

function TrendChart({ points }) {
  if (!points.length) return <div className="empty-chart">Trend data will appear when service usage is available.</div>;
  const width = 760, height = 250, pad = 32, max = Math.max(...points.map((p) => p.usage), 1);
  const coords = points.map((point, index) => ({ ...point, x: pad + (index / Math.max(points.length - 1, 1)) * (width - pad * 2), y: height - pad - (point.usage / max) * (height - pad * 2) }));
  return <div className="chart-wrap"><svg viewBox={`0 0 ${width} ${height}`} role="img" aria-label="Usage trend over time"><line x1={pad} x2={width - pad} y1={height - pad} y2={height - pad} className="axis"/><polyline points={coords.map((p) => `${p.x},${p.y}`).join(' ')} className="line"/>{coords.map((p) => <g key={p.date}><circle cx={p.x} cy={p.y} r="4" className="dot"><title>{`${p.date}: ${formatNumber(p.usage)}`}</title></circle></g>)}<text x={pad} y={height - 7}>{points[0].date}</text><text x={width - pad} y={height - 7} textAnchor="end">{points[points.length - 1].date}</text></svg></div>;
}

function ServiceBars({ services }) {
  const max = Math.max(...services.map((item) => item.usage), 1);
  if (!services.length) return <div className="empty-chart">Service comparison will appear when service usage is available.</div>;
  return <div className="bars">{services.slice(0, 8).map((item) => <div className="bar-row" key={item.name}><div className="bar-label"><span>{item.name}</span><strong>{formatNumber(item.usage)}</strong></div><div className="bar-track"><div className="bar-fill" style={{ width: `${Math.max((item.usage / max) * 100, 2)}%` }} /></div></div>)}</div>;
}

function App() {
  const [service, setService] = useState('all');
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  useEffect(() => { setData(null); setError(''); fetch(`${API}/dashboard?service=${encodeURIComponent(service)}`).then(async (res) => { const body = await res.json(); if (!res.ok) throw new Error(body.error || 'Could not load dashboard'); return body; }).then(setData).catch((reason) => setError(reason.message)); }, [service]);
  const metrics = data?.metrics;
  const freshness = useMemo(() => data?.records?.length ? `Based on ${data.records.length} cleaned records` : 'Waiting for source data', [data]);
  return <main className="shell"><header className="topbar"><div className="brand"><div className="brand-mark">S</div><div><span>OPERATIONS</span><h1>Service usage</h1></div></div><div className="status"><span className="status-dot"></span>Morning view <span className="divider">•</span> {new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}</div></header><section className="hero"><div><p className="eyebrow">DAILY OPERATIONS BRIEF</p><h2>Know what needs attention.</h2><p className="subhead">A focused view of usage momentum across your service portfolio.</p></div><label className="filter">Service<select value={service} onChange={(e) => setService(e.target.value)}><option value="all">All services</option>{data?.services?.map((name) => <option key={name} value={name}>{name}</option>)}</select></label></section>{error && <div className="notice error"><strong>Unable to load the dashboard.</strong> {error}</div>}{data?.missing && <div className="notice"><strong>Source data not found.</strong> Add <code>service-usage.json</code> to the project root to populate this view. The app is ready to validate and clean it when supplied.</div>}{data?.parseError && <div className="notice error"><strong>Source data is not valid JSON.</strong> Fix the file and refresh.</div>}{!data && !error && <div className="loading">Loading operations data…</div>} {metrics && <><section className="metrics"><MetricCard label="Total usage" value={formatNumber(metrics.totalUsage)} detail={freshness} accent="blue"/><MetricCard label="Active services" value={metrics.activeServices} detail="Services with non-zero usage" accent="green"/><MetricCard label="Highest usage" value={metrics.topService ? metrics.topService.name : '—'} detail={metrics.topService ? `${formatNumber(metrics.topService.usage)} total usage` : 'No ranked service yet'} accent="orange"/></section><section className="insights"><div className="section-heading"><div><p className="eyebrow">ATTENTION QUEUE</p><h3>Signals worth a closer look</h3></div><span className="muted">Rule-based, evidence-led flags</span></div>{metrics.insights.length ? <div className="insight-grid">{metrics.insights.map((item) => <article className={`insight ${item.type}`} key={item.service}><div className="signal">{item.type === 'increasing' ? '↗' : '↘'}</div><div><strong>{item.service}</strong><p>{item.message}</p></div></article>)}</div> : <div className="quiet">No material trend flags. A flag appears only with at least three observations and a 20% half-over-half change.</div>}</section><section className="dashboard-grid"><article className="panel trend-panel"><div className="section-heading"><div><p className="eyebrow">OVER TIME</p><h3>Usage trend</h3></div><span className="muted">Daily total</span></div><TrendChart points={metrics.trend}/></article><article className="panel"><div className="section-heading"><div><p className="eyebrow">PORTFOLIO MIX</p><h3>Usage by service</h3></div><span className="muted">Top 8</span></div><ServiceBars services={metrics.services}/></article></section></>}</main>;
}

createRoot(document.getElementById('root')).render(<App />);
