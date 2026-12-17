/**
 * Deterministic seed data for 第四屏 · 辽源市农田建设数字管理平台 (/screen4).
 * Covers:
 * - Projects with regionCode (220421 东丰县, 220422 东辽县) and without regionCode (cross-county project)
 * - Projects with 项目区 (areas -> blocks -> engineeringFeatures) and without 项目区 (direct blocks -> engineeringFeatures)
 * - Structured per-engineering process selfCheck / parallelCheck and qualityInspections records
 */

import { JILIN_CITY_GEO_MAP } from '../data/jilinSubMaps.js';

function createRng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function getCountyFeature(countyName) {
  if (!countyName) return null;
  return JILIN_CITY_GEO_MAP?.['辽源市']?.features?.find((f) => f.properties?.name === countyName) || null;
}

function pointInRing(lng, lat, ring) {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const xi = ring[i][0];
    const yi = ring[i][1];
    const xj = ring[j][0];
    const yj = ring[j][1];
    if ((yi > lat) !== (yj > lat) && lng < ((xj - xi) * (lat - yi)) / (yj - yi) + xi) {
      inside = !inside;
    }
  }
  return inside;
}

function isPointInCounty(lat, lng, countyFeat) {
  if (!countyFeat) return true;
  const polys =
    countyFeat.geometry.type === 'MultiPolygon'
      ? countyFeat.geometry.coordinates
      : [countyFeat.geometry.coordinates];
  return polys.some((poly) => pointInRing(lng, lat, poly[0]));
}

function isVertexSafelyInside(lat, lng, countyFeat, margin = 0.008) {
  if (!countyFeat) return true;
  return (
    isPointInCounty(lat, lng, countyFeat) &&
    isPointInCounty(lat + margin, lng, countyFeat) &&
    isPointInCounty(lat - margin, lng, countyFeat) &&
    isPointInCounty(lat, lng + margin, countyFeat) &&
    isPointInCounty(lat, lng - margin, countyFeat)
  );
}

/**
 * Generates an organic oblique agricultural parcel network (mint-green planning
 * polygons plus interwoven engineering polylines) strictly inside county bounds.
 */
