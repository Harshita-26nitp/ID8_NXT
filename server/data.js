import fs from 'node:fs';
import path from 'node:path';

const DATA_PATH = path.resolve(process.cwd(), 'service-usage.json');
const SERVICE_KEYS = ['service', 'serviceName', 'name', 'product', 'application'];
const DATE_KEYS = ['date', 'day', 'timestamp', 'period', 'month', 'createdAt'];
const USAGE_KEYS = ['usage', 'value', 'count', 'requests', 'total', 'usageCount'];

const firstValue = (row, keys) => keys.map((key) => row?.[key]).find((value) => value !== undefined && value !== null && value !== '');
const parseDate = (value) => {
  if (typeof value !== 'string' && typeof value !== 'number') return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date.toISOString().slice(0, 10);
};

export function cleanRecords(input) {
  const rows = Array.isArray(input) ? input : Array.isArray(input?.data) ? input.data : Array.isArray(input?.records) ? input.records : [];
  const rejected = [];
  const valid = [];
  rows.forEach((row, index) => {
    const service = firstValue(row, SERVICE_KEYS);
    const date = parseDate(firstValue(row, DATE_KEYS));
    const rawUsage = firstValue(row, USAGE_KEYS);
    const usage = typeof rawUsage === 'string' ? Number(rawUsage.replace(/,/g, '')) : Number(rawUsage);
    if (typeof service !== 'string' || !service.trim() || !date || !Number.isFinite(usage) || usage < 0) {
      rejected.push({ index, reason: 'Missing service/date, invalid date, or non-negative numeric usage required' });
      return;
    }
    valid.push({ service: service.trim(), date, usage });
  });
  const deduped = new Map();
  valid.forEach((record) => {
    const key = `${record.service.toLowerCase()}|${record.date}`;
    deduped.set(key, { ...record, service: record.service });
  });
  return { records: [...deduped.values()].sort((a, b) => a.date.localeCompare(b.date)), rejected, duplicatesRemoved: valid.length - deduped.size };
}

export function loadData(filePath = DATA_PATH) {
  if (!fs.existsSync(filePath)) return { records: [], rejected: [], duplicatesRemoved: 0, missing: true, source: filePath };
  try {
    return { ...cleanRecords(JSON.parse(fs.readFileSync(filePath, 'utf8'))), missing: false, source: filePath };
  } catch (error) {
    return { records: [], rejected: [{ reason: `Could not parse JSON: ${error.message}` }], duplicatesRemoved: 0, missing: false, source: filePath, parseError: true };
  }
}

export function aggregate(records, service = 'all') {
  const filtered = service === 'all' ? records : records.filter((record) => record.service === service);
  const totals = new Map();
  const byDate = new Map();
  filtered.forEach(({ service: name, date, usage }) => {
    totals.set(name, (totals.get(name) || 0) + usage);
    const point = byDate.get(date) || { date, usage: 0 };
    point.usage += usage;
    byDate.set(date, point);
  });
  const services = [...totals.entries()].map(([name, usage]) => ({ name, usage })).sort((a, b) => b.usage - a.usage);
  const trend = [...byDate.values()].sort((a, b) => a.date.localeCompare(b.date));
  const activeServices = services.filter(({ usage }) => usage > 0).length;
  const totalUsage = filtered.reduce((sum, record) => sum + record.usage, 0);
  const top = services[0] || null;
  const insights = services.map(({ name, usage }) => {
    const points = filtered.filter((record) => record.service === name).sort((a, b) => a.date.localeCompare(b.date));
    if (points.length < 3) return null;
    const midpoint = Math.floor(points.length / 2);
    const first = points.slice(0, midpoint).reduce((sum, point) => sum + point.usage, 0) / midpoint;
    const second = points.slice(midpoint).reduce((sum, point) => sum + point.usage, 0) / (points.length - midpoint);
    const change = first ? ((second - first) / first) * 100 : 0;
    if (Math.abs(change) < 20) return null;
    return { service: name, type: change > 0 ? 'increasing' : 'decreasing', change: Math.round(change), message: `${name} is ${change > 0 ? 'up' : 'down'} ${Math.abs(Math.round(change))}% in its recent half versus its earlier half.` };
  }).filter(Boolean);
  return { service, totalUsage, activeServices, topService: top, services, trend, insights, recordCount: filtered.length };
}

export function getDashboard(service = 'all', filePath = DATA_PATH) {
  const data = loadData(filePath);
  const services = [...new Set(data.records.map((record) => record.service))].sort();
  return { ...data, services, metrics: aggregate(data.records, service) };
}
