import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_CITY_NAME,
  isExpoRoute,
  parseExpoQuery,
  buildExpoQuery,
  shouldFocusDefaultCity,
  resolveCascadeSelection,
  findAutoLocateTarget,
  getStatusCheckboxState,
  toggleAllStatuses,
  toggleSingleStatus,
  computeFeatureVisualState,
  filterFeaturesBySearch,
  capProgressPercent,
  formatYuan,
  shouldShowIngestButton,
  validateBlockForIngestion,
  filterPointsByAccuracy,
  selectPatrolTracks,
  computeLegendOffset,
  clampOverlayPosition,
  getFeatureCenter,
  groupWorkersByCrew,
} from './expoLogic.js';

const mockCatalog = {
  years: [2025, 2024, 2023],
  projectTypes: [
    { code: 'NEW', name: '新建' },
    { code: 'UPGRADE', name: '改造提升' },
  ],
  projects: [
    {
      id: '21',
      year: 2025,
      projectTypeCode: 'NEW',
      name: '新建项目21',
      areas: [{ id: 'a21', name: '片区21', blocks: [{ id: 'b21', name: '一标段' }] }],
    },
    {
      id: '20',
      year: 2025,
      projectTypeCode: 'UPGRADE',
      name: '改造项目20',
      areas: [
        {
          id: 'a20-1',
          name: '片区1',
          blocks: [
            {
              id: 'b20-1',
              name: '一标段',
              features: [
                { typeCodeUnion: 'TCU-1', hasPendingQualityDefect: false },
                { typeCodeUnion: 'TCU-2', hasPendingQualityDefect: true },
              ],
            },
          ],
        },
      ],
    },
    {
      id: '10',
      year: 2024,
      projectTypeCode: 'NEW',
      name: '2024项目',
      areas: [],
    },
  ],
};

test('route and query parsing supports path and hash URLs', () => {
  assert.equal(isExpoRoute('/expo/project', ''), true);
  assert.equal(isExpoRoute('/expo/project/', ''), true);
  assert.equal(isExpoRoute('/', '#/expo/project?year=2025&projectId=20'), true);
  assert.equal(isExpoRoute('/', ''), false);

  const q = parseExpoQuery('?year=2025&projectId=20&queryAuto=1&typeCodeUnion=TCU-2&hasLoop=0');
  assert.equal(q.year, '2025');
  assert.equal(q.projectId, '20');
  assert.equal(q.queryAuto, true);
  assert.equal(q.typeCodeUnion, 'TCU-2');
  assert.equal(q.hasLoop, false);

  const hq = parseExpoQuery('', '#/expo/project?year=2024&enableIngest=1');
  assert.equal(hq.year, '2024');
  assert.equal(hq.enableIngest, true);
  assert.equal(hq.hasLoop, null);

  assert.equal(
    buildExpoQuery({ year: '2025', projectId: '20', enableIngest: true, hasLoop: false }),
    '?year=2025&projectId=20&enableIngest=1&hasLoop=0'
  );

  assert.equal(DEFAULT_CITY_NAME, '长春市');
  assert.equal(shouldFocusDefaultCity(parseExpoQuery('', '')), true);
  assert.equal(shouldFocusDefaultCity(parseExpoQuery('?year=2025', '')), true);
  assert.equal(shouldFocusDefaultCity(parseExpoQuery('?year=2025&projectId=20', '')), false);
  assert.equal(shouldFocusDefaultCity(parseExpoQuery('?areaId=a20-1', '')), false);
  assert.equal(shouldFocusDefaultCity(parseExpoQuery('?blockId=b20-1', '')), false);
  assert.equal(shouldFocusDefaultCity(parseExpoQuery('?queryAuto=1', '')), false);
});