function buildClusterGeometry(cluster, seed, categories, statusWeights, countyFeat, codePrefix, startIdx) {
  const rng = createRng(seed);
  const { idPrefix, centerLat, centerLng, rx, ry, cols, rows, township, angle = 0 } = cluster;
  const cosA = Math.cos(angle);
  const sinA = Math.sin(angle);
  const planningPolygons = [];
  const engineeringFeatures = [];

  const pts = [];
  const ptInside = [];
  for (let r = 0; r <= rows; r++) {
    const row = [];
    const inRow = [];
    for (let c = 0; c <= cols; c++) {
      const nx = (c / cols) * 2 - 1;
      const ny = (r / rows) * 2 - 1;
      const dx = nx * rx + (rng() - 0.5) * (rx * 0.24);
      const dy = ny * ry + (rng() - 0.5) * (ry * 0.22);
      const rLng = dx * cosA - dy * sinA;
      const rLat = dx * sinA + dy * cosA;
      const lat = Number((centerLat + rLat).toFixed(5));
      const lng = Number((centerLng + rLng).toFixed(5));
      row.push([lat, lng]);
      inRow.push(isVertexSafelyInside(lat, lng, countyFeat, 0.009));
    }
    pts.push(row);
    ptInside.push(inRow);
  }

  const inMask = (r, c) => {
    if (!ptInside[r][c] || !ptInside[r][c + 1] || !ptInside[r + 1][c + 1] || !ptInside[r + 1][c]) {
      return false;
    }
    const nx = ((c + 0.5) / cols) * 2 - 1;
    const ny = ((r + 0.5) / rows) * 2 - 1;
    const theta = Math.atan2(ny, nx);
    const wobble = 0.78 + 0.24 * Math.sin(theta * 3 + seed) + 0.14 * Math.cos(theta * 2 - seed * 0.6);
    return Math.hypot(nx, ny) <= wobble;
  };

  const activeCells = Array.from({ length: rows }, (_, r) =>
    Array.from({ length: cols }, (_, c) => inMask(r, c) && rng() > 0.16)
  );

  let pIdx = 1;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (!activeCells[r][c]) continue;
      const p00 = pts[r][c];
      const p10 = pts[r][c + 1];
      const p11 = pts[r + 1][c + 1];
      const p01 = pts[r + 1][c];
      const splitRoll = rng();
      const t = 0.36 + rng() * 0.28;
      const lerp = (a, b, f) => [
        Number((a[0] + (b[0] - a[0]) * f).toFixed(5)),
        Number((a[1] + (b[1] - a[1]) * f).toFixed(5)),
      ];
      if (splitRoll < 0.36) {
        const mt = lerp(p00, p10, t);
        const mb = lerp(p01, p11, 1 - t * 0.85);
        planningPolygons.push({ id: `${idPrefix}-p-${pIdx++}`, coords: [p00, mt, mb, p01] });
        planningPolygons.push({ id: `${idPrefix}-p-${pIdx++}`, coords: [mt, p10, p11, mb] });
      } else if (splitRoll < 0.64) {
        const ml = lerp(p00, p01, t);
        const mr = lerp(p10, p11, 1 - t * 0.85);
        planningPolygons.push({ id: `${idPrefix}-p-${pIdx++}`, coords: [p00, p10, mr, ml] });
        planningPolygons.push({ id: `${idPrefix}-p-${pIdx++}`, coords: [ml, mr, p11, p01] });
      } else {
        planningPolygons.push({ id: `${idPrefix}-p-${pIdx++}`, coords: [p00, p10, p11, p01] });
      }
    }
  }

  const pickStatus = () => {
    const v = rng();
    if (v < statusWeights.completed) return 'completed';
    if (v < statusWeights.completed + statusWeights.in_progress) return 'in_progress';
    return 'not_started';
  };

  let localIdx = 1;
  let globalIdx = startIdx;
  const edgeVisited = new Set();
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (!activeCells[r][c]) continue;
      if (rng() > cluster.lineDensity) continue;

      const chain = [pts[r][c]];
      let cr = r;
      let cc = c;
      const steps = 2 + Math.floor(rng() * 4);
      for (let s = 0; s < steps; s++) {
        const dirs = [
          [0, 1],
          [1, 0],
          [0, -1],
          [-1, 0],
        ].filter(([dr, dc]) => {
          const nr = cr + dr;
          const nc = cc + dc;
          if (nr < 0 || nr > rows || nc < 0 || nc > cols) return false;
          if (!ptInside[nr][nc]) return false;
          const k = `${Math.min(cr, nr)},${Math.min(cc, nc)}-${Math.max(cr, nr)},${Math.max(cc, nc)}`;
          return !edgeVisited.has(k);
        });
        if (!dirs.length) break;
        const [dr, dc] = dirs[Math.floor(rng() * dirs.length)];
        const nr = cr + dr;
        const nc = cc + dc;
        const k = `${Math.min(cr, nr)},${Math.min(cc, nc)}-${Math.max(cr, nr)},${Math.max(cc, nc)}`;
        edgeVisited.add(k);
        chain.push(pts[nr][nc]);
        cr = nr;
        cc = nc;
      }

      if (chain.length < 2) continue;
      const category = categories[(globalIdx - 1) % categories.length];
      const status = pickStatus();
      const lengthM = Math.round(180 + rng() * 920);
      const isStructure = category === '箱涵' || category === '过水路面' || category === '格宾石笼';
      const mid = chain[Math.floor(chain.length / 2)];
      engineeringFeatures.push({
        id: `${idPrefix}-f-${localIdx}`,
        code: `${codePrefix}-${String(globalIdx).padStart(3, '0')}`,
        name: `${township}${category}${globalIdx}号${isStructure ? '段' : ''}`,
        category,
        status,
        township,
        spec: isStructure ? `${Math.max(1, Math.round(lengthM / 220))} 座 / 浆砌现浇` : `全长 ${lengthM} 米`,
        completedRatio: status === 'completed' ? 100 : status === 'in_progress' ? Math.round(45 + rng() * 42) : 0,
        coords: chain,
        centerLatLng: [mid[0], mid[1]],
        showLabel: localIdx <= 5,
        processes: buildDefaultQualifiedProcesses(category, status),
        qualityInspections: [],
      });
      localIdx += 1;
      globalIdx += 1;
    }
  }

  return { planningPolygons, engineeringFeatures, nextIdx: globalIdx };
}

function buildDefaultQualifiedProcesses(category, status) {
  const names =
    category === '土埋管'
      ? ['沟槽开挖', '砂砾垫层', '管道安装', '土方回填']
      : category === '田间路'
        ? ['路基清表', '灰土垫层', '碎石基层', '面层压实']
        : category === '箱涵'
          ? ['基坑验槽', '钢筋绑扎', '混凝土浇筑', '养护回填']
          : ['测量放线', '基础处理', '主体施工', '收口整形'];
  const doneCount = status === 'completed' ? names.length : status === 'in_progress' ? 2 : 0;
  return names.map((name, idx) => ({
    name,
    selfCheck:
      idx < doneCount
        ? { result: 'qualified', rectified: true, supervisorReviewed: true, date: '2025-10-12', issue: '' }
        : { result: 'pending', rectified: false, supervisorReviewed: false, date: '', issue: '' },
    parallelCheck:
      idx < doneCount && idx % 2 === 1
        ? { result: 'qualified', rectified: true, supervisorReviewed: true, date: '2025-10-14', issue: '' }
        : { result: 'pending', rectified: false, supervisorReviewed: false, date: '', issue: '' },
  }));
}

function assembleClusters(clusters, seedBase, categories, statusWeights, countyName, codePrefix) {
  const countyFeat = getCountyFeature(countyName);
  const planningPolygons = [];
  const engineeringFeatures = [];
  let cursor = 1;
  clusters.forEach((cl, idx) => {
    const built = buildClusterGeometry(
      cl,
      seedBase + idx * 97,
      categories,
      statusWeights,
      countyFeat,
      codePrefix,
      cursor
    );
    planningPolygons.push(...built.planningPolygons);
    engineeringFeatures.push(...built.engineeringFeatures);
    cursor = built.nextIdx;
  });
  return { planningPolygons, engineeringFeatures };
}

/**
 * Attaches structured QA inspection anomalies (plus resolved historical items to prove exclusion)
 * directly to real generated engineering features inside a block.
 */
