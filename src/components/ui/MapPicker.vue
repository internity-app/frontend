<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import * as L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { LocateFixed } from 'lucide-vue-next';
import { Button } from '@/components/ui/button';
import { toast } from '@/lib/toast';
import type { MapCoordinate, MapPoint, MapPointKind } from '@/types/map';

const { t } = useI18n();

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
  /** Judul tooltip titik utama (mis. nama kantor); tanpa ini titik utama tidak punya tooltip. */
  mainLabel?: string;
  mainDetails?: string[];
  /** Keterangan tooltip lingkaran radius. */
  radiusLabel?: string;
}>(), {
  latitude: null,
  longitude: null,
  radius: null,
  readonly: false,
  points: () => [],
  mainLabel: undefined,
  mainDetails: () => [],
  radiusLabel: undefined,
});

const emit = defineEmits<{
  (e: 'select', value: MapCoordinate): void;
}>();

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

const POINT_COLORS: Record<MapPointKind | 'default', string> = {
  default: 'text-navy-internity',
  checkIn: 'text-emerald-500',
  checkOut: 'text-amber-500',
};

const PIN_WIDTH = 28;
const PIN_HEIGHT = 36;

/** Pin peta dengan ujung bawah tepat di koordinat; pin yang berimpit digeser ke kiri dan kanan supaya keduanya tetap terlihat. */
const pinIcon = (colorClass: string, anchorX: number) => L.divIcon({
  className: '',
  html: `<svg class="${colorClass} drop-shadow-md" width="${PIN_WIDTH}" height="${PIN_HEIGHT}" viewBox="0 0 24 31" xmlns="http://www.w3.org/2000/svg"><path fill="currentColor" stroke="#ffffff" stroke-width="1.5" d="M12 .75C5.8.75.75 5.8.75 12c0 8.4 11.25 18.25 11.25 18.25S23.25 20.4 23.25 12C23.25 5.8 18.2.75 12 .75z"/><circle cx="12" cy="12" r="4.5" fill="#ffffff"/></svg>`,
  iconSize: [PIN_WIDTH, PIN_HEIGHT],
  iconAnchor: [anchorX, PIN_HEIGHT],
});

const pointIcon = (kind: MapPointKind | undefined, anchorX: number) => pinIcon(POINT_COLORS[kind ?? 'default'], anchorX);

/** Mode tampilan saja memakai pin untuk titik utama, sedangkan form pemilih koordinat tetap memakai titik bulat. */
const mainPinIcon = pinIcon('text-teal-internity', PIN_WIDTH / 2);

/** Isi tooltip dibuat dari teks biasa agar nama dari backend tidak dibaca sebagai HTML. */
const buildContent = (title: string, lines: string[]): HTMLElement => {
  const wrapper = document.createElement('div');
  const heading = document.createElement('div');
  heading.className = 'font-bold';
  heading.textContent = title;
  wrapper.appendChild(heading);
  for (const line of lines) {
    const row = document.createElement('div');
    row.textContent = line;
    wrapper.appendChild(row);
  }
  return wrapper;
};

/** Tooltip muncul saat kursor diarahkan dan saat diketuk di layar sentuh, sehingga tidak perlu popup terpisah. */
const bindInfo = (layer: L.Layer, title: string, lines: string[], options: L.TooltipOptions = { direction: 'top', offset: [0, -PIN_HEIGHT] }) => {
  layer.unbindTooltip();
  layer.bindTooltip(buildContent(title, lines), options);
};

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

/** Penanda perubahan yang berasal dari peta sendiri, supaya peta tidak memusatkan ulang saat klik atau seret. */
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
    marker = L.marker(center, { icon: props.readonly ? mainPinIcon : mainIcon, draggable: !props.readonly }).addTo(map);
    marker.on('dragend', () => {
      if (marker) selectCoordinate(marker.getLatLng());
    });
  } else {
    marker.setLatLng(center);
  }

  if (props.mainLabel) {
    bindInfo(marker, props.mainLabel, props.mainDetails);
  } else {
    marker.unbindTooltip();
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

  if (circle && props.radiusLabel) {
    bindInfo(circle, props.radiusLabel, [], { direction: 'top', sticky: true });
  } else {
    circle?.unbindTooltip();
  }
};

const renderPoints = () => {
  if (!map || !pointLayer) return;
  pointLayer.clearLayers();
  for (const point of props.points) {
    const overlaps = props.points.some(other => other !== point && other.latitude === point.latitude && other.longitude === point.longitude);
    const centerX = PIN_WIDTH / 2;
    const anchorX = overlaps ? (point.kind === 'checkOut' ? centerX - 12 : centerX + 12) : centerX;
    const pointMarker = L.marker([point.latitude, point.longitude], { icon: pointIcon(point.kind, anchorX) });
    bindInfo(pointMarker, point.label, point.details ?? []);
    pointMarker.addTo(pointLayer);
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
    toast.error(t('ui.map.geolocationUnsupported'));
    return;
  }
  navigator.geolocation.getCurrentPosition(
    (position) => {
      const latlng = L.latLng(position.coords.latitude, position.coords.longitude);
      selectCoordinate(latlng);
      map?.setView(latlng, POINT_ZOOM);
    },
    () => toast.error(t('ui.map.geolocationFailed')),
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

  /** Peta di dalam tab atau dialog perlu dihitung ulang ukurannya saat wadah berubah. */
  resizeObserver = new ResizeObserver(() => map?.invalidateSize());
  resizeObserver.observe(container.value);
});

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

watch(() => [props.radius, props.mainLabel, props.mainDetails, props.radiusLabel], () => renderMainPoint(), { deep: true });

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
        {{ t('ui.map.useMyLocation') }}
      </Button>
    </div>
    <p v-if="!readonly" class="text-xs text-slate-500">
      {{ t('ui.map.hint') }}
    </p>
  </div>
</template>
