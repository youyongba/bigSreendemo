import test from 'node:test';
import assert from 'node:assert/strict';
import {
  clampPopover,
  computeBlockProgress,
  computeWarningGroups,
  filterEngineeringFeatures,
  findRegionFeatureByCode,
  formatAmountPlain,
  formatAmountWan,
  formatCoord,
  getStatusMasterState,
  getWarningMasterState,
  hasProjectAreas,
  isRecordPendingWarning,
  isScreen4Route,
  normalizeRegionCode,
  parseScreen4Query,
  resolveScreen4Cascade,
  toggleAllStatuses,
  toggleAllWarnings,
  toggleSingleStatus,
  toggleSingleWarning,
  WARNING_KEYS,
} from './screen4Logic.js';
import { createScreen4Catalog } from './screen4SeedData.js';
import { JILIN_CITY_GEO_MAP } from '../data/jilinSubMaps.js';
import { JILIN_GEO_JSON } from '../data/jilinGeo.js';

test('isScreen4Route matches path and hash URLs without matching other screens', () => {
  assert.equal(isScreen4Route('/screen4', ''), true);
  assert.equal(isScreen4Route('/screen4/', ''), true);
  assert.equal(isScreen4Route('/', '#/screen4'), true);
  assert.equal(isScreen4Route('/', '#/screen4?year=2025'), true);
  assert.equal(isScreen4Route('/', ''), false);
  assert.equal(isScreen4Route('/expo/project', ''), false);
  assert.equal(isScreen4Route('/', '#/expo/project'), false);
});

test('parseScreen4Query reads search or hash params including regionCode and engineeringId', () => {
  const q1 = parseScreen4Query('?projectId=df-2024-hs&regionCode=220421&engineeringId=e-1', '');
  assert.equal(q1.projectId, 'df-2024-hs');
  assert.equal(q1.regionCode, '220421');
  assert.equal(q1.engineeringId, 'e-1');

  const q2 = parseScreen4Query('', '#/screen4?blockId=dxz-1&adcode=220102&featureId=f-9');
  assert.equal(q2.blockId, 'dxz-1');
  assert.equal(q2.regionCode, '220102');
  assert.equal(q2.engineeringId, 'f-9');

  const q3 = parseScreen4Query('?regionCode=none', '');
  assert.equal(q3.regionCode, '');

  const q4 = parseScreen4Query('', '');
  assert.equal(q4.regionCode, null);
  assert.equal(q4.engineeringId, 'ALL');
});

test('normalizeRegionCode and findRegionFeatureByCode match district, city, 12-digit prefix, and reject empty/unknown', () => {
  assert.equal(normalizeRegionCode(' 220421 '), '220421');
  assert.equal(normalizeRegionCode(''), '');
  assert.equal(normalizeRegionCode(null), '');
  assert.equal(normalizeRegionCode('0'), '');
  assert.equal(normalizeRegionCode('none'), '');

  const df = findRegionFeatureByCode('220421', JILIN_CITY_GEO_MAP, JILIN_GEO_JSON);
  assert.equal(df?.level, 'district');
  assert.equal(df?.name, '东丰县');
  assert.equal(df?.cityName, '辽源市');

  const cc = findRegionFeatureByCode(220102, JILIN_CITY_GEO_MAP, JILIN_GEO_JSON);
  assert.equal(cc?.level, 'district');
  assert.equal(cc?.name, '南关区');
  assert.equal(cc?.cityName, '长春市');

  const gb12 = findRegionFeatureByCode('220422101000', JILIN_CITY_GEO_MAP, JILIN_GEO_JSON);
  assert.equal(gb12?.adcode, '220422');
  assert.equal(gb12?.name, '东辽县');

  const city = findRegionFeatureByCode('220400', JILIN_CITY_GEO_MAP, JILIN_GEO_JSON);
  assert.equal(city?.level, 'city');
  assert.equal(city?.name, '辽源市');

  assert.equal(findRegionFeatureByCode('', JILIN_CITY_GEO_MAP, JILIN_GEO_JSON), null);
  assert.equal(findRegionFeatureByCode('999999', JILIN_CITY_GEO_MAP, JILIN_GEO_JSON), null);
});