function attachQaRecords(features, specs = []) {
  if (!Array.isArray(features) || features.length === 0) return;
  const usedByKind = new Map();
  for (const spec of specs) {
    let target = null;
    if (spec.category) {
      const used = usedByKind.get(spec.kind) || new Set();
      target = features.find(
        (f, i) => f.category === spec.category && i >= (spec.minIndex || 0) && (!used.has(f.id) || spec.allowSame)
      );
      if (!target) {
        target = features.find((f) => f.category === spec.category);
      }
      if (target && !spec.allowSame) {
        used.add(target.id);
        usedByKind.set(spec.kind, used);
      }
    }
    if (!target) {
      target = features[(spec.index ?? 0) % features.length];
    }
    if (!target) continue;

    if (spec.kind === 'self_check' || spec.kind === 'parallel_check') {
      const field = spec.kind === 'self_check' ? 'selfCheck' : 'parallelCheck';
      const procIdx = Math.min(spec.processIndex ?? 0, Math.max(0, target.processes.length - 1));
      if (!target.processes[procIdx]) {
        target.processes.push({
          name: spec.processName || '主体施工',
          selfCheck: { result: 'pending', rectified: false, supervisorReviewed: false, date: '', issue: '' },
          parallelCheck: { result: 'pending', rectified: false, supervisorReviewed: false, date: '', issue: '' },
        });
      }
      if (spec.processName) target.processes[procIdx].name = spec.processName;
      target.processes[procIdx][field] = {
        result: spec.result || 'unqualified',
        rectified: spec.rectified === true,
        supervisorReviewed: spec.supervisorReviewed === true,
        date: spec.date || '2025-11-04',
        issue: spec.issue || '',
      };
    } else if (spec.kind === 'quality_inspection') {
      target.qualityInspections.push({
        name: spec.name || '专项质量巡查',
        result: spec.result || 'unqualified',
        rectified: spec.rectified === true,
        supervisorReviewed: spec.supervisorReviewed === true,
        date: spec.date || '2025-11-05',
        inspector: spec.inspector || '王志强',
        issue: spec.issue || '',
      });
    }
  }
}

const NADANBO_CATEGORIES = [
  '田间路',
  '土埋管',
  '预制砼矩形槽排水沟',
  '格宾石笼',
  '格宾石笼护岸',
  '箱涵',
  '翻浆段换填',
  '过水路面',
];

