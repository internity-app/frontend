const EARTH_RADIUS_METER = 6371000;

const toRadians = (degree: number) => (degree * Math.PI) / 180;

// Rumus haversine, sama dengan GeoHelper::calculateDistance di backend (hasil dalam meter)
export const distanceInMeters = (lat1: number, lng1: number, lat2: number, lng2: number): number => {
  const dLat = toRadians(lat2 - lat1);
  const dLng = toRadians(lng2 - lng1);
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(toRadians(lat1)) * Math.cos(toRadians(lat2)) * Math.sin(dLng / 2) ** 2;
  return 2 * EARTH_RADIUS_METER * Math.asin(Math.sqrt(a));
};

export interface CircleArea {
  name: string;
  latitude: number;
  longitude: number;
  radius_meter: number;
}

export interface NearestAreaResult<T extends CircleArea> {
  area: T;
  distance: number;
  isInside: boolean;
}

// Area terdekat dari titik pengguna; null bila tidak ada area yang dikonfigurasi
export const findNearestArea = <T extends CircleArea>(latitude: number, longitude: number, areas: T[]): NearestAreaResult<T> | null => {
  let nearest: NearestAreaResult<T> | null = null;
  for (const area of areas) {
    const distance = distanceInMeters(latitude, longitude, area.latitude, area.longitude);
    if (!nearest || distance < nearest.distance) {
      nearest = { area, distance, isInside: distance <= area.radius_meter };
    }
  }
  return nearest;
};
