"use client";

import { JSX, useEffect, useImperativeHandle, useRef, useState } from "react";
import { Map as MapLibre } from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import "map-gl-style-switcher/dist/map-gl-style-switcher.css";
import { applyFrenchLabels, styles } from "@/lib/map/config";
import useLocalStorage from "@/lib/hooks/useLocalStorage";
import { useGeolocationContext } from "@/lib/context/GeolocationContext";

interface MapProps {
  ref?: React.Ref<MapLibre | null>;
  disableInteractions?: boolean;
  onMapReady?: (map: MapLibre | null) => void;
}

export default function Map({
  ref,
  disableInteractions,
  onMapReady,
}: MapProps): JSX.Element {
  const mapContainer = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<MapLibre | null>(null);
  const [mapInstance, setMapInstance] = useState<MapLibre | null>(null);
  const { state } = useLocalStorage("mapStyle", styles[0].id);
  const { position } = useGeolocationContext();

  useImperativeHandle<MapLibre | null, MapLibre | null>(
    ref,
    () => mapInstance,
    [mapInstance],
  );

  // Initialise la carte UNE SEULE FOIS. Grâce à GeolocationGate, `position`
  // est garanti non-null au moment où Map est monté, donc pas besoin de
  // relancer l'effect quand la position change (elle sera dispo dès le 1er render).
  useEffect(() => {
    if (!mapContainer.current || !position) return;

    const style = styles.find((s) => s.id === state) || styles[0];
    const { latitude, longitude } = position.coords;

    mapRef.current = new MapLibre({
      container: mapContainer.current,
      style: style.styleUrl,
      center: [longitude, latitude],
      zoom: 8.6,
      attributionControl: false,
    });

    if (disableInteractions) {
      mapRef.current.dragPan.disable();
      mapRef.current.scrollZoom.disable();
      mapRef.current.doubleClickZoom.disable();
      mapRef.current.touchZoomRotate.disable();
    }

    setMapInstance(mapRef.current);
    onMapReady?.(mapRef.current);
    return () => mapRef.current?.remove();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state, disableInteractions]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    const handleStyleLoad = () => applyFrenchLabels(map);

    map.on("style.load", handleStyleLoad);
    if (map.isStyleLoaded()) applyFrenchLabels(map);

    const timeout = setTimeout(() => map.resize(), 100);

    return () => {
      map.off("style.load", handleStyleLoad);
      clearTimeout(timeout);
    };
  }, [mapInstance]);

  return <div ref={mapContainer} className="w-full h-full" />;
}
