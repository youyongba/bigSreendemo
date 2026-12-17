<template>
  <Screen4Dashboard v-if="activeRoute === 'screen4'" />
  <ExpoProjectScreen v-else-if="activeRoute === 'expo'" />
  <App v-else />
</template>

<script setup>
import { onBeforeUnmount, onMounted, provide, ref } from 'vue';
import App from './App.vue';
import ExpoProjectScreen from './expo/ExpoProjectScreen.vue';
import Screen4Dashboard from './screen4/Screen4Dashboard.vue';
import { isExpoRoute } from './expo/expoLogic.js';
import { isScreen4Route, SCREEN4_TITLE } from './screen4/screen4Logic.js';

const LEGACY_TITLE = '吉农全档 · 吉林省高标准农田建设全档案大屏';
const EXPO_TITLE = '农田建设监管大屏 · 项目标段 GIS 监管';

function resolveRoute() {
  if (typeof window === 'undefined') return 'legacy';
  const { pathname, hash } = window.location;
  if (isScreen4Route(pathname, hash)) return 'screen4';
  if (isExpoRoute(pathname, hash)) return 'expo';
  return 'legacy';
}

const activeRoute = ref(resolveRoute());

function syncRoute() {
  const next = resolveRoute();
  activeRoute.value = next;
  if (next === 'screen4') document.title = SCREEN4_TITLE;
  else if (next === 'expo') document.title = EXPO_TITLE;
  else document.title = LEGACY_TITLE;
}

function navigate(path) {
  try {
    window.history.pushState({}, '', path);
  } catch {
    window.location.hash = path.startsWith('/') ? `#${path}` : path;
  }
  syncRoute();
}

provide('navigate', navigate);

onMounted(() => {
  syncRoute();
  window.addEventListener('popstate', syncRoute);
  window.addEventListener('hashchange', syncRoute);
});

onBeforeUnmount(() => {
  window.removeEventListener('popstate', syncRoute);
  window.removeEventListener('hashchange', syncRoute);
});
</script>
