<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { FaceLandmarker, FilesetResolver, type FaceLandmarkerResult } from '@mediapipe/tasks-vision';
import { AlertCircle, Camera, CheckCircle2, Circle, Loader2, MapPin, ScanFace, Smartphone } from 'lucide-vue-next';
import { Button } from '@/components/ui/button';
import { isMobileDevice } from '@/lib/device';

export interface SmartCameraCapture {
  file: File;
  latitude: number;
  longitude: number;
  accuracy: number;
  // Heuristik frontend lama: akurasi GPS tepat 0 menandakan lokasi tiruan/emulator
  isMockLocation: boolean;
}

const props = withDefaults(defineProps<{
  isLoading?: boolean;
  autoCapture?: boolean;
  captureLabel?: string;
}>(), {
  isLoading: false,
  autoCapture: true,
  captureLabel: 'Ambil Foto',
});

const emit = defineEmits<{
  (e: 'capture', result: SmartCameraCapture): void;
}>();

// Versi wasm harus sama dengan paket @mediapipe/tasks-vision yang terpasang
const WASM_BASE = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.0.1/wasm';
const MODEL_URL = 'https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task';

// Ambang liveness
const BLINK_CLOSED = 0.6;          // skor eyeBlink saat mata tertutup
const EYES_OPEN = 0.3;             // skor eyeBlink maksimum saat mata terbuka
const TURN_LOW = 0.35;             // posisi hidung relatif (0-1) saat kepala menoleh ke satu sisi
const TURN_HIGH = 0.65;            // ... dan ke sisi lainnya
const FRONT_MIN = 0.42;            // rentang posisi hidung saat menghadap depan
const FRONT_MAX = 0.58;
const MIN_FACE_WIDTH = 0.25;       // lebar wajah minimum relatif terhadap lebar frame
const FACE_LOST_GRACE_FRAMES = 12; // toleransi frame tanpa wajah sebelum tantangan diulang
const COUNTDOWN_MS = 2000;         // tahan posisi sebelum foto otomatis diambil
const MOTION_STD_DEV = 0.02;       // variasi akselerometer minimum (HP dipegang manusia, bukan diletakkan)

type LivenessStep = 'face' | 'blink' | 'turn' | 'front' | 'ready';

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
const sawSideA = ref(false);
const sawSideB = ref(false);
const isFrontal = ref(false);

let landmarker: FaceLandmarker | null = null;
let stream: MediaStream | null = null;
let rafId = 0;
let watchId: number | null = null;
let lostFrames = 0;
let lastVideoTime = -1;
let countdownTimer: ReturnType<typeof setTimeout> | null = null;
let disposed = false;
const motionSamples: number[] = [];

const resetChallenge = () => {
  eyesSeenOpen.value = false;
  blinked.value = false;
  sawSideA.value = false;
  sawSideB.value = false;
  isFrontal.value = false;
};