test('resolveScreen4Cascade supports projects with areas, projects without areas, and engineeringId ALL default', () => {
  const catalog = createScreen4Catalog();
  const initial = resolveScreen4Cascade(catalog, {});
  assert.equal(initial.hasAreas, true);
  assert.equal(hasProjectAreas(initial.project), true);
  assert.equal(initial.options.projects.length, catalog.projects.length);
  assert.equal(initial.project.name, '东丰县2025年高标准农田建设项目');
  assert.equal(initial.project.regionCode, '220421');
  assert.equal(initial.area.name, '一标段');
  assert.equal(initial.block.name, '那丹伯镇');
  assert.equal(initial.selection.engineeringId, 'ALL');
  assert.equal(initial.engineering, null);
  assert.ok(initial.options.engineerings.length >= 20);

  // Unique codes and names within default block
  const codes = new Set(initial.options.engineerings.map((e) => e.code));
  const names = new Set(initial.options.engineerings.map((e) => e.name));
  assert.equal(codes.size, initial.options.engineerings.length);
  assert.equal(names.size, initial.options.engineerings.length);

  // Pick a specific engineering feature
  const firstEng = initial.options.engineerings[0];
  const picked = resolveScreen4Cascade(catalog, { ...initial.selection, engineeringId: firstEng.id });
  assert.equal(picked.selection.engineeringId, firstEng.id);
  assert.equal(picked.engineering.id, firstEng.id);

  // Switch to a project WITHOUT project areas (东辽县)
  const noArea = resolveScreen4Cascade(catalog, {
    projectId: 'dl-2025-hs',
    engineeringId: firstEng.id,
  });
  assert.equal(noArea.hasAreas, false);
  assert.equal(noArea.area, null);
  assert.equal(noArea.options.areas.length, 0);
  assert.equal(noArea.options.blocks.length, 2);
  assert.equal(noArea.block.name, '白泉镇');
  assert.equal(noArea.selection.engineeringId, 'ALL');

  // Switch to cross-county project without regionCode
  const cross = resolveScreen4Cascade(catalog, {
    projectId: 'ly-2025-cross',
  });
  assert.equal(cross.hasAreas, false);
  assert.equal(cross.project.regionCode, '');
  assert.ok(cross.options.engineerings.length > 0);

  // Direct jump to 2024 project without year/projectType filters
  const y2024 = resolveScreen4Cascade(catalog, { projectId: 'df-2024-hs' });
  assert.equal(y2024.project.id, 'df-2024-hs');
  assert.equal(y2024.block.name, '小四平镇');
});

