import test from 'node:test';
import assert from 'node:assert/strict';
import { cleanRecords, aggregate } from './data.js';

test('cleanRecords normalizes dates and rejects malformed rows', () => {
  const result = cleanRecords([{ service: 'Search', date: '2025-01-01', usage: '1,000' }, { service: 'Broken', date: 'not-a-date', usage: 2 }, { service: 'Search', date: '2025-01-01', usage: 4 }]);
  assert.equal(result.records.length, 1);
  assert.equal(result.records[0].usage, 4);
  assert.equal(result.rejected.length, 1);
  assert.equal(result.duplicatesRemoved, 1);
});

test('aggregate calculates totals, ranking, trend and flags material change', () => {
  const records = [1, 2, 3, 10, 11, 12].map((usage, index) => ({ service: 'Search', date: `2025-01-0${index + 1}`, usage }));
  const result = aggregate(records);
  assert.equal(result.totalUsage, 39);
  assert.equal(result.activeServices, 1);
  assert.equal(result.topService.name, 'Search');
  assert.equal(result.insights[0].type, 'increasing');
});
