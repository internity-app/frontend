<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import jsQR from 'jsqr';
import { AlertCircle, Flashlight, Keyboard, Loader2, SwitchCamera } from '@lucide/vue';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';

const PAIRING_PATH = /\/pair\/([A-Za-z0-9_-]{1,64})\/?$/;
const BARE_CODE = /^[A-Za-z0-9_-]{4,64}$/;

const pairingCodeFromScan = (text: string): string | null => {
  const value = text.trim();
  try {
    const match = new URL(value).pathname.match(PAIRING_PATH);
    if (match) return match[1] ?? null;
  } catch {
  }
  return BARE_CODE.test(value) ? value : null;
};

interface TorchTrackCapabilities extends MediaTrackCapabilities {
  torch?: boolean;
}

interface TorchConstraintSet extends MediaTrackConstraintSet {
  torch?: boolean;
}

defineProps<{
  open: boolean;
}>();

const emit = defineEmits<{
  (e: 'update:open', value: boolean): void;
  (e: 'scan', code: string): void;
  (e: 'manual'): void;
}>();

const { t } = useI18n();

type ScanStatus = 'starting' | 'scanning' | 'cameraDenied' | 'cameraUnavailable' | 'notPairingCode';

const video = ref<HTMLVideoElement | null>(null);
const status = ref<ScanStatus>('starting');
const facingMode = ref<'environment' | 'user'>('environment');
const canToggleTorch = ref(false);
const isTorchOn = ref(false);
const canvas = document.createElement('canvas');
let stream: MediaStream | null = null;
let frame = 0;

const isError = computed(() => status.value === 'cameraDenied' || status.value === 'cameraUnavailable' || status.value === 'notPairingCode');

const pillMessage = computed(() => {
  if (status.value === 'scanning') return t('pairing.scan.description');
  return t(`pairing.scan.${status.value}`);
});

const stop = () => {
  cancelAnimationFrame(frame);
  stream?.getTracks().forEach((track) => track.stop());
  stream = null;
  canToggleTorch.value = false;
  isTorchOn.value = false;
};

const tick = () => {
  const el = video.value;
  if (!el) return;

  if (el.readyState >= el.HAVE_ENOUGH_DATA && el.videoWidth > 0) {
    const scale = Math.min(1, 480 / el.videoWidth);
    canvas.width = Math.round(el.videoWidth * scale);
    canvas.height = Math.round(el.videoHeight * scale);
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (ctx) {
      ctx.drawImage(el, 0, 0, canvas.width, canvas.height);
      const image = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const result = jsQR(image.data, image.width, image.height, { inversionAttempts: 'dontInvert' });
      if (result?.data) {
        const code = pairingCodeFromScan(result.data);
        if (code) {
          emit('scan', code);
          return;
        }
        status.value = 'notPairingCode';
      }
    }
  }
  frame = requestAnimationFrame(tick);
};

const start = async (el: HTMLVideoElement) => {
  stop();
  status.value = 'starting';
  try {
    stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: facingMode.value } });
  } catch (error) {
    status.value = error instanceof DOMException && error.name === 'NotAllowedError' ? 'cameraDenied' : 'cameraUnavailable';
    return;
  }
  if (!video.value) {
    stop();
    return;
  }
  el.srcObject = stream;
  try {
    await el.play();
  } catch {
    status.value = 'cameraUnavailable';
    stop();
    return;
  }

  const videoTrack = stream.getVideoTracks()[0];
  if (videoTrack && typeof videoTrack.getCapabilities === 'function') {
    const caps = videoTrack.getCapabilities() as TorchTrackCapabilities;
    canToggleTorch.value = Boolean(caps.torch);
  }

  status.value = 'scanning';
  tick();
};

const toggleCamera = () => {
  facingMode.value = facingMode.value === 'environment' ? 'user' : 'environment';
  if (video.value) void start(video.value);
};

const toggleTorch = async () => {
  const videoTrack = stream?.getVideoTracks()[0];
  if (!videoTrack || !canToggleTorch.value) return;
  const next = !isTorchOn.value;
  try {
    await videoTrack.applyConstraints({
      advanced: [{ torch: next } as TorchConstraintSet],
    });
    isTorchOn.value = next;
  } catch {
    canToggleTorch.value = false;
  }
};