test('cascade infers parents on URL deep-link and resets lower levels on parent change', () => {
  const deep = resolveCascadeSelection(
    mockCatalog,
    { year: '2025', projectId: '20' },
    { inferParents: true }
  );
  assert.equal(deep.year, '2025');
  assert.equal(deep.projectTypeCode, 'UPGRADE');
  assert.equal(deep.projectId, '20');
  assert.equal(deep.areaId, 'a20-1');
  assert.equal(deep.blockId, 'b20-1');

  const changedYear = resolveCascadeSelection(mockCatalog, { year: '2024' });
  assert.equal(changedYear.projectId, '10');
  assert.equal(changedYear.areaId, null);
  assert.equal(changedYear.blockId, null);
  assert.match(changedYear.emptyReason, /暂无项目区/);

  const emptyYear = resolveCascadeSelection(mockCatalog, { year: '2023' });
  assert.equal(emptyYear.projectId, null);
  assert.match(emptyYear.emptyReason, /暂无项目/);

  const auto = findAutoLocateTarget(deep.current.block, 'TCU-2');
  assert.equal(auto.shouldTriggerQualityAlert, true);
  assert.equal(findAutoLocateTarget(deep.current.block, 'TCU-1').shouldTriggerQualityAlert, false);
  assert.equal(findAutoLocateTarget(deep.current.block, 'MISSING'), null);
});

test('tri-state status checkboxes work for all, partial, and empty selections', () => {
  assert.deepEqual(getStatusCheckboxState(['completed', 'in_progress', 'not_started']), {
    checked: true,
    indeterminate: false,
    count: 3,
  });
  const partial = toggleSingleStatus(['completed', 'in_progress', 'not_started'], 'completed');
  assert.deepEqual(getStatusCheckboxState(partial), {
    checked: false,
    indeterminate: true,
    count: 2,
  });
  assert.deepEqual(toggleAllStatuses(['completed', 'in_progress', 'not_started']), []);
  assert.deepEqual(toggleAllStatuses([]), ['completed', 'in_progress', 'not_started']);
});

test('feature visual styling composes dimming, quality alert, hover and restores cleanly', () => {
  const feat = {
    typeCodeUnion: 'TCU-2',
    status: 'in_progress',
    category: '灌溉与排水',
    hasPendingQualityDefect: true,
    geometry: { type: 'Polygon', coordinates: [] },
  };
  const base = computeFeatureVisualState(feat);
  assert.equal(base.visible, true);
  assert.equal(base.strokeColor, '#FACC15');

  const hidden = computeFeatureVisualState(feat, { selectedStatuses: ['completed'] });
  assert.equal(hidden.visible, false);

  const dimmed = computeFeatureVisualState(feat, { highlightedCategory: '田间道路' });
  assert.equal(dimmed.dimmed, true);
  assert.ok(dimmed.fillOpacity < 0.15);

  const alertOn = computeFeatureVisualState(feat, { qualityAlertActive: true, alertFlashOn: true });
  assert.equal(alertOn.isAlerting, true);
  assert.equal(alertOn.strokeColor, '#FF4D4F');

  const restored = computeFeatureVisualState(feat, { qualityAlertActive: false });
  assert.equal(restored.strokeColor, '#FACC15');
  assert.equal(restored.isAlerting, false);
});

test('progress capping and yuan formatting handle overflow and null cleanly', () => {
  const over = capProgressPercent(105);
  assert.equal(over.displayText, '105%');
  assert.equal(over.barPercent, 100);
  assert.equal(over.isOver, true);

  assert.equal(capProgressPercent(null).displayText, '—');
  assert.equal(formatYuan(1286400), '1,286,400 元');
  assert.equal(formatYuan(0), '0 元');
  assert.equal(formatYuan(null), '—');
  assert.equal(formatYuan(undefined), '—');
});

test('F35 & F36 ingestion visibility and GIS validation guards never throw', () => {
  assert.equal(shouldShowIngestButton({ block: { canIngest: true }, isIngested: false }), true);
  assert.equal(shouldShowIngestButton({ block: { canIngest: true }, isIngested: true }), false);
  assert.equal(
    shouldShowIngestButton({ block: { canIngest: false }, isIngested: false, enableIngestOverride: true }),
    true
  );

  assert.equal(validateBlockForIngestion().valid, false);
  assert.equal(validateBlockForIngestion({ block: { id: 'b1' }, layerReady: false, features: [] }).valid, false);
  assert.equal(validateBlockForIngestion({ block: { id: 'b1' }, layerReady: true, features: [] }).valid, false);

  const missingCode = validateBlockForIngestion({
    block: { id: 'b1' },
    layerReady: true,
    features: [{ name: '支渠A', typeCodeUnion: '', geometry: { type: 'LineString', coordinates: [[125, 44], [125.01, 44]] } }],
  });
  assert.equal(missingCode.valid, false);
  assert.match(missingCode.message, /typeCodeUnion/);

  const valid = validateBlockForIngestion({
    block: { id: 'b1' },
    layerReady: true,
    features: [{ name: '支渠A', typeCodeUnion: 'TCU-9', geometry: { type: 'LineString', coordinates: [[125, 44], [125.01, 44]] } }],
  });
  assert.equal(valid.valid, true);
});

