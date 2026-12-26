import test from 'node:test';
import assert from 'node:assert/strict';
import { createPublicStudioHealth } from './studio-health.mjs';

test('public Studio health exposes only UI capability flags', () => {
  const result = createPublicStudioHealth(true, true);
  assert.deepEqual(result, { configured: true, accessRequired: true });
  assert.deepEqual(Object.keys(result).sort(), ['accessRequired', 'configured']);
});

test('public Studio health normalizes capability flags to booleans', () => {
  assert.deepEqual(createPublicStudioHealth(0, ''), { configured: false, accessRequired: false });
});