const handleManual = () => {
  emit('update:open', false);
  emit('manual');
};

watch(video, (el) => {
  if (el) void start(el);
  else stop();
});

onBeforeUnmount(stop);
</script>

<template>
  <Dialog :open="open" @update:open="emit('update:open', $event)">
    <DialogContent class="sm:max-w-md">
      <DialogHeader>
        <DialogTitle>{{ t('pairing.scan.title') }}</DialogTitle>
        <DialogDescription>{{ t('pairing.scan.description') }}</DialogDescription>
      </DialogHeader>

      <div class="relative aspect-square w-full overflow-hidden rounded-2xl bg-slate-950">
        <video ref="video" class="h-full w-full object-cover" playsinline muted />

        <div class="pointer-events-none absolute inset-0 flex items-center justify-center">
          <div class="qr-cutout relative size-56 rounded-2xl">
            <span class="absolute left-0 top-0 size-7 rounded-tl-2xl border-l-4 border-t-4 border-teal-internity" />
            <span class="absolute right-0 top-0 size-7 rounded-tr-2xl border-r-4 border-t-4 border-teal-internity" />
            <span class="absolute bottom-0 left-0 size-7 rounded-bl-2xl border-b-4 border-l-4 border-teal-internity" />
            <span class="absolute bottom-0 right-0 size-7 rounded-br-2xl border-b-4 border-r-4 border-teal-internity" />

            <div
              v-if="status === 'scanning'"
              class="qr-scan-line absolute inset-x-3 top-2 h-0.5 rounded-full bg-teal-internity shadow-md shadow-teal-internity"
            />
          </div>
        </div>

        <div class="absolute right-3 top-3 z-10 flex items-center gap-1.5">
          <Button
            v-if="canToggleTorch"
            type="button"
            variant="ghost"
            size="icon-sm"
            :title="t('pairing.scan.toggleFlash')"
            class="rounded-full bg-black/50 text-white backdrop-blur-xs hover:bg-black/70 hover:text-amber-300"
            :class="isTorchOn ? 'text-amber-300' : ''"
            @click="toggleTorch"
          >
            <Flashlight class="size-4" />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            :title="t('pairing.scan.switchCamera')"
            class="rounded-full bg-black/50 text-white backdrop-blur-xs hover:bg-black/70 hover:text-white"
            @click="toggleCamera"
          >
            <SwitchCamera class="size-4" />
          </Button>
        </div>

        <div v-if="status === 'starting'" class="absolute inset-0 z-10 flex items-center justify-center bg-slate-950/60">
          <Loader2 class="size-8 animate-spin text-teal-internity" />
        </div>

        <div class="absolute inset-x-4 bottom-4 z-10">
          <div
            role="status"
            class="flex items-center justify-center gap-2 rounded-xl border px-3.5 py-2 text-center text-xs font-medium backdrop-blur-xs"
            :class="isError ? 'border-red-400/40 bg-red-950/80 text-red-100' : 'border-white/15 bg-black/65 text-white'"
          >
            <AlertCircle v-if="isError" class="size-4 shrink-0 text-red-300" />
            <span>{{ pillMessage }}</span>
          </div>
        </div>
      </div>

      <DialogFooter class="sm:justify-stretch">
        <Button type="button" variant="outline" class="w-full rounded-xl" @click="handleManual">
          <Keyboard class="size-4" />
          <span>{{ t('pairing.scan.manual') }}</span>
        </Button>
      </DialogFooter>
    </DialogContent>
  </Dialog>
</template>

<style scoped>
.qr-cutout {
  box-shadow: 0 0 0 9999px rgba(2, 6, 23, 0.58);
}

.qr-scan-line {
  animation: qr-scan-sweep 1.8s ease-in-out infinite alternate;
}

@keyframes qr-scan-sweep {
  from {
    transform: translateY(0);
  }
  to {
    transform: translateY(12.75rem);
  }
}

@media (prefers-reduced-motion: reduce) {
  .qr-scan-line {
    animation: none;
    top: 50%;
  }
}
</style>
