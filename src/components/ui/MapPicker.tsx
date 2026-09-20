"use client";

import React, { useEffect, useRef, useState } from "react";
import { MapContainer, TileLayer, Marker, Circle, useMapEvents, useMap } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import "leaflet-defaulticon-compatibility/dist/leaflet-defaulticon-compatibility.css";
import "leaflet-defaulticon-compatibility";
import { MapPin, Navigation } from "lucide-react";

// Default center: Indonesia (Jakarta)
const DEFAULT_CENTER: [number, number] = [-6.2088, 106.8456];
const DEFAULT_ZOOM = 13;

interface MapPickerProps {
  latitude?: number;
  longitude?: number;
  radius?: number;
  onLocationSelect: (lat: number, lng: number) => void;
  height?: string;
}

function ClickHandler({ onLocationSelect }: { onLocationSelect: (lat: number, lng: number) => void }) {
  useMapEvents({
    click(e) {
      onLocationSelect(e.latlng.lat, e.latlng.lng);
    },
  });
  return null;
}

function RecenterMap({ lat, lng }: { lat: number; lng: number }) {
  const map = useMap();
  const prevLatRef = useRef<number | undefined>(undefined);
  const prevLngRef = useRef<number | undefined>(undefined);

  useEffect(() => {
    if (lat && lng && (lat !== prevLatRef.current || lng !== prevLngRef.current)) {
      map.setView([lat, lng], map.getZoom(), { animate: true });
      prevLatRef.current = lat;
      prevLngRef.current = lng;
    }
  }, [lat, lng, map]);

  return null;
}

export default function MapPicker({ latitude, longitude, radius, onLocationSelect, height = "350px" }: MapPickerProps) {
  const hasValidCoords = latitude && longitude && !isNaN(latitude) && !isNaN(longitude);
  const center: [number, number] = hasValidCoords ? [latitude, longitude] : DEFAULT_CENTER;
  const [isLocating, setIsLocating] = useState(false);

  const handleGetCurrentLocation = () => {
    if (!navigator.geolocation) return;
    setIsLocating(true);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        onLocationSelect(position.coords.latitude, position.coords.longitude);
        setIsLocating(false);
      },
      () => {
        setIsLocating(false);
      },
      { enableHighAccuracy: true }
    );
  };

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <label className="block text-xs font-medium uppercase tracking-wide text-slate-500">
          <MapPin size={13} className="inline mr-1" />
          Pilih Lokasi di Peta
        </label>
        <button
          type="button"
          onClick={handleGetCurrentLocation}
          disabled={isLocating}
          className="flex items-center gap-1.5 text-xs font-medium text-teal-internity hover:text-teal-internity/80 transition cursor-pointer disabled:opacity-50"
        >
          <Navigation size={13} className={isLocating ? "animate-pulse" : ""} />
          {isLocating ? "Mendeteksi..." : "Lokasi Saat Ini"}
        </button>
      </div>
      <div className="rounded-lg overflow-hidden border border-slate-200 shadow-sm">
        <MapContainer
          center={center}
          zoom={hasValidCoords ? 16 : DEFAULT_ZOOM}
          style={{ height, width: "100%" }}
          scrollWheelZoom={true}
        >
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          <ClickHandler onLocationSelect={onLocationSelect} />
          {hasValidCoords && (
            <>
              <RecenterMap lat={latitude} lng={longitude} />
              <Marker position={[latitude, longitude]} />
              {radius && radius > 0 && (
                <Circle
                  center={[latitude, longitude]}
                  radius={radius}
                  pathOptions={{
                    color: "#0c49c9",
                    fillColor: "#0c49c9",
                    fillOpacity: 0.15,
                    weight: 2,
                  }}
                />
              )}
            </>
          )}
        </MapContainer>
      </div>
      <p className="text-xs text-slate-500 italic">
        Klik pada peta untuk memilih titik koordinat, atau gunakan tombol &ldquo;Lokasi Saat Ini&rdquo;.
      </p>
    </div>
  );
}

