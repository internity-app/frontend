<script lang="ts">
import { FaceLandmarker, FilesetResolver } from '@mediapipe/tasks-vision';

const WASM_BASE = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.0.1/wasm';
const MODEL_URL = 'https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task';

let cachedLandmarkerPromise: Promise<FaceLandmarker> | null = null;

/** Cache singleton FaceLandmarker agar retake foto atau buka ulang kamera tidak mengunduh ulang WASM dan model. */
const getSharedFaceLandmarker = (): Promise<FaceLandmarker> => {
  if (!cachedLandmarkerPromise) {
    cachedLandmarkerPromise = (async () => {
      const vision = await FilesetResolver.forVisionTasks(WASM_BASE);
      const options = {
        outputFaceBlendshapes: true,
        runningMode: 'VIDEO' as const,
        numFaces: 2,
      };
      try {
        return await FaceLandmarker.createFromOptions(vision, { ...options, baseOptions: { modelAssetPath: MODEL_URL, delegate: 'GPU' } });
      } catch {
        return await FaceLandmarker.createFromOptions(vision, { ...options, baseOptions: { modelAssetPath: MODEL_URL, delegate: 'CPU' } });
      }
    })().catch((err) => {
      cachedLandmarkerPromise = null;
      throw err;
    });
  }
  return cachedLandmarkerPromise;
};
</script>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import type { FaceLandmarkerResult } from '@mediapipe/tasks-vision';
import { AlertCircle, Camera, CheckCircle2, Eye, Loader2, MapPin, ScanFace, Smartphone } from '@lucide/vue';
import { Button } from '@/components/ui/button';
import { isMobileDevice } from '@/lib/domain/device';
import type { AttendanceGeofence } from '@/types/Student/Attendances/attendance';

export interface SmartCameraCapture {
  file: File;
  latitude: number;
  longitude: number;
  accuracy: number;
  isMockLocation: boolean;
}

const props = withDefaults(defineProps<{
  isLoading?: boolean;
  autoCapture?: boolean;
  geofences?: AttendanceGeofence[];
}>(), {
  isLoading: false,
  autoCapture: true,
  geofences: () => [],
});

const { t } = useI18n();

const emit = defineEmits<{
  (e: 'capture', result: SmartCameraCapture): void;
}>();

/** Interval minimum inferensi (~15 FPS) agar CPU/GPU perangkat mobile tidak terbebani 60 FPS. */
const DETECT_INTERVAL_MS = 66;
/** Skor eyeBlink saat mata tertutup. */
const BLINK_CLOSED = 0.6;
/** Skor eyeBlink maksimum saat mata terbuka. */
const EYES_OPEN = 0.3;
/** Lebar wajah minimum relatif terhadap lebar frame. */
const MIN_FACE_WIDTH = 0.25;
/** Toleransi frame tanpa wajah sebelum tantangan diulang. */
const FACE_LOST_GRACE_FRAMES = 12;
/** Jeda setelah kedip sebelum foto otomatis diambil. */
const COUNTDOWN_MS = 1000;
/** Variasi akselerometer minimum: HP dipegang manusia, bukan diletakkan. */
const MOTION_STD_DEV = 0.02;

type LivenessStep = 'face' | 'blink' | 'ready';

const videoRef = ref<HTMLVideoElement | null>(null);
const canvasRef = ref<HTMLCanvasElement | null>(null);

const modelState = ref<'loading' | 'ready' | 'error'>('loading');
const cameraError = ref('');
const locationError = ref('');
const location = ref<{ latitude: number; longitude: number; accuracy: number } | null>(null);

const isMobile = isMobileDevice();
const motionValid = ref(!isMobile);

const faceCount = ref(0);
const faceTooSmall = ref(false);
const eyesSeenOpen = ref(false);
const blinked = ref(false);

let landmarker: FaceLandmarker | null = null;
let stream: MediaStream | null = null;
let rafId = 0;
let watchId: number | null = null;
let lostFrames = 0;
let lastVideoTime = -1;
let lastInferTime = 0;
let countdownTimer: ReturnType<typeof setTimeout> | null = null;
let disposed = false;
const motionSamples: number[] = [];

const haversineMeters = (lat1: number, lon1: number, lat2: number, lon2: number): number => {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const earthRadius = 6371000;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return earthRadius * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
};

