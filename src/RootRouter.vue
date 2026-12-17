<template>
  <ExpoProjectScreen v-if="inExpoProject" />
  <App v-else />
</template>

<script setup>
import { onBeforeUnmount, onMounted, provide, ref } from 'vue';
import App from './App.vue';
import ExpoProjectScreen from './expo/ExpoProjectScreen.vue';
import { isExpoRoute } from './expo/expoLogic.js';

const LEGACY_TITLE = '吉农全档 · 吉林省高标准农田建设全档案大屏';
const EXPO_TITLE = '农田建设监管大屏 · 项目标段 GIS 监管';

const inExpoProject = ref(
  typeof window !== 'undefined'
    ? isExpoRoute(window.location.pathname, window.location.hash)
    : false
);

function syncRoute() {
  const match = isExpoRoute(window.location.pathname, window.location.hash);
  inExpoProject.value = match;
  document.title = match ? EXPO_TITLE : LEGACY_TITLE;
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