test('isRecordPendingWarning and computeWarningGroups enforce unqualified AND (!rectified || !supervisorReviewed) with deduplication', () => {
  assert.equal(isRecordPendingWarning({ result: 'qualified', rectified: false, supervisorReviewed: false }), false);
  assert.equal(isRecordPendingWarning({ result: 'pending', rectified: false, supervisorReviewed: false }), false);
  assert.equal(isRecordPendingWarning({ result: 'unqualified', rectified: true, supervisorReviewed: true }), false);
  assert.equal(isRecordPendingWarning({ result: 'unqualified', rectified: false, supervisorReviewed: false }), true);
  assert.equal(isRecordPendingWarning({ result: 'unqualified', rectified: true, supervisorReviewed: false }), true);
  assert.equal(isRecordPendingWarning({ result: 'unqualified', rectified: false, supervisorReviewed: true }), true);

  const synthetic = [
    {
      id: 'f1',
      code: 'E-01',
      name: '工程一',
      coords: [[42.9, 125.6], [42.91, 125.61]],
      processes: [
        {
          name: '工序A',
          selfCheck: { result: 'unqualified', rectified: false, supervisorReviewed: false, date: '2025-11-01', issue: '问题A' },
          parallelCheck: { result: 'qualified', rectified: true, supervisorReviewed: true, date: '2025-11-01' },
        },
        {
          name: '工序B',
          selfCheck: { result: 'unqualified', rectified: true, supervisorReviewed: false, date: '2025-11-02', issue: '问题B' },
          parallelCheck: { result: 'unqualified', rectified: true, supervisorReviewed: true, date: '2025-11-02' },
        },
      ],
      qualityInspections: [
        { name: '巡查1', result: 'unqualified', rectified: true, supervisorReviewed: true, date: '2025-11-02' },
      ],
    },
    {
      id: 'f2',
      code: 'E-02',
      name: '工程二',
      coords: [[42.8, 125.5]],
      processes: [
        {
          name: '工序C',
          selfCheck: { result: 'qualified', rectified: true, supervisorReviewed: true },
          parallelCheck: { result: 'unqualified', rectified: true, supervisorReviewed: false, date: '2025-11-03', issue: '待审核' },
        },
      ],
      qualityInspections: [
        { name: '巡查2', result: 'unqualified', rectified: false, supervisorReviewed: false, date: '2025-11-04', issue: '未整改' },
      ],
    },
  ];

  const groups = computeWarningGroups(synthetic);
  // f1 has 2 failing self-check processes, deduplicated to 1 engineering record with 2 details
  assert.equal(groups.self_check.length, 1);
  assert.equal(groups.self_check[0].featureId, 'f1');
  assert.equal(groups.self_check[0].details.length, 2);
  assert.equal(groups.self_check[0].statusLabel, '未整改');

  // f1 parallel_check was resolved -> excluded; f2 included
  assert.equal(groups.parallel_check.length, 1);
  assert.equal(groups.parallel_check[0].featureId, 'f2');
  assert.equal(groups.parallel_check[0].statusLabel, '监理未审核');

  // f1 quality_inspection was resolved -> excluded; f2 included
  assert.equal(groups.quality_inspection.length, 1);
  assert.equal(groups.quality_inspection[0].featureId, 'f2');
  assert.equal(groups.quality_inspection[0].statusLabel, '未整改');

  // Verify seed catalog: 那丹伯镇 has 2/2/2 (excluding resolved items); 2024 小四平镇 has 0/0/0
  const catalog = createScreen4Catalog();
  const ndb = resolveScreen4Cascade(catalog, {}).block;
  const ndbWarns = computeWarningGroups(ndb.engineeringFeatures);
  assert.equal(ndbWarns.self_check.length, 2);
  assert.equal(ndbWarns.parallel_check.length, 2);
  assert.equal(ndbWarns.quality_inspection.length, 2);

  const xsp = resolveScreen4Cascade(catalog, { projectId: 'df-2024-hs' }).block;
  const xspWarns = computeWarningGroups(xsp.engineeringFeatures);
  assert.equal(xspWarns.self_check.length, 0);
  assert.equal(xspWarns.parallel_check.length, 0);
  assert.equal(xspWarns.quality_inspection.length, 0);
});

test('computeBlockProgress, toggles, feature filters, and formatters behave accurately', () => {
  const catalog = createScreen4Catalog();
  const { block } = resolveScreen4Cascade(catalog, {});
  assert.deepEqual(computeBlockProgress(block.items), { total: 118, completed: 118, percent: 100 });
  assert.deepEqual(computeBlockProgress([{ total: 10, completed: 14 }]), { total: 10, completed: 10, percent: 100 });

  const all = ['completed', 'in_progress', 'not_started'];
  assert.deepEqual(getStatusMasterState(all), { checked: true, indeterminate: false });
  assert.deepEqual(toggleAllStatuses(all), []);
  assert.deepEqual(getStatusMasterState(toggleSingleStatus(all, 'completed')), { checked: false, indeterminate: true });

  assert.deepEqual(WARNING_KEYS, ['self_check', 'parallel_check', 'quality_inspection']);
  const allW = toggleAllWarnings([]);
  assert.equal(allW.length, 3);
  assert.deepEqual(getWarningMasterState(toggleSingleWarning(allW, 'self_check')), { checked: false, indeterminate: true });

  const sample = [
    { id: '1', status: 'completed', category: '土埋管' },
    { id: '2', status: 'in_progress', category: '田间路' },
    { id: '3', status: 'not_started', category: '土埋管' },
  ];
  assert.equal(filterEngineeringFeatures(sample, { statuses: all, category: 'ALL', engineeringId: '2' }).length, 1);
  assert.equal(filterEngineeringFeatures(sample, { statuses: ['completed'], category: 'ALL', engineeringId: '2' }).length, 0);

  assert.equal(formatAmountPlain(6295807.12), '6295807.12元');
  assert.equal(formatAmountWan(6295807.12), '629.58 万元');
  assert.equal(formatCoord([42.905, 125.635]), '125.6350°E, 42.9050°N');
  const pos = clampPopover(1400, 10, 260, 180, 1440, 900, { left: 320, right: 380, top: 140, bottom: 40 });
  assert.equal(pos.x, 800);
  assert.equal(pos.y, 140);
});