const closestGeofence = computed(() => {
  const loc = location.value;
  if (!loc || props.geofences.length === 0) return null;
  let best: { geofence: AttendanceGeofence; distance: number } | null = null;
  for (const geofence of props.geofences) {
    const distance = haversineMeters(loc.latitude, loc.longitude, geofence.latitude, geofence.longitude);
    if (!best || distance < best.distance) best = { geofence, distance };
  }
  return best;
});

const isInsideGeofence = computed(() =>
  closestGeofence.value ? closestGeofence.value.distance <= closestGeofence.value.geofence.radius_meter : null
);

const resetChallenge = () => {
  eyesSeenOpen.value = false;
  blinked.value = false;
};

const step = computed<LivenessStep>(() => {
  if (faceCount.value !== 1 || faceTooSmall.value) return 'face';
  if (!blinked.value) return 'blink';
  return 'ready';
});

const canCapture = computed(() =>
  modelState.value === 'ready' &&
  !cameraError.value &&
  step.value === 'ready' &&
  !!location.value &&
  motionValid.value &&
  !props.isLoading
);

const canAutoCapture = computed(() =>
  modelState.value === 'ready' &&
  !cameraError.value &&
  faceCount.value === 1 &&
  blinked.value &&
  !!location.value &&
  motionValid.value &&
  !props.isLoading
);

const isCountingDown = ref(false);
let captureDue = false;
let faceInFrame = false;

const instruction = computed(() => {
  if (faceCount.value > 1) return t('ui.camera.multipleFaces');
  if (faceCount.value === 0) return t('ui.camera.noFace');
  if (faceTooSmall.value) return t('ui.camera.tooFar');
  switch (step.value) {
    case 'blink': return t('ui.camera.blink');
    default:
      if (!location.value) return t('ui.camera.waitingGps');
      if (!motionValid.value) return t('ui.camera.moveDevice');
      return isCountingDown.value ? t('ui.camera.holding') : t('ui.camera.verified');
  }
});

const ovalClass = computed(() => {
  if (faceCount.value > 1) return 'border-red-500';
  if (step.value === 'ready') return 'border-teal-internity';
  if (faceCount.value === 1) return 'border-amber-300';
  return 'border-white/40';
});

const processResult = (result: FaceLandmarkerResult) => {
  const faces = result.faceLandmarks.length;
  faceInFrame = faces === 1;

  if (faceInFrame && captureDue) {
    captureDue = false;
    isCountingDown.value = false;
    capture();
    return;
  }

  if (faces === 0) {
    lostFrames += 1;
    if (lostFrames > FACE_LOST_GRACE_FRAMES) {
      faceCount.value = 0;
      resetChallenge();
    }
    return;
  }

  lostFrames = 0;
  faceCount.value = faces;

  if (faces > 1) {
    resetChallenge();
    return;
  }

  const landmarks = result.faceLandmarks[0];
  const left = landmarks[234];
  const right = landmarks[454];
  if (!left || !right) return;

  const width = Math.abs(right.x - left.x);
  faceTooSmall.value = width < MIN_FACE_WIDTH;
  if (faceTooSmall.value) return;

  const categories = result.faceBlendshapes[0]?.categories ?? [];
  const score = (name: string) => categories.find((c) => c.categoryName === name)?.score ?? 0;
  const blinkLeft = score('eyeBlinkLeft');
  const blinkRight = score('eyeBlinkRight');
  const eyesOpen = blinkLeft < EYES_OPEN && blinkRight < EYES_OPEN;

  if (!blinked.value) {
    if (eyesOpen) eyesSeenOpen.value = true;
    else if (eyesSeenOpen.value && blinkLeft > BLINK_CLOSED && blinkRight > BLINK_CLOSED) blinked.value = true;
  }
};

const loop = () => {
  if (disposed) return;
  const video = videoRef.value;
  const now = performance.now();
  if (landmarker && video && video.readyState >= 2 && video.currentTime !== lastVideoTime && now - lastInferTime >= DETECT_INTERVAL_MS) {
    lastVideoTime = video.currentTime;
    lastInferTime = now;
    processResult(landmarker.detectForVideo(video, now));
  }
  rafId = requestAnimationFrame(loop);
};

