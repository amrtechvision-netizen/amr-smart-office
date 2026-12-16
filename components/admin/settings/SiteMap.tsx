"use client";

import { MapContainer, Marker, TileLayer, useMapEvents } from "react-leaflet";
import L from "leaflet";
import { useEffect } from "react";

import "leaflet/dist/leaflet.css";

interface Props {
  latitude: number;
  longitude: number;
  onLocationChange: (
    latitude: number,
    longitude: number
  ) => void;
}

const markerIcon = L.icon({
  iconUrl:
    "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
  iconRetinaUrl:
    "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png",
  shadowUrl:
    "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",

  iconSize: [25, 41],
  iconAnchor: [12, 41],
});

function LocationMarker({
  latitude,
  longitude,
  onLocationChange,
}: Props) {
  useMapEvents({
    click(event) {
      onLocationChange(
        event.latlng.lat,
        event.latlng.lng
      );
    },
  });

  return (
    <Marker
      position={[latitude, longitude]}
      icon={markerIcon}
      draggable
      eventHandlers={{
        dragend(event) {
          const marker =
            event.target as L.Marker;

          const position =
            marker.getLatLng();

          onLocationChange(
            position.lat,
            position.lng
          );
        },
      }}
    />
  );
}

function MapUpdater({
  latitude,
  longitude,
}: {
  latitude: number;
  longitude: number;
}) {
  const map = useMapEvents({});

  useEffect(() => {
    map.setView(
      [latitude, longitude],
      map.getZoom()
    );
  }, [latitude, longitude, map]);

  return null;
}

export default function SiteMap({
  latitude,
  longitude,
  onLocationChange,
}: Props) {
  return (
    <div className="h-[400px] w-full overflow-hidden rounded-2xl border border-slate-700">

      <MapContainer
        center={[latitude, longitude]}
        zoom={16}
        scrollWheelZoom
        className="h-full w-full"
      >

        <TileLayer
          attribution='&copy; OpenStreetMap contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />

        <MapUpdater
          latitude={latitude}
          longitude={longitude}
        />

        <LocationMarker
          latitude={latitude}
          longitude={longitude}
          onLocationChange={
            onLocationChange
          }
        />

      </MapContainer>

    </div>
  );
}