test('accuracy filter <= 20m and patrol track cap at 4 tracks', () => {
  const pts = [
    { lat: 44.1, lng: 125.1, accuracy: 8 },
    { lat: 44.2, lng: 125.2, accuracy: 20 },
    { lat: 44.3, lng: 125.3, accuracy: 20.1 },
    { lat: 44.4, lng: 125.4, accuracy: 45 },
  ];
  assert.equal(filterPointsByAccuracy(pts).length, 2);

  const makeTrack = (id, role) => ({
    id,
    role,
    personId: id,
    date: '2025-05-01',
    points: [
      { lat: 44.1, lng: 125.1, accuracy: 10 },
      { lat: 44.11, lng: 125.11, accuracy: 12 },
    ],
  });
  const tracks = [
    makeTrack('s1', 'supervisor'),
    makeTrack('s2', 'supervisor'),
    makeTrack('s3', 'supervisor'),
    makeTrack('r1', 'regulator'),
    makeTrack('r2', 'regulator'),
  ];

  const defaultSel = selectPatrolTracks({
    tracks,
    startDate: '2025-05-01',
    endDate: '2025-05-01',
    supervisorId: 'ALL',
    regulatorId: 'NONE',
  });
  assert.equal(defaultSel.visibleTracks.length, 3);
  assert.equal(defaultSel.wasCapped, false);

  const capped = selectPatrolTracks({
    tracks,
    startDate: '2025-05-01',
    endDate: '2025-05-01',
    supervisorId: 'ALL',
    regulatorId: 'ALL',
  });
  assert.equal(capped.visibleTracks.length, 4);
  assert.equal(capped.wasCapped, true);
  assert.equal(capped.droppedCount, 1);
});

test('search, legend offset, overlay clamp, center and crew grouping', () => {
  const list = [
    { name: '东干渠衬砌', typeCodeUnion: 'TCU-1', category: '灌溉与排水' },
    { name: '一号机耕路', typeCodeUnion: 'TCU-2', category: '田间道路' },
  ];
  assert.equal(filterFeaturesBySearch(list, '机耕').length, 1);
  assert.equal(filterFeaturesBySearch(list, 'tcu-1').length, 1);

  assert.ok(computeLegendOffset({ leftOpen: true }) > computeLegendOffset({ leftOpen: false }));

  const pos = clampOverlayPosition({
    x: 1300,
    y: 800,
    width: 360,
    height: 400,
    containerWidth: 1440,
    containerHeight: 900,
    leftInset: 272,
    rightInset: 320,
    bottomInset: 72,
  });
  assert.ok(pos.left >= 284);
  assert.ok(pos.left + 360 <= 1440 - 320 - 12);
  assert.ok(pos.top + 400 <= 900 - 72 - 12);

  const cleared = clampOverlayPosition({
    x: 680,
    y: 400,
    width: 360,
    height: 400,
    containerWidth: 1440,
    containerHeight: 900,
    leftInset: 278,
    rightInset: 330,
    bottomInset: 52,
  });
  assert.ok(cleared.left - 680 >= 34);

  const center = getFeatureCenter({
    geometry: { type: 'LineString', coordinates: [[125, 44], [126, 45]] },
  });
  assert.deepEqual(center, [44.5, 125.5]);

  const groups = groupWorkersByCrew([
    { name: '甲', crewName: '一班' },
    { name: '乙', crewName: '二班' },
    { name: '丙', crewName: '一班' },
  ]);
  assert.equal(groups.length, 2);
  assert.equal(groups[0].members.length, 2);
});