const startLocation = () => {
  if (!('geolocation' in navigator)) {
    locationError.value = 'ui.camera.gpsUnsupported';
    return;
  }
  watchId = navigator.geolocation.watchPosition(
    (pos) => {
      location.value = { latitude: pos.coords.latitude, longitude: pos.coords.longitude, accuracy: pos.coords.accuracy };
      locationError.value = '';
    },
    () => {
      locationError.value = 'ui.camera.gpsDenied';
    },
    { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 }
  );
};

const handleMotion = (event: DeviceMotionEvent) => {
  const acc = event.accelerationIncludingGravity;
  if (!acc) return;
  const magnitude = Math.sqrt((acc.x ?? 0) ** 2 + (acc.y ?? 0) ** 2 + (acc.z ?? 0) ** 2);
  motionSamples.push(magnitude);
  if (motionSamples.length > 40) motionSamples.shift();
  if (motionSamples.length < 20) return;

  const mean = motionSamples.reduce((a, b) => a + b, 0) / motionSamples.length;
  const variance = motionSamples.reduce((a, b) => a + (b - mean) ** 2, 0) / motionSamples.length;
  if (Math.sqrt(variance) > MOTION_STD_DEV) motionValid.value = true;
};

const startMotion = () => {
  if (!isMobile) return;
  if (!('DeviceMotionEvent' in window)) {
    motionValid.value = true;
    return;
  }
  window.addEventListener('devicemotion', handleMotion);
};

const startCamera = async () => {
  if (!navigator.mediaDevices?.getUserMedia) {
    cameraError.value = 'ui.camera.httpsRequired';
    return;
  }
  try {
    stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user' }, audio: false });
    if (disposed) {
      stream.getTracks().forEach((track) => track.stop());
      return;
    }
    if (videoRef.value) {
      videoRef.value.srcObject = stream;
      await videoRef.value.play();
    }
  } catch {
    cameraError.value = 'ui.camera.cameraDenied';
  }
};

const loadModel = async () => {
  try {
    const instance = await getSharedFaceLandmarker();
    if (disposed) return;
    landmarker = instance;
    modelState.value = 'ready';
  } catch {
    modelState.value = 'error';
  }
};

const capture = () => {
  const video = videoRef.value;
  const canvas = canvasRef.value;
  const loc = location.value;
  if (!video || !canvas || !loc || !(canCapture.value || canAutoCapture.value)) return;

  canvas.width = video.videoWidth;
  canvas.height = video.videoHeight;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  ctx.save();
  ctx.translate(canvas.width, 0);
  ctx.scale(-1, 1);
  ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
  ctx.restore();

  canvas.toBlob((blob) => {
    if (!blob) return;
    emit('capture', {
      file: new File([blob], `attendance_${Date.now()}.jpg`, { type: 'image/jpeg' }),
      latitude: loc.latitude,
      longitude: loc.longitude,
      accuracy: loc.accuracy,
      isMockLocation: loc.accuracy === 0,
    });
  }, 'image/jpeg', 0.85);
};

const clearCountdown = () => {
  if (countdownTimer) clearTimeout(countdownTimer);
  countdownTimer = null;
  captureDue = false;
  isCountingDown.value = false;
};

watch(canAutoCapture, (ready) => {
  clearCountdown();
  if (!ready || !props.autoCapture) return;
  isCountingDown.value = true;
  countdownTimer = setTimeout(() => {
    countdownTimer = null;
    if (faceInFrame) {
      isCountingDown.value = false;
      capture();
    } else {
      captureDue = true;
    }
  }, COUNTDOWN_MS);
});

onMounted(async () => {
  startLocation();
  startMotion();
  await Promise.all([startCamera(), loadModel()]);
  if (!disposed && modelState.value === 'ready') loop();
});

onBeforeUnmount(() => {
  disposed = true;
  clearCountdown();
  cancelAnimationFrame(rafId);
  stream?.getTracks().forEach((track) => track.stop());
  if (watchId !== null) navigator.geolocation.clearWatch(watchId);
  window.removeEventListener('devicemotion', handleMotion);
  landmarker = null;
});

const reload = () => window.location.reload();
</script>