const step = computed<LivenessStep>(() => {
  if (faceCount.value !== 1 || faceTooSmall.value) return 'face';
  if (!blinked.value) return 'blink';
  if (!(sawSideA.value && sawSideB.value)) return 'turn';
  if (!isFrontal.value) return 'front';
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

const isCountingDown = ref(false);

const instruction = computed(() => {
  if (faceCount.value > 1) return 'Terdeteksi lebih dari 1 wajah. Pastikan hanya Anda di kamera.';
  if (faceCount.value === 0) return 'Arahkan wajah Anda ke dalam bingkai';
  if (faceTooSmall.value) return 'Dekatkan wajah ke kamera';
  switch (step.value) {
    case 'blink': return 'Kedipkan mata Anda';
    case 'turn': return 'Tolehkan kepala perlahan ke kiri dan ke kanan';
    case 'front': return 'Hadap lurus ke kamera dengan mata terbuka';
    default:
      if (!location.value) return 'Menunggu lokasi GPS...';
      if (!motionValid.value) return 'Gerakkan HP Anda sedikit';
      return isCountingDown.value ? 'Tahan posisi, foto diambil...' : 'Wajah terverifikasi';
  }
});

const checklist = computed(() => [
  { label: 'Wajah terdeteksi', done: faceCount.value === 1 && !faceTooSmall.value },
  { label: 'Berkedip', done: blinked.value },
  { label: 'Menoleh kiri & kanan', done: sawSideA.value && sawSideB.value },
  { label: 'Hadap depan', done: step.value === 'ready' },
]);

const ovalClass = computed(() => {
  if (faceCount.value > 1) return 'border-red-500';
  if (step.value === 'ready') return 'border-emerald-400';
  if (faceCount.value === 1) return 'border-amber-300';
  return 'border-white/40';
});

// Satu frame hasil deteksi -> perbarui tahapan tantangan liveness
const processResult = (result: FaceLandmarkerResult) => {
  const faces = result.faceLandmarks.length;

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

  // Wajah lain masuk frame: tantangan diulang agar tidak bisa digantikan orang/foto lain
  if (faces > 1) {
    resetChallenge();
    return;
  }

  const landmarks = result.faceLandmarks[0];
  const left = landmarks[234];
  const right = landmarks[454];
  const nose = landmarks[1];
  if (!left || !right || !nose) return;

  const width = Math.abs(right.x - left.x);
  faceTooSmall.value = width < MIN_FACE_WIDTH;
  if (faceTooSmall.value) return;

  const ratio = (nose.x - Math.min(left.x, right.x)) / width;
  const categories = result.faceBlendshapes[0]?.categories ?? [];
  const score = (name: string) => categories.find((c) => c.categoryName === name)?.score ?? 0;
  const blinkLeft = score('eyeBlinkLeft');
  const blinkRight = score('eyeBlinkRight');
  const eyesOpen = blinkLeft < EYES_OPEN && blinkRight < EYES_OPEN;

  if (!blinked.value) {
    // Kedip sah = mata terlihat terbuka lalu tertutup (foto diam tidak bisa memenuhinya)
    if (eyesOpen) eyesSeenOpen.value = true;
    else if (eyesSeenOpen.value && blinkLeft > BLINK_CLOSED && blinkRight > BLINK_CLOSED) blinked.value = true;
  } else if (!(sawSideA.value && sawSideB.value)) {
    if (ratio < TURN_LOW) sawSideA.value = true;
    if (ratio > TURN_HIGH) sawSideB.value = true;
  }

  isFrontal.value = ratio >= FRONT_MIN && ratio <= FRONT_MAX && eyesOpen;
};

const loop = () => {
  if (disposed) return;
  const video = videoRef.value;
  if (landmarker && video && video.readyState >= 2 && video.currentTime !== lastVideoTime) {
    lastVideoTime = video.currentTime;
    processResult(landmarker.detectForVideo(video, performance.now()));
  }
  rafId = requestAnimationFrame(loop);
};

const startLocation = () => {
  if (!('geolocation' in navigator)) {
    locationError.value = 'Peramban tidak mendukung GPS.';
    return;
  }
  watchId = navigator.geolocation.watchPosition(
    (pos) => {
      location.value = { latitude: pos.coords.latitude, longitude: pos.coords.longitude, accuracy: pos.coords.accuracy };
      locationError.value = '';
    },
    () => {
      locationError.value = 'Akses lokasi ditolak. Aktifkan GPS dan izinkan lokasi pada peramban.';
    },
    { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 }
  );
};

// Sensor gerak: HP yang dipegang tangan selalu bergetar sedikit; HP yang diletakkan diam di depan foto tidak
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
    cameraError.value = 'Kamera tidak dapat diakses (membutuhkan koneksi HTTPS).';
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
    cameraError.value = 'Akses kamera ditolak. Izinkan kamera pada peramban Anda.';
  }
};

const loadModel = async () => {
  try {
    const vision = await FilesetResolver.forVisionTasks(WASM_BASE);
    const options = {
      outputFaceBlendshapes: true,
      runningMode: 'VIDEO' as const,
      numFaces: 2,
    };
    try {
      landmarker = await FaceLandmarker.createFromOptions(vision, { ...options, baseOptions: { modelAssetPath: MODEL_URL, delegate: 'GPU' } });
    } catch {
      // Sebagian perangkat tidak mendukung GPU delegate
      landmarker = await FaceLandmarker.createFromOptions(vision, { ...options, baseOptions: { modelAssetPath: MODEL_URL, delegate: 'CPU' } });
    }
    if (disposed) {
      landmarker.close();
      landmarker = null;
      return;
    }
    modelState.value = 'ready';
  } catch {
    modelState.value = 'error';
  }
};

const capture = () => {
  const video = videoRef.value;
  const canvas = canvasRef.value;
  const loc = location.value;
  if (!video || !canvas || !loc || !canCapture.value) return;

  canvas.width = video.videoWidth;
  canvas.height = video.videoHeight;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  // Hasil foto dicerminkan agar sama dengan pratinjau yang dilihat pengguna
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
  isCountingDown.value = false;
};

