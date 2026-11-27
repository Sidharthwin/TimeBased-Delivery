import { useEffect, useMemo } from "react";
import { MapContainer, Marker, TileLayer, useMap, useMapEvents } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

// Centre of India, used before any location is chosen.
const INDIA = { lat: 22.5, lng: 79.0 };

// A CSS-drawn pin, so no marker image files are needed.
const pinIcon = L.divIcon({
  className: "map-pin",
  html: '<span class="map-pin-head"></span><span class="map-pin-shadow"></span>',
  iconSize: [34, 46],
  iconAnchor: [17, 44],
});

function ClickToPick({ onPick }) {
  useMapEvents({
    click(event) {
      onPick({ lat: event.latlng.lat, lng: event.latlng.lng });
    },
  });
  return null;
}

// Move the view when the chosen point changes from outside the map (GPS, PIN search).
function FollowPoint({ point, zoom }) {
  const map = useMap();
  useEffect(() => {
    if (point) map.flyTo([point.lat, point.lng], Math.max(map.getZoom(), zoom), { duration: 0.6 });
  }, [map, point, zoom]);
  return null;
}

// Click anywhere or drag the pin to choose a spot. OpenStreetMap tiles, no API key.
export default function MapPicker({ point, onPick, zoom = 15 }) {
  const hasPoint = Number.isFinite(point?.lat) && Number.isFinite(point?.lng);
  const position = useMemo(() => (hasPoint ? { lat: point.lat, lng: point.lng } : null), [hasPoint, point?.lat, point?.lng]);

  const markerHandlers = useMemo(
    () => ({
      dragend(event) {
        const { lat, lng } = event.target.getLatLng();
        onPick({ lat, lng });
      },
    }),
    [onPick]
  );

  return (
    <MapContainer
      className="map-picker"
      center={position || INDIA}
      zoom={position ? zoom : 5}
      scrollWheelZoom={false}
      attributionControl
    >
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
        maxZoom={19}
      />
      <ClickToPick onPick={onPick} />
      <FollowPoint point={position} zoom={zoom} />
      {position && <Marker position={position} icon={pinIcon} draggable eventHandlers={markerHandlers} />}
    </MapContainer>
  );
}
