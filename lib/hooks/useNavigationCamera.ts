"use client";

import { useCallback, useEffect, useRef } from "react";
import { Map as MapLibre } from "maplibre-gl";
import { GraphHopperPath } from "@/lib/map/types";
import { useGeolocationContext } from "@/lib/context/GeolocationContext";
import { getRouteBearing } from "@/lib/map/utils";
import { getOffsetMapCenter } from "../map/cameraOffset";

interface UseNavigationCameraOptions {
  map: MapLibre | null;
  active: boolean;
  route: GraphHopperPath | null;
  follow?: boolean;
  zoom?: number;
  pitch?: number;
}

export function useNavigationCamera({
  map,
  active,
  route,
  follow = true,
  zoom = 17.5,
  pitch = 60,
}: UseNavigationCameraOptions) {
  const { position } = useGeolocationContext();

  const fromRef = useRef<{ lat: number; lng: number } | null>(null);
  const toRef = useRef<{ lat: number; lng: number } | null>(null);
  const lastUpdateRef = useRef(0);
  const smoothedBearingRef = useRef(0);
  const rafRef = useRef<number | null>(null);
  const positionRef = useRef(position);

  useEffect(() => {
    positionRef.current = position;
  }, [position]);

  // recenter() garde flyTo : c'est un appel ponctuel (clic), pas dans la
  // boucle continue, donc aucun risque de conflit d'animations ici.
  const recenter = useCallback(() => {
    if (!map || !positionRef.current) return;

    const { latitude, longitude } = positionRef.current.coords;
    const bearing = getRouteBearing(route, positionRef.current) ?? 0;

    fromRef.current = { lat: latitude, lng: longitude };
    toRef.current = { lat: latitude, lng: longitude };
    lastUpdateRef.current = performance.now();
    smoothedBearingRef.current = bearing;

    map.flyTo({
      center: getOffsetMapCenter(map, [longitude, latitude], 0.75),
      zoom,
      pitch,
      bearing,
      duration: 300,
    });
  }, [map, pitch, route, zoom]);

  useEffect(() => {
    if (!active || !follow || !position) return;

    const { latitude, longitude } = position.coords;

    fromRef.current = toRef.current ?? { lat: latitude, lng: longitude };
    toRef.current = { lat: latitude, lng: longitude };
    lastUpdateRef.current = performance.now();
  }, [active, follow, position]);

  useEffect(() => {
    if (!active || !map || !follow) return;

    function tick() {
      const from = fromRef.current;
      const to = toRef.current;

      if (from && to) {
        const elapsed = performance.now() - lastUpdateRef.current;
        const t = Math.min(elapsed / 1000, 1);
        const lat = from.lat + (to.lat - from.lat) * t;
        const lng = from.lng + (to.lng - from.lng) * t;

        const targetBearing =
          getRouteBearing(route, positionRef.current) ??
          smoothedBearingRef.current;

        const diff =
          ((targetBearing - smoothedBearingRef.current + 540) % 360) - 180;
        smoothedBearingRef.current += diff * 0.15;

        map!.jumpTo({
          center: getOffsetMapCenter(map!, [lng, lat], 0.75),
          zoom,
          pitch,
          bearing: smoothedBearingRef.current,
        });
      }

      rafRef.current = requestAnimationFrame(tick);
    }

    rafRef.current = requestAnimationFrame(tick);

    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    };
  }, [active, follow, map, route, zoom, pitch]);

  return { recenter };
}
