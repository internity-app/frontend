export interface MapCoordinate {
  latitude: number;
  longitude: number;
}

/**
 * Jenis titik menentukan warna penanda; tanpa jenis dipakai warna bawaan.
 */
export type MapPointKind = 'checkIn' | 'checkOut';

export interface MapPoint extends MapCoordinate {
  label: string;
  kind?: MapPointKind;
  /** Baris keterangan tambahan yang tampil di tooltip dan popup. */
  details?: string[];
}
