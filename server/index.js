import express from 'express';
import cors from 'cors';
import { getDashboard } from './data.js';

const app = express();
app.use(cors());
app.use(express.json());

app.get('/api/health', (_req, res) => res.json({ ok: true }));
app.get('/api/dashboard', (req, res) => {
  const service = typeof req.query.service === 'string' && req.query.service.trim() ? req.query.service.trim() : 'all';
  const dashboard = getDashboard(service);
  if (service !== 'all' && !dashboard.services.includes(service)) return res.status(400).json({ error: `Unknown service filter: ${service}`, services: dashboard.services });
  res.json(dashboard);
});
app.use(express.static('dist'));
app.use((_req, res) => res.sendFile('index.html', { root: process.cwd() }));

const port = process.env.PORT || 3001;
if (process.env.NODE_ENV !== 'test') app.listen(port, () => console.log(`API listening on http://localhost:${port}`));
export default app;
