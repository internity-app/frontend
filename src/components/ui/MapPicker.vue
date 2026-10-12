<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from 'vue';
import * as L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { LocateFixed } from 'lucide-vue-next';
import { Button } from '@/components/ui/button';
import { toast } from '@/lib/toast';
import type { MapCoordinate, MapPoint } from '@/types/map';

const props = withDefaults(defineProps<{
  /** Boleh string karena nilai dari input angka atau respons API bisa berupa teks. */
  latitude?: number | string | null;
  longitude?: number | string | null;
  /** Radius geofence (meter) yang digambar sebagai lingkaran di sekitar titik utama. */
  radius?: number | string | null;
  /** Mode tampilan saja: titik tidak bisa dipindah dan tombol lokasi disembunyikan. */
  readonly?: boolean;
  /** Titik tambahan yang hanya ditampilkan (mis. lokasi check-in dan check-out). */
  points?: MapPoint[];
}>(), {
  latitude: null,
  longitude: null,
  radius: null,
  readonly: false,
  points: () => [],
});

const emit = defineEmits<{
  (e: 'select', value: MapCoordinate): void;
}>();

// Pusat awal peta bila belum ada koordinat: Indonesia
const DEFAULT_CENTER: L.LatLngTuple = [-2.5, 118];
const DEFAULT_ZOOM = 5;
const POINT_ZOOM = 17;

const container = ref<HTMLDivElement | null>(null);

let map: L.Map | null = null;
let marker: L.Marker | null = null;
let circle: L.Circle | null = null;
let pointLayer: L.LayerGroup | null = null;
let resizeObserver: ResizeObserver | null = null;

const mainIcon = L.divIcon({
  className: '',
  html: '<div class="w-5 h-5 rounded-full border-2 border-white bg-teal-internity shadow-md"></div>',
  iconSize: [20, 20],
  iconAnchor: [10, 10],
});

const pointIcon = L.divIcon({
  className: '',
  html: '<div class="w-4 h-4 rounded-full border-2 border-white bg-navy-internity shadow-md"></div>',
  iconSize: [16, 16],
  iconAnchor: [8, 8],
});

const round = (value: number) => Number(value.toFixed(7));

const toNumber = (value: number | string | null | undefined): number | null => {
  if (value === null || value === undefined || value === '') return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
};

const currentPoint = (): L.LatLngTuple | null => {
  const latitude = toNumber(props.latitude);
  const longitude = toNumber(props.longitude);
  if (latitude === null || longitude === null || Math.abs(latitude) > 90 || Math.abs(longitude) > 180) return null;
  return [latitude, longitude];
};

// Penanda perubahan yang berasal dari peta sendiri, supaya peta tidak memusatkan ulang saat klik atau seret
let changedFromMap = false;

const selectCoordinate = (latlng: L.LatLng) => {
  changedFromMap = true;
  emit('select', { latitude: round(latlng.lat), longitude: round(latlng.lng) });
};

const renderMainPoint = () => {
  if (!map) return;

  const center = currentPoint();
  if (center === null) {
    marker?.remove();
    circle?.remove();
    marker = null;
    circle = null;
    return;
  }

  if (!marker) {
    marker = L.marker(center, { icon: mainIcon, draggable: !props.readonly }).addTo(map);
    marker.on('dragend', () => {
      if (marker) selectCoordinate(marker.getLatLng());
    });
  } else {
    marker.setLatLng(center);
  }

  const parsedRadius = toNumber(props.radius);
  const radius = parsedRadius !== null && parsedRadius > 0 ? parsedRadius : null;
  if (radius === null) {
    circle?.remove();
    circle = null;
  } else if (!circle) {
    circle = L.circle(center, { radius, className: 'map-radius-circle', weight: 2 }).addTo(map);
  } else {
    circle.setLatLng(center);
    circle.setRadius(radius);
  }
};

const renderPoints = () => {
  if (!map || !pointLayer) return;
  pointLayer.clearLayers();
  for (const point of props.points) {
    L.marker([point.latitude, point.longitude], { icon: pointIcon })
      .bindTooltip(point.label, { permanent: false })
      .addTo(pointLayer);
  }
};

const fitView = () => {
  if (!map) return;

  const bounds = L.latLngBounds([]);
  const center = currentPoint();
  if (center !== null) {
    bounds.extend(circle ? circle.getBounds() : L.latLng(center));
  }
  for (const point of props.points) bounds.extend([point.latitude, point.longitude]);

  if (!bounds.isValid()) {
    map.setView(DEFAULT_CENTER, DEFAULT_ZOOM);
    return;
  }

  map.fitBounds(bounds, { padding: [32, 32], maxZoom: POINT_ZOOM });
};

const locateMe = () => {
  if (!navigator.geolocation) {
    toast.error('Peramban tidak mendukung pengambilan lokasi.');
    return;
  }
  navigator.geolocation.getCurrentPosition(
    (position) => {
      const latlng = L.latLng(position.coords.latitude, position.coords.longitude);
      selectCoordinate(latlng);
      map?.setView(latlng, POINT_ZOOM);
    },
    () => toast.error('Tidak dapat mengambil lokasi. Izinkan akses lokasi pada peramban.'),
    { enableHighAccuracy: true }
  );
};

onMounted(() => {
  if (!container.value) return;

  map = L.map(container.value, { scrollWheelZoom: false }).setView(DEFAULT_CENTER, DEFAULT_ZOOM);
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 19,
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
  }).addTo(map);
  pointLayer = L.layerGroup().addTo(map);

  if (!props.readonly) {
    map.on('click', (event: L.LeafletMouseEvent) => selectCoordinate(event.latlng));
  }

  renderMainPoint();
  renderPoints();
  fitView();

  // Peta di dalam tab atau dialog perlu dihitung ulang ukurannya saat wadah berubah
  resizeObserver = new ResizeObserver(() => map?.invalidateSize());
  resizeObserver.observe(container.value);
});

// Koordinat berubah dari luar (input angka atau tombol lokasi): pindahkan penanda dan fokuskan peta
watch(() => [props.latitude, props.longitude], () => {
  renderMainPoint();
  if (changedFromMap) {
    changedFromMap = false;
    return;
  }
  const center = currentPoint();
  if (map && center !== null) {
    map.setView(center, Math.max(map.getZoom(), POINT_ZOOM - 2));
  }
});

watch(() => props.radius, () => renderMainPoint());

watch(() => props.points, () => {
  renderPoints();
  fitView();
}, { deep: true });

onBeforeUnmount(() => {
  resizeObserver?.disconnect();
  map?.remove();
  map = null;
  marker = null;
  circle = null;
  pointLayer = null;
});
</script>

<template>
  <div class="space-y-2">
    <div class="relative">
      <div ref="container" class="isolate h-72 w-full overflow-hidden rounded-md border border-slate-200 md:h-96"></div>
      <Button
        v-if="!readonly"
        type="button"
        variant="outline"
        size="sm"
        class="absolute right-3 top-3 z-10 bg-white"
        @click="locateMe"
      >
        <LocateFixed class="w-4 h-4" />
        Gunakan Lokasi Saya
      </Button>
    </div>
    <p v-if="!readonly" class="text-xs text-slate-500">
      Klik peta atau seret penanda untuk menentukan titik lokasi. Latitude dan longitude terisi otomatis.
    </p>
  </div>
</template>