// Foto otomatis setelah semua syarat terpenuhi dan posisi ditahan; batal bila syarat lepas
watch(canCapture, (ready) => {
  clearCountdown();
  if (!ready || !props.autoCapture) return;
  isCountingDown.value = true;
  countdownTimer = setTimeout(() => {
    isCountingDown.value = false;
    capture();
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
  landmarker?.close();
  landmarker = null;
});

const reload = () => window.location.reload();
</script>

<template>
  <div class="space-y-4">
    <div class="relative w-full overflow-hidden rounded-2xl bg-slate-900 aspect-3/4 md:aspect-video">
      <video ref="videoRef" class="absolute inset-0 h-full w-full object-cover -scale-x-100" playsinline muted />
      <canvas ref="canvasRef" class="hidden" />

      <div v-if="modelState === 'loading'" class="absolute inset-0 z-20 flex flex-col items-center justify-center gap-2 bg-slate-900 text-white/80">
        <Loader2 class="w-8 h-8 animate-spin" />
        <span class="text-sm">Memuat pendeteksi wajah...</span>
      </div>
      <div v-else-if="modelState === 'error'" class="absolute inset-0 z-20 flex flex-col items-center justify-center gap-3 bg-slate-900 px-6 text-center text-white/80">
        <AlertCircle class="w-8 h-8 text-red-400" />
        <span class="text-sm">Pendeteksi wajah gagal dimuat. Periksa koneksi internet lalu coba lagi.</span>
        <Button variant="outline" size="sm" @click="reload">Muat Ulang</Button>
      </div>

      <!-- Bingkai panduan wajah -->
      <div class="pointer-events-none absolute inset-0 z-10 flex items-center justify-center">
        <div class="h-3/4 aspect-3/4 rounded-full border-4 border-dashed transition-colors duration-300" :class="ovalClass" />
      </div>

      <!-- Status -->
      <div v-if="modelState === 'ready'" class="absolute inset-x-0 top-3 z-20 flex flex-col items-center gap-2 px-3 text-center">
        <span v-if="cameraError" class="flex items-center gap-1.5 rounded-full bg-red-600/90 px-3 py-1.5 text-xs font-medium text-white">
          <AlertCircle class="w-3.5 h-3.5" /> {{ cameraError }}
        </span>
        <span v-else-if="locationError" class="flex items-center gap-1.5 rounded-full bg-red-600/90 px-3 py-1.5 text-xs font-medium text-white">
          <MapPin class="w-3.5 h-3.5" /> {{ locationError }}
        </span>
        <span
          v-if="!cameraError"
          class="flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-semibold text-white"
          :class="step === 'ready' ? 'bg-emerald-600/90' : faceCount > 1 ? 'bg-red-600/90' : 'bg-black/60'"
        >
          <Loader2 v-if="isCountingDown" class="w-4 h-4 animate-spin" />
          <CheckCircle2 v-else-if="step === 'ready'" class="w-4 h-4" />
          <ScanFace v-else class="w-4 h-4" />
          {{ instruction }}
        </span>
      </div>
    </div>

    <!-- Daftar pemeriksaan -->
    <ul class="grid grid-cols-2 gap-2 sm:grid-cols-4">
      <li
        v-for="item in checklist"
        :key="item.label"
        class="flex items-center gap-2 rounded-lg border px-3 py-2 text-xs font-semibold"
        :class="item.done ? 'border-emerald-200 bg-emerald-50 text-emerald-700' : 'border-slate-200 bg-white text-slate-500'"
      >
        <CheckCircle2 v-if="item.done" class="w-4 h-4 shrink-0" />
        <Circle v-else class="w-4 h-4 shrink-0" />
        {{ item.label }}
      </li>
    </ul>

    <div class="flex flex-wrap gap-2 text-xs">
      <span class="flex items-center gap-1.5 rounded-full px-3 py-1" :class="location ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'">
        <MapPin class="w-3.5 h-3.5" />
        <template v-if="location">GPS aktif (akurasi ±{{ Math.round(location.accuracy) }} m)</template>
        <template v-else>Mencari lokasi GPS...</template>
      </span>
      <span v-if="isMobile" class="flex items-center gap-1.5 rounded-full px-3 py-1" :class="motionValid ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'">
        <Smartphone class="w-3.5 h-3.5" />
        {{ motionValid ? 'Sensor gerak terverifikasi' : 'Pegang HP dengan tangan dan gerakkan sedikit' }}
      </span>
    </div>

    <Button v-if="!autoCapture" variant="navy" class="w-full" :disabled="!canCapture" @click="capture">
      <Loader2 v-if="isLoading" class="w-4 h-4 animate-spin" />
      <Camera v-else class="w-4 h-4" />
      {{ captureLabel }}
    </Button>
  </div>
</template>
