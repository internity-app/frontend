// Absensi wajah hanya diizinkan dari perangkat seluler (kamera depan + GPS + sensor gerak), mengikuti frontend lama
export const isMobileDevice = (): boolean => {
  if (typeof navigator === 'undefined') return false;
  const byUserAgent = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
  // iPadOS terbaru melapor sebagai Mac; kenali lewat layar sentuh
  const isTouchMac = /Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1;
  return byUserAgent || isTouchMac;
};

type MotionPermissionState = 'granted' | 'denied' | 'unsupported';

interface DeviceMotionEventWithPermission {
  requestPermission?: () => Promise<'granted' | 'denied'>;
}

/**
 * iOS mewajibkan izin sensor gerak yang diminta dari gestur pengguna (klik).
 * Android/peramban lain tidak memerlukan izin sehingga dianggap granted.
 */
export const requestMotionPermission = async (): Promise<MotionPermissionState> => {
  if (typeof window === 'undefined' || !('DeviceMotionEvent' in window)) return 'unsupported';

  const motionEvent: typeof DeviceMotionEvent & DeviceMotionEventWithPermission = window.DeviceMotionEvent;
  if (typeof motionEvent.requestPermission !== 'function') return 'granted';

  try {
    return await motionEvent.requestPermission();
  } catch {
    return 'denied';
  }
};
