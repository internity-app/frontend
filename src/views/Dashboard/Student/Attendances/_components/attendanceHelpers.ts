export const formatAttendanceTime = (value: string | null | undefined): string =>
  value ? new Date(value).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }) : '-';

export const formatAttendanceDate = (value: string | null | undefined): string =>
  value ? new Date(value).toLocaleDateString('id-ID', { weekday: 'short', day: '2-digit', month: 'short', year: 'numeric' }) : '-';

// Tautan peta untuk memeriksa koordinat absensi
export const mapsUrl = (latitude: string | number | null, longitude: string | number | null): string | null =>
  latitude !== null && longitude !== null && latitude !== '' && longitude !== ''
    ? `https://www.google.com/maps?q=${latitude},${longitude}`
    : null;
