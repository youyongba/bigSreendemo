import test from 'node:test';
import assert from 'node:assert/strict';
import {
  clampPopover,
  computeBlockProgress,
  filterEngineeringFeatures,
  formatAmountPlain,
  formatAmountWan,
  getStatusMasterState,
  isScreen4Route,
  parseScreen4Query,
  resolveScreen4Cascade,
  toggleAllStatuses,
  toggleAllWarnings,
  toggleSingleStatus,
} from './screen4Logic.js';
import { createScreen4Catalog } from './screen4SeedData.js';

test('isScreen4Route matches path and hash URLs without matching other screens', () => {
  assert.equal(isScreen4Route('/screen4', ''), true);
  assert.equal(isScreen4Route('/screen4/', ''), true);
  assert.equal(isScreen4Route('/', '#/screen4'), true);
  assert.equal(isScreen4Route('/', '#/screen4?year=2025'), true);
  assert.equal(isScreen4Route('/', ''), false);
  assert.equal(isScreen4Route('/expo/project', ''), false);
  assert.equal(isScreen4Route('/', '#/expo/project'), false);
});

test('parseScreen4Query reads search or hash query params', () => {
  assert.equal(parseScreen4Query('?year=2024&projectId=df-2024', '').year, '2024');
  assert.equal(parseScreen4Query('', '#/screen4?blockId=dxz-1').blockId, 'dxz-1');
});

test('resolveScreen4Cascade defaults to 2025 东丰县 一标段 那丹伯镇 and resets lower levels on change', () => {
  const catalog = createScreen4Catalog();
  const initial = resolveScreen4Cascade(catalog, {});
  assert.equal(initial.selection.year, '2025');
  assert.equal(initial.selection.projectType, '高标准农田');
  assert.equal(initial.project.name, '东丰县2025年高标准农田建设项目');
  assert.equal(initial.area.name, '一标段');
  assert.equal(initial.block.name, '那丹伯镇');

  // Switch year to 2024 -> lower levels reset cleanly
  const y2024 = resolveScreen4Cascade(catalog, { ...initial.selection, year: '2024' });
  assert.equal(y2024.selection.year, '2024');
  assert.notEqual(y2024.project.id, initial.project.id);
  assert.ok(y2024.block);
});

test('computeBlockProgress returns exact 100% for 那丹伯镇 and caps over-completion per item', () => {
  const catalog = createScreen4Catalog();
  const { block } = resolveScreen4Cascade(catalog, {});
  assert.equal(block.items.length, 8);
  assert.deepEqual(computeBlockProgress(block.items), { total: 118, completed: 118, percent: 100 });
  assert.deepEqual(computeBlockProgress([{ total: 10, completed: 14 }]), { total: 10, completed: 10, percent: 100 });
  assert.deepEqual(computeBlockProgress([]), { total: 0, completed: 0, percent: 0 });
});

test('status and warning toggles compute tri-state correctly', () => {
  const all = ['completed', 'in_progress', 'not_started'];
  assert.deepEqual(getStatusMasterState(all), { checked: true, indeterminate: false });
  assert.deepEqual(toggleAllStatuses(all), []);
  assert.deepEqual(toggleAllStatuses([]), all);
  const partial = toggleSingleStatus(all, 'completed');
  assert.deepEqual(getStatusMasterState(partial), { checked: false, indeterminate: true });

  const warns = toggleAllWarnings([]);
  assert.equal(warns.length, 3);
  assert.deepEqual(toggleAllWarnings(warns), []);
});

test('filterEngineeringFeatures filters by status and category', () => {
  const sample = [
    { id: '1', status: 'completed', category: '土埋管' },
    { id: '2', status: 'in_progress', category: '田间路' },
    { id: '3', status: 'not_started', category: '土埋管' },
  ];
  assert.equal(filterEngineeringFeatures(sample, { statuses: ['completed'], category: 'ALL' }).length, 1);
  assert.equal(filterEngineeringFeatures(sample, { statuses: ['completed', 'not_started'], category: '土埋管' }).length, 2);
  assert.equal(filterEngineeringFeatures(sample, { statuses: [], category: 'ALL' }).length, 0);
});

test('amount formatting and popover clamping stay within bounds', () => {
  assert.equal(formatAmountPlain(6295807.12), '6295807.12元');
  assert.equal(formatAmountWan(6295807.12), '629.58 万元');
  const pos = clampPopover(1400, 10, 260, 180, 1440, 900, { left: 320, right: 380, top: 140, bottom: 40 });
  assert.equal(pos.x, 800);
  assert.equal(pos.y, 140);
});
