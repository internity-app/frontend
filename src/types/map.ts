export interface MapCoordinate {
  latitude: number;
  longitude: number;
}

export interface MapPoint extends MapCoordinate {
  label: string;
}
