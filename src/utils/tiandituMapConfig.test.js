import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_TIANDITU_KEY,
  buildTiandituTileUrl,
  getRegionFillColor,
  getTiandituKey,
  getTiandituLayerConfig,
  toLatLng,
} from './tiandituMapConfig.js';

test('getTiandituKey resolves env override or default provided key', () => {
  assert.equal(getTiandituKey({}), DEFAULT_TIANDITU_KEY);
  assert.equal(getTiandituKey({ VITE_TIANDITU_KEY: '  custom-tk  ' }), 'custom-tk');
});

test('buildTiandituTileUrl constructs HTTPS WMTS DataServer URL with tk', () => {
  const url = buildTiandituTileUrl('img_w', DEFAULT_TIANDITU_KEY);
  assert.ok(url.startsWith('https://t{s}.tianditu.gov.cn/DataServer?'));
  assert.ok(url.includes('T=img_w'));
  assert.ok(url.includes('x={x}&y={y}&l={z}'));
  assert.ok(url.includes(`tk=${DEFAULT_TIANDITU_KEY}`));
});

test('getTiandituLayerConfig resolves imagery, vector, and terrain modes with fallback', () => {
  assert.deepEqual(getTiandituLayerConfig('img'), {
    id: 'img',
    label: '卫星影像',
    baseLayer: 'img_w',
    labelLayer: 'cia_w',
  });
  assert.equal(getTiandituLayerConfig('vec').baseLayer, 'vec_w');
  assert.equal(getTiandituLayerConfig('ter').labelLayer, 'cta_w');
  assert.equal(getTiandituLayerConfig('unknown').id, 'img');
});

test('toLatLng converts GeoJSON [lng, lat] to Leaflet [lat, lng] safely', () => {
  assert.deepEqual(toLatLng([125.3245, 43.886841]), [43.886841, 125.3245]);
  assert.deepEqual(toLatLng(null), [43.886841, 125.3245]);
});

test('getRegionFillColor scales fill palette by project density', () => {
  assert.equal(getRegionFillColor(0, 4), '#0F223D');
  assert.equal(getRegionFillColor(1, 4), '#163963');
  assert.equal(getRegionFillColor(2, 4), '#1D568E');
  assert.equal(getRegionFillColor(4, 4), '#0284C7');
});
