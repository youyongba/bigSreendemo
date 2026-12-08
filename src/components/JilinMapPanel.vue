<script setup>
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import * as echarts from 'echarts';
import { AlertTriangle, ChevronRight } from 'lucide-vue-next';
import { JILIN_GEO_JSON } from '../data/jilinGeo.js';
import { JILIN_CITY_GEO_MAP } from '../data/jilinSubMaps.js';
import {
  calcMapCountyStats,
  calcMapOverlayPoints,
  getCountyGeoJson,
} from '../utils/dashboardCalculations.js';

const props = defineProps({
  projects: { type: Array, required: true },
  cityStats: { type: Array, required: true },
  selectedYear: { type: [String, Number], required: true },
  activeLevel: { type: Number, required: true }, // 1 | 2 | 3
  selectedCity: { type: String, default: null },
  selectedCounty: { type: String, default: null },
});

const emit = defineEmits([
  'select-city',
  'select-county',
  'select-project',
  'go-level',
  'open-rectify-detail',
]);

const chartRef = ref(null);
let chartInstance = null;
let chartResizeObserver = null;
const registeredMaps = new Set();

const showSafetyPoints = ref(false);
const showRecorderPoints = ref(false);
const showTownships = ref(true);
const showRectifyPoints = ref(true);

const overlay = computed(() => calcMapOverlayPoints(props.projects));

const summary = computed(() => {
  const totalCount = props.projects.length;
  const totalAreaMu = props.projects.reduce((s, p) => s + p.areaMu, 0);
  const totalInvestmentYi =
    props.projects.reduce((s, p) => s + p.totalInvestment, 0) / 10000;
  return {
    totalCount,
    totalAreaMu: Math.round(totalAreaMu * 10) / 10,
    totalInvestmentYi: Math.round(totalInvestmentYi * 100) / 100,
  };
});

// 与视觉稿配色一致的吉林省9地市默认绿青阶梯填充色
const CITY_FILL_MAP = {
  长春市: '#3FD39A',
  吉林市: '#296564',
  松原市: '#276060',
  白城市: '#388D86',
  四平市: '#3C9B92',
  辽源市: '#2E746F',
  通化市: '#368780',
  白山市: '#34837C',
  延边朝鲜族自治州: '#378D85',
};

function ensureMapRegistered() {
  if (!registeredMaps.has('jilin')) {
    echarts.registerMap('jilin', JILIN_GEO_JSON);
    registeredMaps.add('jilin');
  }

  if (props.activeLevel === 2 && props.selectedCity && JILIN_CITY_GEO_MAP[props.selectedCity]) {
    const key = `city-${props.selectedCity}`;
    if (!registeredMaps.has(key)) {
      echarts.registerMap(key, JILIN_CITY_GEO_MAP[props.selectedCity]);
      registeredMaps.add(key);
    }
    return key;
  }

  if (props.activeLevel === 3 && props.selectedCity && props.selectedCounty) {
    const key = `county-${props.selectedCity}-${props.selectedCounty}`;
    if (!registeredMaps.has(key)) {
      const countyGeo = getCountyGeoJson(props.selectedCity, props.selectedCounty);
      if (countyGeo) {
        echarts.registerMap(key, countyGeo);
        registeredMaps.add(key);
        return key;
      }
    } else {
      return key;
    }
  }

  return 'jilin';
}