export function createScreen4Catalog() {
  // 1. 那丹伯镇（东丰县 220421）：3 lush oblique clusters
  const nadanboGeo = assembleClusters(
    [
      { idPrefix: 'ndb-n', centerLat: 42.905, centerLng: 125.635, rx: 0.095, ry: 0.088, cols: 9, rows: 8, angle: 0.28, lineDensity: 0.62, township: '那丹伯镇' },
      { idPrefix: 'ndb-m', centerLat: 42.655, centerLng: 125.545, rx: 0.082, ry: 0.096, cols: 8, rows: 9, angle: -0.24, lineDensity: 0.58, township: '那丹伯镇' },
      { idPrefix: 'ndb-s', centerLat: 42.445, centerLng: 125.355, rx: 0.056, ry: 0.048, cols: 6, rows: 6, angle: 0.36, lineDensity: 0.24, township: '那丹伯镇' },
    ],
    202501,
    NADANBO_CATEGORIES,
    { completed: 1.0, in_progress: 0, not_started: 0 },
    '东丰县',
    'DF25-NDB'
  );
  attachQaRecords(nadanboGeo.engineeringFeatures, [
    // 自检：1 未整改（土埋管双工序不合格，验证按工程去重为1条）+ 1 已整改待监理审核（田间路）+ 1 已闭环（排除）
    {
      kind: 'self_check',
      category: '土埋管',
      minIndex: 0,
      processIndex: 1,
      processName: '砂砾垫层',
      rectified: false,
      supervisorReviewed: false,
      date: '2025-11-08',
      issue: '垫层局部厚度偏差 -18mm，施工班组尚未完成补铺整改。',
    },
    {
      kind: 'self_check',
      category: '土埋管',
      minIndex: 0,
      allowSame: true,
      processIndex: 3,
      processName: '土方回填',
      rectified: false,
      supervisorReviewed: false,
      date: '2025-11-08',
      issue: '管顶回填压实度 89%，低于设计 93% 要求。',
    },
    {
      kind: 'self_check',
      category: '田间路',
      minIndex: 8,
      processIndex: 3,
      processName: '面层压实',
      rectified: true,
      supervisorReviewed: false,
      date: '2025-11-07',
      issue: '已重新补压并提交自检表，等待驻地监理审核签认。',
    },
    {
      kind: 'self_check',
      category: '翻浆段换填',
      minIndex: 0,
      processIndex: 0,
      processName: '测量放线',
      rectified: true,
      supervisorReviewed: true,
      date: '2025-10-20',
      issue: '历史复测合格并已通过监理审核（不计入预警）。',
    },
    // 平检：1 未整改（格宾石笼护岸）+ 1 监理未审核（预制砼矩形槽排水沟）+ 1 已闭环（排除）
    {
      kind: 'parallel_check',
      category: '格宾石笼护岸',
      minIndex: 0,
      processIndex: 2,
      processName: '石笼网箱绑扎',
      rectified: false,
      supervisorReviewed: false,
      date: '2025-11-09',
      issue: '监理平行抽检发现隔板绞合间距超限，需返工加固。',
    },
    {
      kind: 'parallel_check',
      category: '预制砼矩形槽排水沟',
      minIndex: 12,
      processIndex: 2,
      processName: '槽体接缝勾缝',
      rectified: true,
      supervisorReviewed: false,
      date: '2025-11-06',
      issue: '接缝砂浆已剔凿重勾，待总监代表审核平检复验记录。',
    },
    {
      kind: 'parallel_check',
      category: '箱涵',
      minIndex: 0,
      processIndex: 2,
      processName: '混凝土浇筑',
      rectified: true,
      supervisorReviewed: true,
      date: '2025-10-25',
      issue: '已闭环归档（不计入预警）。',
    },
    // 质量巡查：1 监理未审核（田间路）+ 1 未整改（预制砼矩形槽排水沟）+ 1 已闭环（箱涵，排除）
    {
      kind: 'quality_inspection',
      category: '田间路',
      minIndex: 0,
      name: '路肩压实度专项巡查',
      rectified: true,
      supervisorReviewed: false,
      date: '2025-11-09',
      inspector: '王志强',
      issue: '路肩边缘已完成补压整改并上传复检照，待监理审核闭合。',
    },
    {
      kind: 'quality_inspection',
      category: '预制砼矩形槽排水沟',
      minIndex: 8,
      name: '排水沟外观质量巡查',
      rectified: false,
      supervisorReviewed: false,
      date: '2025-11-08',
      inspector: '谢春雨',
      issue: 'K0+320 处接缝砂浆不饱满且局部渗水，已下发整改通知单。',
    },
    {
      kind: 'quality_inspection',
      category: '箱涵',
      minIndex: 6,
      name: '箱涵翼墙巡查',
      rectified: true,
      supervisorReviewed: true,
      date: '2025-10-18',
      inspector: '王志强',
      issue: '已整改并通过监理复核（不计入预警）。',
    },
  ]);

  // 2. 大兴镇（东丰县 220421）
  const daxingGeo = assembleClusters(
    [
      { idPrefix: 'dx-c', centerLat: 42.615, centerLng: 125.325, rx: 0.084, ry: 0.072, cols: 8, rows: 7, angle: -0.18, lineDensity: 0.62, township: '大兴镇' },
      { idPrefix: 'dx-w', centerLat: 42.545, centerLng: 125.215, rx: 0.058, ry: 0.048, cols: 6, rows: 5, angle: 0.31, lineDensity: 0.48, township: '大兴镇' },
    ],
    202519,
    ['田间路', '土埋管', '预制砼矩形槽排水沟', '箱涵', '格宾石笼'],
    { completed: 0.58, in_progress: 0.28, not_started: 0.14 },
    '东丰县',
    'DF25-DX'
  );
  attachQaRecords(daxingGeo.engineeringFeatures, [
    { kind: 'self_check', category: '箱涵', processIndex: 1, processName: '钢筋绑扎', rectified: false, supervisorReviewed: false, date: '2025-11-07', issue: '箍筋加密区间距偏大，需调整后复检。' },
    { kind: 'parallel_check', category: '土埋管', processIndex: 1, processName: '砂砾垫层', rectified: true, supervisorReviewed: false, date: '2025-11-06', issue: '垫层含泥量复测已整改，待监理审核。' },
    { kind: 'quality_inspection', category: '箱涵', name: '混凝土强度抽检', rectified: false, supervisorReviewed: false, date: '2025-11-08', inspector: '高文博', issue: '回弹局部偏低，待钻芯复测与整改方案。' },
  ]);

  // 3. 横道河镇（东丰县 220421）
  const hengdaoheGeo = assembleClusters(
    [
      { idPrefix: 'hdh-n', centerLat: 42.815, centerLng: 125.605, rx: 0.072, ry: 0.062, cols: 7, rows: 6, angle: 0.22, lineDensity: 0.56, township: '横道河镇' },
      { idPrefix: 'hdh-s', centerLat: 42.505, centerLng: 125.455, rx: 0.056, ry: 0.048, cols: 6, rows: 5, angle: -0.3, lineDensity: 0.48, township: '横道河镇' },
    ],
    202537,
    ['田间路', '土埋管', '预制砼矩形槽排水沟', '过水路面', '翻浆段换填'],
    { completed: 0.72, in_progress: 0.2, not_started: 0.08 },
    '东丰县',
    'DF25-HDH'
  );
  attachQaRecords(hengdaoheGeo.engineeringFeatures, [
    { kind: 'self_check', category: '预制砼矩形槽排水沟', processIndex: 2, processName: '槽体安装', rectified: true, supervisorReviewed: false, date: '2025-11-05', issue: '纵坡高程已微调，待专监审核签字。' },
  ]);

  // 4. 东辽县白泉镇 & 安恕镇（无项目区示范项目，regionCode: 220422）
  const baiquanGeo = assembleClusters(
    [
      { idPrefix: 'bq-e', centerLat: 42.825, centerLng: 125.245, rx: 0.085, ry: 0.064, cols: 7, rows: 6, angle: -0.22, lineDensity: 0.58, township: '白泉镇' },
      { idPrefix: 'bq-w', centerLat: 42.915, centerLng: 124.995, rx: 0.068, ry: 0.054, cols: 6, rows: 5, angle: 0.26, lineDensity: 0.5, township: '白泉镇' },
    ],
    202573,
    ['田间路', '土埋管', '预制砼矩形槽排水沟', '箱涵', '翻浆段换填'],
    { completed: 0.52, in_progress: 0.34, not_started: 0.14 },
    '东辽县',
    'DL25-BQ'
  );
  attachQaRecords(baiquanGeo.engineeringFeatures, [
    { kind: 'self_check', category: '土埋管', processIndex: 2, processName: '管道安装', rectified: false, supervisorReviewed: false, date: '2025-11-07', issue: '承插口密封圈错位，尚未完成返工。' },
    { kind: 'parallel_check', category: '田间路', processIndex: 2, processName: '碎石基层', rectified: false, supervisorReviewed: false, date: '2025-11-08', issue: '弯沉抽检不合格，需翻挖补强。' },
    { kind: 'quality_inspection', category: '预制砼矩形槽排水沟', name: '排水沟边坡巡查', rectified: true, supervisorReviewed: false, date: '2025-11-09', inspector: '郑晓东', issue: '护砌平整度已整改，待监理审核确认。' },
  ]);

  const anshuGeo = assembleClusters(
    [
      { idPrefix: 'as-c', centerLat: 43.095, centerLng: 125.285, rx: 0.082, ry: 0.064, cols: 7, rows: 6, angle: 0.18, lineDensity: 0.58, township: '安恕镇' },
      { idPrefix: 'as-s', centerLat: 42.745, centerLng: 125.045, rx: 0.072, ry: 0.058, cols: 7, rows: 5, angle: -0.25, lineDensity: 0.54, township: '安恕镇' },
    ],
    202589,
    ['田间路', '土埋管', '格宾石笼护岸', '预制砼矩形槽排水沟'],
    { completed: 0.64, in_progress: 0.26, not_started: 0.1 },
    '东辽县',
    'DL25-AS'
  );
  attachQaRecords(anshuGeo.engineeringFeatures, [
    { kind: 'quality_inspection', category: '田间路', name: '机耕路边坡巡查', rectified: false, supervisorReviewed: false, date: '2025-11-08', inspector: '郑晓东', issue: '局部雨水冲刷未回填护坡。' },
  ]);

  // 5. 辽源市跨区排涝配套项目（无区域编码 & 无项目区示范项目）
  const crossGeo = assembleClusters(
    [
      { idPrefix: 'kq-w', centerLat: 42.945, centerLng: 125.195, rx: 0.048, ry: 0.042, cols: 6, rows: 5, angle: 0.22, lineDensity: 0.56, township: '跨区示范片' },
      { idPrefix: 'kq-e', centerLat: 42.785, centerLng: 125.385, rx: 0.052, ry: 0.044, cols: 6, rows: 5, angle: -0.2, lineDensity: 0.54, township: '跨区示范片' },
    ],
    202599,
    ['预制砼矩形槽排水沟', '箱涵', '过水路面', '土埋管'],
    { completed: 0.48, in_progress: 0.36, not_started: 0.16 },
    null,
    'LY25-KQ'
  );
  attachQaRecords(crossGeo.engineeringFeatures, [
    { kind: 'parallel_check', category: '箱涵', processIndex: 2, processName: '混凝土浇筑', rectified: false, supervisorReviewed: false, date: '2025-11-09', issue: '侧墙保护层厚度抽检偏差超标，待整改。' },
  ]);

  // 6. 东丰县改造提升项目（regionCode: 220421，无项目区）
  const upgradeGeo = assembleClusters(
    [
      { idPrefix: 'upg-c', centerLat: 42.665, centerLng: 125.435, rx: 0.078, ry: 0.066, cols: 7, rows: 6, angle: 0.19, lineDensity: 0.56, township: '南屯基镇' },
    ],
    202555,
    ['田间路', '土埋管', '格宾石笼护岸', '箱涵'],
    { completed: 0.65, in_progress: 0.25, not_started: 0.1 },
    '东丰县',
    'DF25-UPG'
  );
  attachQaRecords(upgradeGeo.engineeringFeatures, [
    { kind: 'self_check', index: 0, processIndex: 2, processName: '碎石基层', rectified: false, supervisorReviewed: false, date: '2025-11-06', issue: '局部松散未碾压密实。' },
  ]);

  // 7. 2024 东丰县项目（全部已闭环 -> 预警数为 0，用于展示空态）
  const df2024Geo = assembleClusters(
    [
      { idPrefix: 'd24-n', centerLat: 42.735, centerLng: 125.495, rx: 0.074, ry: 0.064, cols: 7, rows: 6, angle: 0.15, lineDensity: 0.54, township: '小四平镇' },
      { idPrefix: 'd24-s', centerLat: 42.565, centerLng: 125.295, rx: 0.066, ry: 0.056, cols: 6, rows: 5, angle: -0.25, lineDensity: 0.48, township: '小四平镇' },
    ],
    202411,
    ['田间路', '土埋管', '预制砼矩形槽排水沟', '格宾石笼', '过水路面'],
    { completed: 1.0, in_progress: 0, not_started: 0 },
    '东丰县',
    'DF24-XSP'
  );
  attachQaRecords(df2024Geo.engineeringFeatures, [
    { kind: 'self_check', index: 0, processIndex: 3, processName: '面层压实', rectified: true, supervisorReviewed: true, date: '2024-10-12', issue: '已整改并通过监理终验。' },
    { kind: 'quality_inspection', index: 1, name: '竣工质量巡查', rectified: true, supervisorReviewed: true, date: '2024-10-28', inspector: '谢春雨', issue: '全部闭环通过。' },
  ]);

  return {
    cityName: '辽源市',
    projects: [
      {
        id: 'df-2025-hs',
        year: '2025',
        projectType: '高标准农田',
        name: '东丰县2025年高标准农田建设项目',
        regionCode: '220421',
        countyName: '东丰县',
        areaMu: 48200,
        totalInvestmentYuan: 18426500,
        ownerUnit: '东丰县农业农村局',
        towns: '那丹伯镇、大兴镇、横道河镇',
        period: '2025-03 至 2025-11',
        summary: '聚焦黑土地保护与沟渠路林网综合配套，重点提升农田排涝与机械化通行能力。',
        areas: [
          {
            id: 'df-2025-a1',
            name: '一标段',
            areaMu: 28600,
            plannedInvestmentYuan: 10948200,
            towns: '那丹伯镇、大兴镇',
            supervisorUnit: '辽源市恒信建设工程监理有限公司',
            blocks: [
              {
                id: 'ndb-2025',
                name: '那丹伯镇',
                amountYuan: 6295807.12,
                areaMu: 16400,
                contractor: '吉林省润泽水利建筑工程有限公司',
                items: [
                  { name: '土埋管', total: 28, completed: 28 },
                  { name: '格宾石笼', total: 11, completed: 11 },
                  { name: '格宾石笼护岸', total: 10, completed: 10 },
                  { name: '田间路', total: 29, completed: 29 },
                  { name: '箱涵', total: 6, completed: 6 },
                  { name: '翻浆段换填', total: 3, completed: 3 },
                  { name: '过水路面', total: 4, completed: 4 },
                  { name: '预制砼矩形槽排水沟', total: 27, completed: 27 },
                ],
                ...nadanboGeo,
                qualityAlerts: [
                  { id: 'qa-1', title: '路肩压实度专项巡查', level: '监理未审核', latLng: nadanboGeo.engineeringFeatures.find((f) => f.qualityInspections.some((q) => q.name === '路肩压实度专项巡查'))?.centerLatLng || [42.912, 125.638], detail: '路肩边缘已完成补压整改并上传复检照，待监理审核闭合。' },
                  { id: 'qa-2', title: '排水沟外观质量巡查', level: '未整改', latLng: nadanboGeo.engineeringFeatures.find((f) => f.qualityInspections.some((q) => q.name === '排水沟外观质量巡查'))?.centerLatLng || [42.662, 125.548], detail: 'K0+320 处接缝砂浆不饱满且局部渗水，已下发整改通知单。' },
                ],
                managers: [
                  {
                    id: 'm-1',
                    name: '谢春雨',
                    role: '项目负责人',
                    org: '东丰县农业农村局',
                    online: true,
                    track: [[42.935, 125.622], [42.912, 125.636], [42.89, 125.645], [42.868, 125.628]],
                  },
                  {
                    id: 'm-2',
                    name: '王志强',
                    role: '总监理工程师',
                    org: '恒信监理',
                    online: true,
                    track: [[42.695, 125.535], [42.665, 125.55], [42.635, 125.556], [42.615, 125.538]],
                  },
                  {
                    id: 'm-3',
                    name: '赵明辉',
                    role: '标段项目经理',
                    org: '润泽水利建筑',
                    online: false,
                    track: [[42.458, 125.34], [42.444, 125.358], [42.432, 125.37]],
                  },
                ],
                workers: [
                  { id: 'wk-1', name: '李建军', crew: '路基班组', role: '班组长', phone: '138****4512', status: '在岗' },
                  { id: 'wk-2', name: '张德福', crew: '管道班组', role: '管道工', phone: '139****7821', status: '在岗' },
                  { id: 'wk-3', name: '刘玉成', crew: '砌筑班组', role: '瓦工', phone: '137****3309', status: '在岗' },
                  { id: 'wk-4', name: '孙国栋', crew: '质检组', role: '质检员', phone: '150****6194', status: '在岗' },
                  { id: 'wk-5', name: '陈海涛', crew: '机械班组', role: '挖掘机手', phone: '136****2087', status: '轮休' },
                  { id: 'wk-6', name: '周永强', crew: '砌筑班组', role: '钢筋工', phone: '158****9410', status: '在岗' },
                ],
              },
              {
                id: 'dx-2025',
                name: '大兴镇',
                amountYuan: 4652392.88,
                areaMu: 12200,
                contractor: '吉林省润泽水利建筑工程有限公司',
                items: [
                  { name: '土埋管', total: 20, completed: 16 },
                  { name: '格宾石笼', total: 8, completed: 6 },
                  { name: '田间路', total: 18, completed: 14 },
                  { name: '箱涵', total: 5, completed: 4 },
                  { name: '翻浆段换填', total: 4, completed: 3 },
                  { name: '预制砼矩形槽排水沟', total: 19, completed: 15 },
                ],
                ...daxingGeo,
                qualityAlerts: [
                  { id: 'qa-dx-1', title: '混凝土强度抽检', level: '未整改', latLng: daxingGeo.engineeringFeatures[3]?.centerLatLng || [42.62, 125.33], detail: '回弹局部偏低，待钻芯复测与整改方案。' },
                ],
                managers: [
                  { id: 'm-dx-1', name: '高文博', role: '现场监理', org: '恒信监理', online: true, track: [[42.64, 125.31], [42.615, 125.33], [42.59, 125.34]] },
                  { id: 'm-dx-2', name: '林志远', role: '施工员', org: '润泽水利建筑', online: true, track: [[42.56, 125.18], [42.54, 125.205]] },
                ],
                workers: [
                  { id: 'wk-dx-1', name: '杨立新', crew: '路基班组', role: '班组长', phone: '135****8821', status: '在岗' },
                  { id: 'wk-dx-2', name: '马振华', crew: '管道班组', role: '安装工', phone: '138****1190', status: '在岗' },
                  { id: 'wk-dx-3', name: '吴志刚', crew: '混凝土班组', role: '振捣工', phone: '159****3347', status: '在岗' },
                ],
              },
            ],
          },
          {
            id: 'df-2025-a2',
            name: '二标段',
            areaMu: 19600,
            plannedInvestmentYuan: 7478300,
            towns: '横道河镇',
            supervisorUnit: '吉林省安达工程监理咨询有限公司',
            blocks: [
              {
                id: 'hdh-2025',
                name: '横道河镇',
                amountYuan: 7478300,
                areaMu: 19600,
                contractor: '辽源市兴农基础建设有限公司',
                items: [
                  { name: '土埋管', total: 24, completed: 21 },
                  { name: '田间路', total: 22, completed: 19 },
                  { name: '翻浆段换填', total: 6, completed: 5 },
                  { name: '过水路面', total: 5, completed: 5 },
                  { name: '预制砼矩形槽排水沟', total: 25, completed: 21 },
                ],
                ...hengdaoheGeo,
                qualityAlerts: [],
                managers: [
                  { id: 'm-hdh-1', name: '宋佳明', role: '专监', org: '安达监理', online: true, track: [[42.835, 125.58], [42.81, 125.605]] },
                ],
                workers: [
                  { id: 'wk-hdh-1', name: '徐向东', crew: '路基班组', role: '班组长', phone: '139****5520', status: '在岗' },
                  { id: 'wk-hdh-2', name: '胡明哲', crew: '排水班组', role: '砌筑工', phone: '137****6673', status: '在岗' },
                ],
              },
            ],
          },
        ],
      },
      {
        id: 'dl-2025-hs',
        year: '2025',
        projectType: '高标准农田',
        name: '东辽县2025年高标准农田建设项目',
        regionCode: '220422',
        countyName: '东辽县',
        areaMu: 31500,
        totalInvestmentYuan: 11260000,
        ownerUnit: '东辽县农业农村局',
        towns: '白泉镇、安恕镇',
        period: '2025-04 至 2025-11',
        summary: '围绕坡耕地侵蚀沟治理与机耕路升级，本项目未划分项目区，直接按标段下钻监管。',
        areas: [],
        blocks: [
          {
            id: 'bq-2025',
            name: '白泉镇',
            amountYuan: 5842100.5,
            areaMu: 15800,
            contractor: '吉林省丰禾农业工程有限公司',
            items: [
              { name: '土埋管', total: 18, completed: 14 },
              { name: '田间路', total: 20, completed: 14 },
              { name: '箱涵', total: 4, completed: 3 },
              { name: '翻浆段换填', total: 5, completed: 3 },
              { name: '预制砼矩形槽排水沟', total: 21, completed: 15 },
            ],
            ...baiquanGeo,
            qualityAlerts: [
              { id: 'qa-bq-1', title: '排水沟边坡巡查', level: '监理未审核', latLng: baiquanGeo.engineeringFeatures[2]?.centerLatLng || [42.808, 125.258], detail: '护砌平整度已整改，待监理审核确认。' },
            ],
            managers: [
              { id: 'm-bq-1', name: '郑晓东', role: '总监代表', org: '恒信监理', online: true, track: [[42.82, 125.23], [42.8, 125.265]] },
            ],
            workers: [
              { id: 'wk-bq-1', name: '郭庆伟', crew: '路基班组', role: '班组长', phone: '138****9023', status: '在岗' },
              { id: 'wk-bq-2', name: '何志军', crew: '管道班组', role: '管工', phone: '151****4418', status: '在岗' },
            ],
          },
          {
            id: 'as-2025',
            name: '安恕镇',
            amountYuan: 5417899.5,
            areaMu: 15700,
            contractor: '吉林省丰禾农业工程有限公司',
            items: [
              { name: '土埋管', total: 16, completed: 12 },
              { name: '田间路', total: 19, completed: 15 },
              { name: '格宾石笼护岸', total: 7, completed: 5 },
              { name: '预制砼矩形槽排水沟', total: 18, completed: 13 },
            ],
            ...anshuGeo,
            qualityAlerts: [
              { id: 'qa-as-1', title: '机耕路边坡巡查', level: '未整改', latLng: anshuGeo.engineeringFeatures[0]?.centerLatLng || [43.08, 125.28], detail: '局部雨水冲刷未回填护坡。' },
            ],
            managers: [
              { id: 'm-as-1', name: '郑晓东', role: '总监代表', org: '恒信监理', online: true, track: [[43.1, 125.27], [43.08, 125.3]] },
            ],
            workers: [
              { id: 'wk-as-1', name: '冯立国', crew: '路基班组', role: '班组长', phone: '137****2190', status: '在岗' },
              { id: 'wk-as-2', name: '曹志强', crew: '排水班组', role: '瓦工', phone: '139****6641', status: '在岗' },
            ],
          },
        ],
      },
      {
        id: 'ly-2025-cross',
        year: '2025',
        projectType: '高标准农田',
        name: '辽源市2025年跨区排涝配套项目',
        regionCode: '',
        countyName: '',
        areaMu: 9600,
        totalInvestmentYuan: 4120000,
        ownerUnit: '辽源市农业农村局',
        towns: '跨区示范片',
        period: '2025-05 至 2025-11',
        summary: '跨行政区排涝骨干渠系配套，暂未绑定单一县区区域编码且未划分项目区。',
        areas: [],
        blocks: [
          {
            id: 'kq-2025',
            name: '综合示范标段',
            amountYuan: 4120000,
            areaMu: 9600,
            contractor: '辽源市兴农基础建设有限公司',
            items: [
              { name: '预制砼矩形槽排水沟', total: 12, completed: 9 },
              { name: '箱涵', total: 4, completed: 2 },
              { name: '过水路面', total: 3, completed: 2 },
              { name: '土埋管', total: 10, completed: 6 },
            ],
            ...crossGeo,
            qualityAlerts: [],
            managers: [
              { id: 'm-kq-1', name: '韩立伟', role: '现场负责人', org: '兴农基础建设', online: true, track: [[42.95, 125.18], [42.79, 125.38]] },
            ],
            workers: [
              { id: 'wk-kq-1', name: '董长青', crew: '排水班组', role: '班组长', phone: '136****7741', status: '在岗' },
            ],
          },
        ],
      },
      {
        id: 'df-2025-up',
        year: '2025',
        projectType: '高标准农田改造提升',
        name: '东丰县2025年改造提升示范项目',
        regionCode: '220421',
        countyName: '东丰县',
        areaMu: 14800,
        totalInvestmentYuan: 5380000,
        ownerUnit: '东丰县农业农村局',
        towns: '南屯基镇',
        period: '2025-05 至 2025-10',
        summary: '对早期建成的老旧农田排水沟渠与田间道路进行提标扩容改造（无项目区）。',
        areas: [],
        blocks: [
          {
            id: 'ntj-2025',
            name: '南屯基镇',
            amountYuan: 5380000,
            areaMu: 14800,
            contractor: '辽源市兴农基础建设有限公司',
            items: [
              { name: '土埋管', total: 14, completed: 11 },
              { name: '格宾石笼护岸', total: 8, completed: 6 },
              { name: '田间路', total: 15, completed: 12 },
              { name: '箱涵', total: 3, completed: 3 },
            ],
            ...upgradeGeo,
            qualityAlerts: [],
            managers: [
              { id: 'm-ntj-1', name: '韩立伟', role: '项目负责人', org: '兴农基础建设', online: true, track: [[42.68, 125.42], [42.655, 125.448]] },
            ],
            workers: [
              { id: 'wk-ntj-1', name: '董长青', crew: '改造班组', role: '班组长', phone: '136****7741', status: '在岗' },
            ],
          },
        ],
      },
      {
        id: 'df-2024-hs',
        year: '2024',
        projectType: '高标准农田',
        name: '东丰县2024年高标准农田建设项目',
        regionCode: '220421',
        countyName: '东丰县',
        areaMu: 39400,
        totalInvestmentYuan: 15120000,
        ownerUnit: '东丰县农业农村局',
        towns: '小四平镇',
        period: '2024-03 至 2024-11',
        summary: '2024 年度建设项目已全部竣工验收并移交属地乡镇管护，所有质检记录均已闭环。',
        areas: [
          {
            id: 'df-2024-a1',
            name: '一标段',
            areaMu: 39400,
            plannedInvestmentYuan: 15120000,
            towns: '小四平镇',
            supervisorUnit: '辽源市恒信建设工程监理有限公司',
            blocks: [
              {
                id: 'xsp-2024',
                name: '小四平镇',
                amountYuan: 6914200,
                areaMu: 19200,
                contractor: '吉林省润泽水利建筑工程有限公司',
                items: [
                  { name: '土埋管', total: 22, completed: 22 },
                  { name: '格宾石笼', total: 9, completed: 9 },
                  { name: '田间路', total: 24, completed: 24 },
                  { name: '过水路面', total: 4, completed: 4 },
                  { name: '预制砼矩形槽排水沟', total: 21, completed: 21 },
                ],
                ...df2024Geo,
                qualityAlerts: [],
                managers: [
                  { id: 'm-xsp-1', name: '谢春雨', role: '验收负责人', org: '东丰县农业农村局', online: true, track: [[42.75, 125.48], [42.725, 125.51]] },
                ],
                workers: [
                  { id: 'wk-xsp-1', name: '李建军', crew: '管护班组', role: '负责人', phone: '138****4512', status: '已竣工' },
                ],
              },
            ],
          },
        ],
      },
    ],
  };
}