<template>
  <div class="overflow-hidden rounded-3xl border border-slate-200 bg-slate-950 shadow-md">
    <div class="relative w-full overflow-hidden aspect-3/4 md:aspect-video">
      <video ref="videoRef" class="absolute inset-0 h-full w-full object-cover -scale-x-100" playsinline muted />
      <canvas ref="canvasRef" class="hidden" />

      <div v-if="modelState === 'loading'" class="absolute inset-0 z-20 flex flex-col items-center justify-center gap-2 bg-slate-950 text-white/80">
        <Loader2 class="w-8 h-8 animate-spin text-teal-internity" />
        <span class="text-sm">{{ t('ui.camera.loadingModel') }}</span>
      </div>
      <div v-else-if="modelState === 'error'" class="absolute inset-0 z-20 flex flex-col items-center justify-center gap-3 bg-slate-950 px-6 text-center text-white/80">
        <AlertCircle class="w-8 h-8 text-red-400" />
        <span class="text-sm">{{ t('ui.camera.modelError') }}</span>
        <Button variant="outline" size="sm" @click="reload">{{ t('ui.camera.reload') }}</Button>
      </div>

      <div class="pointer-events-none absolute inset-0 z-10 flex items-center justify-center">
        <div class="h-3/4 aspect-3/4 rounded-full border-4 border-dashed transition-colors duration-300" :class="ovalClass" />
      </div>

      <div v-if="modelState === 'ready'" class="absolute inset-x-4 top-4 z-20 flex flex-col items-center gap-2 text-center">
        <div
          v-if="cameraError || locationError"
          class="inline-flex items-center gap-1.5 rounded-xl bg-red-600/90 px-3.5 py-2 text-xs font-semibold text-white shadow-sm backdrop-blur-xs"
        >
          <AlertCircle class="size-4 shrink-0" />
          <span>{{ t(cameraError || locationError) }}</span>
        </div>

        <div
          v-if="!cameraError"
          class="inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold text-white shadow-md backdrop-blur-xs transition-colors"
          :class="step === 'ready' ? 'bg-teal-internity' : faceCount > 1 ? 'bg-red-600/90' : 'bg-navy-internity/85'"
        >
          <Loader2 v-if="isCountingDown" class="size-4 animate-spin" />
          <Camera v-else-if="step === 'ready'" class="size-4" />
          <Eye v-else-if="faceCount === 1 && !faceTooSmall" class="size-4" />
          <ScanFace v-else class="size-4" />
          <span>{{ instruction }}</span>
        </div>
      </div>
    </div>

    <div class="space-y-4 rounded-t-3xl bg-white p-5">
      <div class="flex flex-wrap items-center justify-center gap-2 text-xs">
        <span
          class="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 font-medium"
          :class="location ? (isInsideGeofence === false ? 'bg-amber-50 text-amber-700' : 'bg-emerald-50 text-emerald-700') : 'bg-amber-50 text-amber-700'"
        >
          <MapPin class="size-3.5 shrink-0" />
          <template v-if="location && closestGeofence">
            {{ closestGeofence.geofence.name }} · {{ Math.round(closestGeofence.distance) }} m / {{ closestGeofence.geofence.radius_meter }} m
          </template>
          <template v-else-if="location">
            {{ t('ui.camera.gpsActive', { accuracy: Math.round(location.accuracy) }) }}
          </template>
          <template v-else>{{ t('ui.camera.searchingGps') }}</template>
        </span>
        <span
          v-if="isMobile"
          class="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 font-medium"
          :class="motionValid ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'"
        >
          <Smartphone class="size-3.5 shrink-0" />
          {{ motionValid ? t('ui.camera.motionVerified') : t('ui.camera.motionHint') }}
        </span>
      </div>

      <div class="flex flex-col items-center gap-2">
        <button
          type="button"
          :disabled="!canCapture"
          class="flex size-20 items-center justify-center rounded-full border-4 transition-all"
          :class="canCapture ? 'cursor-pointer border-navy-internity active:scale-95' : 'cursor-not-allowed border-slate-200'"
          @click="capture"
        >
          <span
            class="flex size-15 items-center justify-center rounded-full transition-colors"
            :class="canCapture ? 'bg-teal-internity text-white' : 'bg-slate-200 text-slate-400'"
          >
            <Loader2 v-if="isLoading || isCountingDown" class="size-6 animate-spin" />
            <CheckCircle2 v-else-if="canCapture" class="size-6" />
            <Eye v-else class="size-6" />
          </span>
        </button>
        <p class="text-xs font-semibold text-slate-500">{{ instruction }}</p>
      </div>
    </div>
  </div>
</template>