function renderMap() {
  if (!chartInstance) return;
  const mapName = ensureMapRegistered();
  const isProvince = props.activeLevel === 1;
  const isCity = props.activeLevel === 2;
  const isCounty = props.activeLevel === 3;

  let mapData = [];
  if (isProvince) {
    mapData = props.cityStats.map((c) => ({
      name: c.name,
      value: c.value,
      totalInvestment: c.totalInvestment,
      areaMu: c.areaMu,
      inProgressCount: c.inProgressCount,
      pendingRectifyCount: c.pendingRectifyCount,
      itemStyle: {
        areaColor: CITY_FILL_MAP[c.name] ?? '#358982',
      },
    }));
  } else if (isCity && props.selectedCity) {
    mapData = calcMapCountyStats(props.projects, props.selectedCity).map((c, idx) => ({
      ...c,
      itemStyle: {
        areaColor: c.value > 0 ? '#3CD098' : idx % 2 === 0 ? '#2D726C' : '#255D5B',
      },
    }));
  } else if (isCounty && props.selectedCounty) {
    mapData = [
      {
        name: props.selectedCounty,
        value: props.projects.length,
        totalInvestment: summary.value.totalInvestmentYi * 10000,
        areaMu: summary.value.totalAreaMu,
        pendingRectifyCount: overlay.value.rectificationPoints.length,
        itemStyle: {
          areaColor: '#369489',
        },
      },
    ];
  }

  const projectScatter =
    !isProvince || showSafetyPoints.value || showRecorderPoints.value
      ? props.projects.map((p) => ({
          name: p.name,
          value: [...p.coords, p.totalInvestment],
          kind: 'project',
          projectId: p.id,
          city: p.city,
          county: p.county,
          status: p.status,
          areaMu: p.areaMu,
          progressPercent: p.progressPercent,
          itemStyle: {
            color:
              p.status === '施工中'
                ? '#39F8D3'
                : p.status === '待验收'
                  ? '#FBBF24'
                  : '#2DD4BF',
            borderColor: '#031513',
            borderWidth: 1.5,
          },
        }))
      : [];

  const safetyScatter = showSafetyPoints.value
    ? overlay.value.safetyPoints.map((sp) => ({
        name: sp.name,
        value: [...sp.coords, 1],
        kind: 'safety',
        township: sp.township,
        status: sp.status,
        detail: sp.detail,
        projectName: sp.projectName,
        itemStyle: {
          color: sp.status === '待整改' ? '#FB7185' : '#FBBF24',
          borderColor: '#031513',
          borderWidth: 1.2,
        },
      }))
    : [];

  const recorderScatter = showRecorderPoints.value
    ? overlay.value.recorderPoints.map((rp) => ({
        name: rp.name,
        value: [...rp.coords, 1],
        kind: 'recorder',
        township: rp.township,
        online: rp.online,
        deviceCode: rp.deviceCode,
        projectName: rp.projectName,
        itemStyle: {
          color: rp.online ? '#43FFE1' : '#64748B',
          borderColor: '#031513',
          borderWidth: 1.2,
        },
      }))
    : [];

  const townshipScatter =
    (isCity || isCounty) && showTownships.value
      ? overlay.value.townships.map((tw) => ({
          name: tw.name,
          value: [...tw.coords, tw.areaMu],
          kind: 'township',
          county: tw.county,
          areaMu: tw.areaMu,
          progressPercent: tw.progressPercent,
          itemStyle: {
            color: '#67E8F9',
            borderColor: '#031513',
            borderWidth: 1.5,
          },
        }))
      : [];

  const rectifyScatter =
    (isCity || isCounty) && showRectifyPoints.value
      ? overlay.value.rectificationPoints.map((rect) => ({
          name: `${rect.township} · ${rect.title}`,
          value: [...rect.coords, 1],
          kind: 'rectify',
          source: rect.source,
          detail: rect.detail,
          county: rect.county,
          township: rect.township,
          itemStyle: {
            color: '#F43F5E',
            borderColor: '#FFE4E6',
            borderWidth: 1.5,
          },
        }))
      : [];

  const series = [
    {
      name: isProvince ? '地市分布' : isCity ? '区县分布' : '县域边界',
      type: 'map',
      geoIndex: 0,
      data: mapData,
    },
    {
      name: '项目节点',
      type: 'scatter',
      coordinateSystem: 'geo',
      symbol: 'circle',
      symbolSize: isProvince ? 9 : 12,
      data: projectScatter,
      zlevel: 2,
    },
    {
      name: '安全措施点位',
      type: 'scatter',
      coordinateSystem: 'geo',
      symbol: 'triangle',
      symbolSize: 10,
      data: safetyScatter,
      zlevel: 3,
    },
    {
      name: '记录仪在线点位',
      type: 'scatter',
      coordinateSystem: 'geo',
      symbol: 'rect',
      symbolSize: 8,
      data: recorderScatter,
      zlevel: 3,
    },
  ];

  if (isCity || isCounty) {
    series.push({
      name: '乡镇点位',
      type: 'scatter',
      coordinateSystem: 'geo',
      symbol: 'pin',
      symbolSize: 18,
      label: {
        show: true,
        formatter: '{b}',
        position: 'top',
        color: '#E6FAF5',
        fontSize: 10,
        backgroundColor: 'rgba(3, 22, 20, 0.84)',
        padding: [2, 5],
        borderRadius: 3,
      },
      data: townshipScatter,
      zlevel: 4,
    });

    if (rectifyScatter.length > 0) {
      series.push({
        name: '待整改提示点位',
        type: 'effectScatter',
        coordinateSystem: 'geo',
        symbolSize: 12,
        showEffectOn: 'render',
        rippleEffect: {
          brushType: 'stroke',
          scale: 3.2,
          period: 4,
        },
        data: rectifyScatter,
        zlevel: 5,
      });
    }
  }

  const option = {
    backgroundColor: 'transparent',
    tooltip: {
      trigger: 'item',
      backgroundColor: 'rgba(3, 22, 20, 0.96)',
      borderColor: '#25917E',
      borderWidth: 1,
      textStyle: {
        color: '#E6FAF5',
        fontSize: 12,
        fontFamily: 'Noto Sans SC, sans-serif',
      },
      formatter: (params) => {
        const d = params.data;
        if (!d) return params.name ?? '';

        if (d.kind === 'project') {
          const valArr = Array.isArray(d.value) ? d.value : [0, 0, 0];
          return [
            `<div style="font-weight:600;color:#F0FFFC;margin-bottom:3px">${params.name}</div>`,
            `<div style="color:#8ACBC0">所属区县：${d.county} · 状态：<span style="color:#39F8D3">${d.status}</span></div>`,
            `<div style="color:#CBECE6">总投资：<b>${valArr[2]}</b> 万元 · 规模：<b>${d.areaMu}</b> 万亩</div>`,
            `<div style="color:#8ACBC0">施工进度：${d.progressPercent}%</div>`,
          ].join('');
        }
        if (d.kind === 'safety') {
          return [
            `<div style="font-weight:600;color:#FBBF24;margin-bottom:3px">安全措施点位 · ${params.name}</div>`,
            `<div style="color:#CBECE6">乡镇：${d.township} · 状态：<span style="color:${d.status === '待整改' ? '#FB7185' : '#34D399'}">${d.status}</span></div>`,
            `<div style="color:#8ACBC0">${d.detail}</div>`,
          ].join('');
        }
        if (d.kind === 'recorder') {
          return [
            `<div style="font-weight:600;color:#43FFE1;margin-bottom:3px">记录仪点位 · ${params.name}</div>`,
            `<div style="color:#CBECE6">设备编码：${d.deviceCode} · 状态：${d.online ? '在线回传' : '离线'}</div>`,
            `<div style="color:#8ACBC0">所属乡镇：${d.township}</div>`,
          ].join('');
        }
        if (d.kind === 'township') {
          return [
            `<div style="font-weight:600;color:#67E8F9;margin-bottom:3px">${d.county} · ${params.name}</div>`,
            `<div style="color:#CBECE6">建设规模：<b>${d.areaMu}</b> 万亩 · 进度：<b>${d.progressPercent}%</b></div>`,
          ].join('');
        }
        if (d.kind === 'rectify') {
          return [
            `<div style="font-weight:600;color:#FB7185;margin-bottom:3px">待整改提示 · ${d.source}</div>`,
            `<div style="color:#F0FFFC">${params.name}</div>`,
            `<div style="color:#CBECE6">${d.detail}</div>`,
          ].join('');
        }

        return [
          `<div style="font-weight:600;color:#F0FFFC;margin-bottom:3px">${params.name}</div>`,
          `<div style="color:#CBECE6">项目数量：<b>${d.value ?? 0}</b> 个</div>`,
          `<div style="color:#CBECE6">总投资：<b>${d.totalInvestment ?? 0}</b> 万元 · <b>${d.areaMu ?? 0}</b> 万亩</div>`,
          d.pendingRectifyCount > 0
            ? `<div style="color:#FB7185;margin-top:2px">待整改提醒：${d.pendingRectifyCount} 项</div>`
            : `<div style="color:#78B3A9;font-size:11px;margin-top:2px">${isProvince ? '点击下钻至地市二级' : isCity ? '点击进入县级三级地图' : '县域内详细点位视图'}</div>`,
        ].join('');
      },
    },
    geo: {
      map: mapName,
      roam: true,
      layoutCenter: ['50%', '48%'],
      layoutSize: isCounty ? '82%' : '90%',
      regions: mapData.map((item) => ({
        name: item.name,
        itemStyle: item.itemStyle,
      })),
      label: {
        show: true,
        color: '#F2FFFC',
        fontSize: isCounty ? 12 : 11,
        fontFamily: 'Noto Sans SC, sans-serif',
        textShadowColor: 'rgba(2, 16, 14, 0.92)',
        textShadowBlur: 4,
      },
      emphasis: {
        label: { show: true, color: '#FFFFFF', fontWeight: 600 },
        itemStyle: {
          areaColor: '#43E6AA',
          borderColor: '#92FFEB',
          borderWidth: 1.6,
        },
      },
      itemStyle: {
        areaColor: '#34837C',
        borderColor: '#76FBE1',
        borderWidth: isCounty ? 1.5 : 1.1,
        shadowColor: '#114A43',
        shadowOffsetX: -3,
        shadowOffsetY: 9,
        shadowBlur: 2,
      },
    },
    series,
  };

  chartInstance.setOption(option, true);
}

