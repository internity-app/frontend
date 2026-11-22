export interface MapCoordinate {
  latitude: number;
  longitude: number;
}

export type MapPointKind = 'checkIn' | 'checkOut';

export interface MapPoint extends MapCoordinate {
  label: string;
  kind?: MapPointKind;
  details?: string[];
}
