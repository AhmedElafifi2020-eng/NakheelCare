import { useEffect, useRef } from 'react';
import L from 'leaflet';

export const AL_DHAFRA_DEFAULT_LAT = 23.6525;
export const AL_DHAFRA_DEFAULT_LON = 53.7056;

interface FarmLocationMapProps {
  latitude: number;
  longitude: number;
  onChange: (lat: number, lon: number) => void;
}

function createPinIcon() {
  return L.divIcon({
    className: 'nakheel-map-pin',
    html: `<div style="width:32px;height:32px;border-radius:9999px;background:#1F6B43;border:3px solid #FBF9F4;box-shadow:0 4px 10px rgba(0,0,0,0.28);display:flex;align-items:center;justify-content:center;">
      <div style="width:8px;height:8px;border-radius:9999px;background:#E9C46A;"></div>
    </div>`,
    iconSize: [32, 32],
    iconAnchor: [16, 16],
  });
}

export function FarmLocationMap({ latitude, longitude, onChange }: FarmLocationMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markerRef = useRef<L.Marker | null>(null);
  const onChangeRef = useRef(onChange);

  onChangeRef.current = onChange;

  useEffect(() => {
    if (!containerRef.current || mapRef.current) {
      return;
    }

    const map = L.map(containerRef.current, {
      center: [latitude, longitude],
      zoom: 11,
      zoomControl: true,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 18,
    }).addTo(map);

    const marker = L.marker([latitude, longitude], {
      draggable: true,
      icon: createPinIcon(),
    }).addTo(map);

    marker.on('dragend', () => {
      const pos = marker.getLatLng();
      onChangeRef.current(Number(pos.lat.toFixed(6)), Number(pos.lng.toFixed(6)));
    });

    map.on('click', (e: L.LeafletMouseEvent) => {
      const { lat, lng } = e.latlng;
      marker.setLatLng([lat, lng]);
      onChangeRef.current(Number(lat.toFixed(6)), Number(lng.toFixed(6)));
    });

    mapRef.current = map;
    markerRef.current = marker;

    let isMounted = true;
    const resizeTimer = window.setTimeout(() => {
      if (!isMounted || mapRef.current !== map) return;
      map.invalidateSize({ animate: false });
    }, 150);

    return () => {
      isMounted = false;
      window.clearTimeout(resizeTimer);
      map.stop();
      map.remove();
      mapRef.current = null;
      markerRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    const marker = markerRef.current;
    if (!map || !marker) return;

    const current = marker.getLatLng();
    if (
      Math.abs(current.lat - latitude) > 0.00001 ||
      Math.abs(current.lng - longitude) > 0.00001
    ) {
      marker.setLatLng([latitude, longitude]);
      map.panTo([latitude, longitude], { animate: true });
    }
  }, [latitude, longitude]);

  return (
    <div
      ref={containerRef}
      data-testid="farm-location-map"
      className="w-full h-72 sm:h-80 lg:h-[380px] rounded-2xl overflow-hidden border border-[#DFD5C0] bg-[#EAE1CE]"
    />
  );
}