const handleResize = () => {
  chartInstance?.resize();
};

onMounted(() => {
  if (!chartRef.value) return;
  chartInstance = echarts.init(chartRef.value);
  chartInstance.on('click', (params) => {
    const d = params.data;
    if (d?.kind === 'project' && d.projectId) {
      const found = props.projects.find((proj) => proj.id === d.projectId);
      if (found) {
        emit('select-project', found);
      }
      return;
    }
    if (d?.kind === 'rectify') {
      emit('open-rectify-detail');
      return;
    }
    if (params.seriesType === 'map' && params.name) {
      if (props.activeLevel === 1) {
        emit('select-city', params.name);
      } else if (props.activeLevel === 2) {
        emit('select-county', params.name);
      }
    }
  });
  renderMap();
  window.addEventListener('resize', handleResize);
  if (typeof ResizeObserver !== 'undefined') {
    chartResizeObserver = new ResizeObserver(() => {
      chartInstance?.resize();
    });
    chartResizeObserver.observe(chartRef.value);
  }
});

watch(
  () => [
    props.projects,
    props.cityStats,
    props.activeLevel,
    props.selectedCity,
    props.selectedCounty,
    showSafetyPoints.value,
    showRecorderPoints.value,
    showTownships.value,
    showRectifyPoints.value,
  ],
  () => {
    renderMap();
  },
  { deep: true }
);

