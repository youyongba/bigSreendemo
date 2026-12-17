/**
 * Deterministic seed data for 第四屏 · 辽源市农田建设数字管理平台 (/screen4).
 * Default selection matches the reference design:
 * 2025 -> 高标准农田 -> 东丰县2025年高标准农田建设项目 -> 一标段 -> 那丹伯镇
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
function buildClusterGeometry(cluster, seed, categories, statusWeights, countyFeat) {
  const rng = createRng(seed);
  const { idPrefix, centerLat, centerLng, rx, ry, cols, rows, township, angle = 0 } = cluster;
  const cosA = Math.cos(angle);
  const sinA = Math.sin(angle);
  const planningPolygons = [];
  const engineeringFeatures = [];

  // Build rotated jittered lattice vertices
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

  // Soft organic multi-lobe mask + strict county-boundary containment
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

  // Add planning polygons (bright mint green)
  let pIdx = 1;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (!activeCells[r][c]) continue;
      const p00 = pts[r][c];
      const p10 = pts[r][c + 1];
      const p11 = pts[r + 1][c + 1];
      const p01 = pts[r + 1][c];
      // Subdivide organically along varied axes for crisp high-density farmland texture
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

  // Add interwoven engineering polylines along active cell edges
  let fIdx = 1;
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
      const category = categories[(fIdx - 1) % categories.length];
      const status = pickStatus();
      const lengthM = Math.round(180 + rng() * 920);
      const isStructure = category === '箱涵' || category === '过水路面' || category === '格宾石笼';
      engineeringFeatures.push({
        id: `${idPrefix}-f-${fIdx}`,
        code: `DF-2025-${String(fIdx).padStart(3, '0')}`,
        name: `${township}${category}${fIdx}号${isStructure ? '段' : ''}`,
        category,
        status,
        township,
        spec: isStructure ? `${Math.max(1, Math.round(lengthM / 220))} 座 / 浆砌现浇` : `全长 ${lengthM} 米`,
        completedRatio: status === 'completed' ? 100 : status === 'in_progress' ? Math.round(45 + rng() * 42) : 0,
        coords: chain,
        showLabel: fIdx <= 6,
      });
      fIdx += 1;
    }
  }

  return { planningPolygons, engineeringFeatures };
}

function assembleClusters(clusters, seedBase, categories, statusWeights, countyName) {
  const countyFeat = getCountyFeature(countyName);
  const planningPolygons = [];
  const engineeringFeatures = [];
  clusters.forEach((cl, idx) => {
    const built = buildClusterGeometry(cl, seedBase + idx * 97, categories, statusWeights, countyFeat);
    planningPolygons.push(...built.planningPolygons);
    engineeringFeatures.push(...built.engineeringFeatures);
  });
  return { planningPolygons, engineeringFeatures };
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
  // 那丹伯镇：3 lush oblique clusters strictly inside 东丰县 real GeoJSON boundary
  const nadanboGeo = assembleClusters(
    [
      { idPrefix: 'ndb-n', centerLat: 42.905, centerLng: 125.635, rx: 0.095, ry: 0.088, cols: 9, rows: 8, angle: 0.28, lineDensity: 0.62, township: '那丹伯镇' },
      { idPrefix: 'ndb-m', centerLat: 42.655, centerLng: 125.545, rx: 0.082, ry: 0.096, cols: 8, rows: 9, angle: -0.24, lineDensity: 0.58, township: '那丹伯镇' },
      { idPrefix: 'ndb-s', centerLat: 42.445, centerLng: 125.355, rx: 0.056, ry: 0.048, cols: 6, rows: 6, angle: 0.36, lineDensity: 0.24, township: '那丹伯镇' },
    ],
    202501,
    NADANBO_CATEGORIES,
    { completed: 1.0, in_progress: 0, not_started: 0 },
    '东丰县'
  );

  // 大兴镇：partial progress (mixed 已完工/施工中/未进场)
  const daxingGeo = assembleClusters(
    [
      { idPrefix: 'dx-c', centerLat: 42.615, centerLng: 125.325, rx: 0.084, ry: 0.072, cols: 8, rows: 7, angle: -0.18, lineDensity: 0.62, township: '大兴镇' },
      { idPrefix: 'dx-w', centerLat: 42.545, centerLng: 125.215, rx: 0.058, ry: 0.048, cols: 6, rows: 5, angle: 0.31, lineDensity: 0.48, township: '大兴镇' },
    ],
    202519,
    ['田间路', '土埋管', '预制砼矩形槽排水沟', '箱涵', '格宾石笼'],
    { completed: 0.58, in_progress: 0.28, not_started: 0.14 },
    '东丰县'
  );

  // 横道河镇：二标段
  const hengdaoheGeo = assembleClusters(
    [
      { idPrefix: 'hdh-n', centerLat: 42.815, centerLng: 125.605, rx: 0.072, ry: 0.062, cols: 7, rows: 6, angle: 0.22, lineDensity: 0.56, township: '横道河镇' },
      { idPrefix: 'hdh-s', centerLat: 42.505, centerLng: 125.455, rx: 0.056, ry: 0.048, cols: 6, rows: 5, angle: -0.3, lineDensity: 0.48, township: '横道河镇' },
    ],
    202537,
    ['田间路', '土埋管', '预制砼矩形槽排水沟', '过水路面', '翻浆段换填'],
    { completed: 0.72, in_progress: 0.2, not_started: 0.08 },
    '东丰县'
  );

  // 东丰县改造提升项目
  const upgradeGeo = assembleClusters(
    [
      { idPrefix: 'upg-c', centerLat: 42.665, centerLng: 125.435, rx: 0.078, ry: 0.066, cols: 7, rows: 6, angle: 0.19, lineDensity: 0.56, township: '南屯基镇' },
    ],
    202555,
    ['田间路', '土埋管', '格宾石笼护岸', '箱涵'],
    { completed: 0.65, in_progress: 0.25, not_started: 0.1 },
    '东丰县'
  );

  // 东辽县白泉镇
  const baiquanGeo = assembleClusters(
    [
      { idPrefix: 'bq-e', centerLat: 42.825, centerLng: 125.245, rx: 0.085, ry: 0.064, cols: 7, rows: 6, angle: -0.22, lineDensity: 0.58, township: '白泉镇' },
      { idPrefix: 'bq-w', centerLat: 42.915, centerLng: 124.995, rx: 0.068, ry: 0.054, cols: 6, rows: 5, angle: 0.26, lineDensity: 0.5, township: '白泉镇' },
    ],
    202573,
    ['田间路', '土埋管', '预制砼矩形槽排水沟', '箱涵', '翻浆段换填'],
    { completed: 0.52, in_progress: 0.34, not_started: 0.14 },
    '东辽县'
  );

  // 2024 东丰县项目
  const df2024Geo = assembleClusters(
    [
      { idPrefix: 'd24-n', centerLat: 42.735, centerLng: 125.495, rx: 0.074, ry: 0.064, cols: 7, rows: 6, angle: 0.15, lineDensity: 0.54, township: '小四平镇' },
      { idPrefix: 'd24-s', centerLat: 42.565, centerLng: 125.295, rx: 0.066, ry: 0.056, cols: 6, rows: 5, angle: -0.25, lineDensity: 0.48, township: '小四平镇' },
    ],
    202411,
    ['田间路', '土埋管', '预制砼矩形槽排水沟', '格宾石笼', '过水路面'],
    { completed: 1.0, in_progress: 0, not_started: 0 },
    '东丰县'
  );

  return {
    cityName: '辽源市',
    projects: [
      {
        id: 'df-2025-hs',
        year: '2025',
        projectType: '高标准农田',
        name: '东丰县2025年高标准农田建设项目',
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
                  { id: 'qa-1', title: '田间路12号段路肩压实度复检', level: '待复核', latLng: [42.912, 125.638], detail: '已完成整改补压，待监理签认。' },
                  { id: 'qa-2', title: '预制砼排水沟7号段接缝勾缝', level: '一般隐患', latLng: [42.662, 125.548], detail: '局部砂浆不饱满，已下发整改单。' },
                ],
                warnings: [
                  { id: 'w-1', type: 'photo_omission', title: '土埋管18号隐蔽验收缺补拍', latLng: [42.888, 125.618], detail: '缺少回填前管底高程举牌影像。' },
                  { id: 'w-2', type: 'overdue_fix', title: '格宾石笼护岸3号收口验收', latLng: [42.638, 125.534], detail: '复验记录超期 2 天未归档。' },
                  { id: 'w-3', type: 'schedule_lag', title: '南片收尾清理巡检提醒', latLng: [42.446, 125.356], detail: '主体已完工，待上传竣工移交单。' },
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
                  { id: 'qa-dx-1', title: '大兴镇箱涵2号混凝土强度抽检', level: '整改中', latLng: [42.62, 125.33], detail: '28天试块待复测上传。' },
                ],
                warnings: [
                  { id: 'w-dx-1', type: 'schedule_lag', title: '田间路9号段进度滞后5%', latLng: [42.548, 125.198], detail: '受近期降雨影响，已增派压路机。' },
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
                warnings: [
                  { id: 'w-hdh-1', type: 'photo_omission', title: '过水路面4号竣工全景待补录', latLng: [42.82, 125.6], detail: '需补传上下游衔接段照片。' },
                ],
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
        countyName: '东辽县',
        areaMu: 31500,
        totalInvestmentYuan: 11260000,
        ownerUnit: '东辽县农业农村局',
        towns: '白泉镇',
        period: '2025-04 至 2025-11',
        summary: '围绕坡耕地侵蚀沟治理与机耕路升级，打造集中连片稳产高产示范区。',
        areas: [
          {
            id: 'dl-2025-a1',
            name: '一标段',
            areaMu: 31500,
            plannedInvestmentYuan: 11260000,
            towns: '白泉镇',
            supervisorUnit: '辽源市恒信建设工程监理有限公司',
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
                  { id: 'qa-bq-1', title: '排水沟边坡护砌平整度偏差', level: '待整改', latLng: [42.808, 125.258], detail: '局部超出允许偏差 6mm。' },
                ],
                warnings: [
                  { id: 'w-bq-1', type: 'schedule_lag', title: '白泉镇西片田间路进度滞后', latLng: [42.905, 124.985], detail: '材料进场延迟 3 天。' },
                ],
                managers: [
                  { id: 'm-bq-1', name: '郑晓东', role: '总监代表', org: '恒信监理', online: true, track: [[42.82, 125.23], [42.8, 125.265]] },
                ],
                workers: [
                  { id: 'wk-bq-1', name: '郭庆伟', crew: '路基班组', role: '班组长', phone: '138****9023', status: '在岗' },
                  { id: 'wk-bq-2', name: '何志军', crew: '管道班组', role: '管工', phone: '151****4418', status: '在岗' },
                ],
              },
            ],
          },
        ],
      },
      {
        id: 'df-2025-up',
        year: '2025',
        projectType: '高标准农田改造提升',
        name: '东丰县2025年改造提升示范项目',
        countyName: '东丰县',
        areaMu: 14800,
        totalInvestmentYuan: 5380000,
        ownerUnit: '东丰县农业农村局',
        towns: '南屯基镇',
        period: '2025-05 至 2025-10',
        summary: '对早期建成的老旧农田排水沟渠与田间道路进行提标扩容改造。',
        areas: [
          {
            id: 'df-2025-up-a1',
            name: '一标段',
            areaMu: 14800,
            plannedInvestmentYuan: 5380000,
            towns: '南屯基镇',
            supervisorUnit: '吉林省安达工程监理咨询有限公司',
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
                warnings: [],
                managers: [
                  { id: 'm-ntj-1', name: '韩立伟', role: '项目负责人', org: '兴农基础建设', online: true, track: [[42.68, 125.42], [42.655, 125.448]] },
                ],
                workers: [
                  { id: 'wk-ntj-1', name: '董长青', crew: '改造班组', role: '班组长', phone: '136****7741', status: '在岗' },
                ],
              },
            ],
          },
        ],
      },
      {
        id: 'df-2024-hs',
        year: '2024',
        projectType: '高标准农田',
        name: '东丰县2024年高标准农田建设项目',
        countyName: '东丰县',
        areaMu: 39400,
        totalInvestmentYuan: 15120000,
        ownerUnit: '东丰县农业农村局',
        towns: '小四平镇',
        period: '2024-03 至 2024-11',
        summary: '2024 年度建设项目已全部竣工验收并移交属地乡镇管护。',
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
                warnings: [],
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
