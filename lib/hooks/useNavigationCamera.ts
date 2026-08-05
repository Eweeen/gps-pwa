"use client";

import { useCallback, useEffect, useRef } from "react";
import { Map as MapLibre } from "maplibre-gl";
import { GraphHopperPath } from "@/lib/map/types";
import { useGeolocationContext } from "@/lib/context/GeolocationContext";
import { getRouteBearing } from "@/lib/map/utils";

interface UseNavigationCameraOptions {
  map: MapLibre | null;
  active: boolean; // permet de couper le suivi sans démonter le composant
  route: GraphHopperPath | null;
  follow?: boolean; // si false, la caméra ne suit pas l'utilisateur mais on peut quand même recentrer avec la fonction recenter()
  zoom?: number; // zoom de la caméra en mode navigation
  pitch?: number; // inclinaison de la caméra en mode navigation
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

  // Interpolation utilisée pour lisser les déplacements de la caméra.
  // Ces valeurs vivent dans des refs pour éviter des re-renders inutiles.
  const fromRef = useRef<{ lat: number; lng: number } | null>(null);
  const toRef = useRef<{ lat: number; lng: number } | null>(null);
  const lastUpdateRef = useRef(0);
  const smoothedBearingRef = useRef(0);
  const rafRef = useRef<number | null>(null);
  const positionRef = useRef(position);

  useEffect(() => {
    positionRef.current = position;
  }, [position]);

  const recenter = useCallback(() => {
    if (!map || !positionRef.current) return;

    const { latitude, longitude } = positionRef.current.coords;
    const bearing = getRouteBearing(route, positionRef.current) ?? 0;

    // On repart de la position courante pour éviter un saut visuel
    // quand on réactive le suivi ou qu'on recentre manuellement.
    fromRef.current = { lat: latitude, lng: longitude };
    toRef.current = { lat: latitude, lng: longitude };
    lastUpdateRef.current = performance.now();
    smoothedBearingRef.current = bearing;

    // La carte revient sur l'utilisateur avec le zoom et l'inclinaison du mode navigation.
    map.flyTo({
      center: [longitude, latitude],
      zoom,
      pitch,
      bearing,
      duration: 300,
    });
  }, [map, pitch, route, zoom]);

  // Capture chaque nouvelle position GPS comme cible d'interpolation
  useEffect(() => {
    if (!active || !follow || !position) return;

    const { latitude, longitude } = position.coords;

    // Nouvelle position : elle devient la prochaine cible à interpoler.
    fromRef.current = toRef.current ?? { lat: latitude, lng: longitude };
    toRef.current = { lat: latitude, lng: longitude };
    lastUpdateRef.current = performance.now();
  }, [active, follow, position]);

  // Boucle d'animation : interpole position + lisse le bearing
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

        // La caméra suit la position courante au lieu de sauter d'un point GPS au suivant.
        map!.flyTo({
          center: [lng, lat],
          zoom,
          pitch,
          bearing: smoothedBearingRef.current,
          duration: 300,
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