onBeforeUnmount(() => {
  window.removeEventListener('resize', handleResize);
  chartResizeObserver?.disconnect();
  chartResizeObserver = null;
  chartInstance?.dispose();
  chartInstance = null;
});
</script>

<template>
  <section
    data-testid="jilin-map-panel"
    class="relative flex flex-col flex-1 min-h-[380px] overflow-hidden"
  >
    <!-- 中心轨道光环底图（视觉稿同款双层圆环光晕） -->
    <div
      class="pointer-events-none absolute inset-0 flex items-center justify-center overflow-hidden"
      aria-hidden="true"
    >
      <div class="relative w-[640px] max-w-[94%] aspect-[582/432] flex items-center justify-center">
        <div
          class="absolute inset-[14%] rounded-full bg-radial from-[#15695C]/34 via-[#0B3C35]/16 to-transparent blur-xl"
        />
        <img
          src="/assets/aistudio/_____0469e397.png"
          alt=""
          class="w-full h-full object-contain opacity-80 select-none"
        />
      </div>
    </div>

    <!-- 下钻面包屑与图层开关（仅在二级/三级或悬浮时展示，保持一级大屏居中视觉纯净） -->
    <div
      v-if="activeLevel >= 2"
      class="relative z-10 flex flex-wrap items-center justify-between gap-2 px-3 py-1.5 bg-[#031715]/90 border border-[#1E6E62]/80 shadow-[0_6px_20px_rgba(0,0,0,0.55)] rounded-[4px] mx-auto mt-1 text-[11px] shrink-0 backdrop-blur-sm"
    >
      <div class="flex items-center gap-1 text-[#A7DDD3]">
        <button
          type="button"
          class="hover:text-[#5FFCE0] transition-colors cursor-pointer"
          @click="emit('go-level', 1)"
        >
          吉林省（一级）
        </button>
        <template v-if="activeLevel >= 2 && selectedCity">
          <ChevronRight class="w-3 h-3 text-[#4CC9B2]" aria-hidden="true" />
          <button
            type="button"
            :class="[
              'hover:text-[#5FFCE0] transition-colors cursor-pointer',
              activeLevel === 2 ? 'font-semibold text-[#5FFCE0]' : 'text-[#A7DDD3]',
            ]"
            @click="emit('go-level', 2)"
          >
            {{ selectedCity }}（二级）
          </button>
        </template>
        <template v-if="activeLevel === 3 && selectedCounty">
          <ChevronRight class="w-3 h-3 text-[#4CC9B2]" aria-hidden="true" />
          <span class="font-semibold text-[#7BFFDF]">
            {{ selectedCounty }}（三级县域）
          </span>
        </template>
      </div>

      <div class="flex flex-wrap items-center gap-1.5 shrink-0">
        <button
          type="button"
          :class="[
            'inline-flex items-center gap-1 px-2 py-0.5 rounded-[2px] border text-[10px] transition-colors cursor-pointer',
            showSafetyPoints
              ? 'bg-[#2C240B]/85 border-[#F5C74D]/65 text-[#FFE596]'
              : 'bg-[#041816] border-[#1F6157] text-[#7DAFA6]',
          ]"
          @click="showSafetyPoints = !showSafetyPoints"
        >
          <span class="w-1.5 h-1.5 rounded-full bg-[#F5C74D]" aria-hidden="true" />
          <span>安全措施 ({{ overlay.counts.safetyTotal }})</span>
        </button>

        <button
          type="button"
          :class="[
            'inline-flex items-center gap-1 px-2 py-0.5 rounded-[2px] border text-[10px] transition-colors cursor-pointer',
            showRecorderPoints
              ? 'bg-[#093E36]/85 border-[#38F7D2]/65 text-[#9BFCEB]'
              : 'bg-[#041816] border-[#1F6157] text-[#7DAFA6]',
          ]"
          @click="showRecorderPoints = !showRecorderPoints"
        >
          <span class="w-1.5 h-1.5 rounded-sm bg-[#38F7D2]" aria-hidden="true" />
          <span>记录仪 ({{ overlay.counts.onlineRecorderCount }})</span>
        </button>

        <button
          type="button"
          :class="[
            'inline-flex items-center gap-1 px-2 py-0.5 rounded-[2px] border text-[10px] transition-colors cursor-pointer',
            showTownships
              ? 'bg-[#083A44]/85 border-[#5EE7FF]/65 text-[#BCEFFF]'
              : 'bg-[#041816] border-[#1F6157] text-[#7DAFA6]',
          ]"
          @click="showTownships = !showTownships"
        >
          <span class="w-1.5 h-1.5 rounded-full bg-[#5EE7FF]" aria-hidden="true" />
          <span>乡镇 ({{ overlay.counts.townshipTotal }})</span>
        </button>

        <button
          v-if="overlay.counts.rectificationTotal > 0"
          type="button"
          :class="[
            'inline-flex items-center gap-1 px-2 py-0.5 rounded-[2px] border text-[10px] transition-colors cursor-pointer',
            showRectifyPoints
              ? 'bg-[#361119]/85 border-rose-400/70 text-rose-200'
              : 'bg-[#041816] border-[#1F6157] text-[#7DAFA6]',
          ]"
          @click="showRectifyPoints = !showRectifyPoints"
        >
          <span class="w-1.5 h-1.5 rounded-full bg-rose-400" aria-hidden="true" />
          <span>待整改 ({{ overlay.counts.rectificationTotal }})</span>
        </button>
      </div>
    </div>

    <!-- 二级/三级页面：有待整改数据时主动提示 -->
    <div
      v-if="activeLevel >= 2 && overlay.rectificationPoints.length > 0"
      data-testid="map-rectify-alert"
      class="relative z-10 flex items-center justify-between gap-2 px-3 py-1 bg-[#2A0E14]/90 border border-rose-400/55 rounded-[4px] mx-auto mt-1 text-[11px] text-rose-200 shrink-0 backdrop-blur-sm"
    >
      <div class="flex items-center gap-1.5 min-w-0">
        <AlertTriangle class="w-3.5 h-3.5 text-rose-400 shrink-0" aria-hidden="true" />
        <span class="truncate">
          待整改提示：当前区域存在 <strong class="font-num">{{ overlay.rectificationPoints.length }}</strong> 处待整改点位
          （{{ overlay.rectificationPoints.map((r) => `${r.township}:${r.title}`).slice(0, 2).join('；') }}）
        </span>
      </div>
      <button
        type="button"
        class="text-[#6DFCE0] hover:text-white underline whitespace-nowrap shrink-0 cursor-pointer"
        @click="emit('open-rectify-detail')"
      >
        查看整改台账
      </button>
    </div>

    <!-- ECharts Map Viewport -->
    <div class="relative z-10 flex-1 min-h-[260px]">
      <div
        ref="chartRef"
        data-testid="echarts-jilin-map"
        class="w-full h-full min-h-[260px]"
      />
    </div>
  </section>
</template>
