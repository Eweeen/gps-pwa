"use client";

import { useEffect, useRef, useState } from "react";
import * as turf from "@turf/turf";
import { GraphHopperPath } from "@/lib/map/types";
import { useGeolocationContext } from "@/lib/context/GeolocationContext";

interface RouteProgress {
  distanceAlongRoute: number; // mètres parcourus depuis le départ
  distanceRemaining: number; // mètres restants jusqu'à l'arrivée
  distanceToRoute: number; // mètres entre l'utilisateur et le tracé (off-route)
  isOffRoute: boolean;
  snappedPoint: [number, number] | null;
  traveledLine: GeoJSON.Feature<GeoJSON.LineString> | null; // portion déjà parcourue
  remainingLine: GeoJSON.Feature<GeoJSON.LineString> | null; // portion restante
  currentPointIndex: number;
}

const OFF_ROUTE_THRESHOLD_METERS = 40;
const OFF_ROUTE_CONFIRM_MS = 4000;
const SEARCH_WINDOW_METERS = 800; // fenêtre de recherche autour de la dernière position connue
const PROGRESS_THROTTLE_MS = 100; // ~10 calculs/seconde

export function useRouteProgress(route: GraphHopperPath | null): RouteProgress {
  const units = "meters";
  const { position } = useGeolocationContext();
  const [progress, setProgress] = useState<RouteProgress>({
    distanceAlongRoute: 0,
    distanceRemaining: route?.distance ?? 0,
    distanceToRoute: 0,
    isOffRoute: false,
    snappedPoint: null,
    traveledLine: null,
    remainingLine: null,
    currentPointIndex: 0,
  });

  // Ligne complète du trajet, mémorisée pour ne pas la reconstruire à chaque tick
  const routeLineRef = useRef<GeoJSON.Feature<GeoJSON.LineString> | null>(null);
  const routeLengthRef = useRef(0);
  const lastDistanceRef = useRef(0);
  const firstExceededAtRef = useRef<number | null>(null);
  const lastComputeRef = useRef(0);

  useEffect(() => {
    if (!route) {
      routeLineRef.current = null;
      return;
    }
    const line = turf.feature(
      route.points as GeoJSON.LineString,
    ) as GeoJSON.Feature<GeoJSON.LineString>;
    routeLineRef.current = line;
    routeLengthRef.current = turf.length(line, { units });
    lastDistanceRef.current = 0;
    firstExceededAtRef.current = null;
  }, [route]);

  useEffect(() => {
    const line = routeLineRef.current;
    if (!line || !position) return;

    // Throttle : on ignore les positions trop rapprochées dans le temps,
    // le calcul (plusieurs turf.nearestPointOnLine) est trop lourd pour
    // tourner à 60Hz sans faire prendre du retard au thread principal.
    const now = Date.now();
    if (now - lastComputeRef.current < PROGRESS_THROTTLE_MS) return;
    lastComputeRef.current = now;

    const userPoint = turf.point([
      position.coords.longitude,
      position.coords.latitude,
    ]);

    // Recherche sur une fenêtre autour de la dernière position connue plutôt
    // que sur toute la ligne, pour rester rapide même sur un trajet long.
    const windowStart = Math.max(
      lastDistanceRef.current - SEARCH_WINDOW_METERS,
      0,
    );
    const windowEnd = Math.min(
      lastDistanceRef.current + SEARCH_WINDOW_METERS,
      routeLengthRef.current,
    );
    const windowStartPt = turf.along(line, windowStart, { units });
    const windowEndPt = turf.along(line, windowEnd, { units });

    let searchLine = line;
    try {
      searchLine = turf.lineSlice(windowStartPt, windowEndPt, line);
    } catch {
      // fallback sur la ligne complète si le slice échoue (cas dégénéré)
    }

    let snapped = turf.nearestPointOnLine(searchLine, userPoint, { units });
    let usedFullLine = false;

    // Si le point trouvé dans la fenêtre est trop loin, on retente sur toute
    // la ligne (cas d'un vrai gros écart, ou recalcul de route)
    if ((snapped.properties.pointDistance ?? Infinity) > SEARCH_WINDOW_METERS) {
      snapped = turf.nearestPointOnLine(line, userPoint, { units });
      usedFullLine = true;
    }

    const distanceToRoute = snapped.properties.pointDistance ?? 0;
    const distanceAlongRoute = usedFullLine
      ? (snapped.properties.totalDistance ?? 0)
      : windowStart + (snapped.properties.totalDistance ?? 0);
    const distanceRemaining = Math.max(
      routeLengthRef.current - distanceAlongRoute,
      0,
    );
    lastDistanceRef.current = distanceAlongRoute;

    // L'index Turf est local à la ligne passée en paramètre (searchLine ou line).
    // On reprojette systématiquement sur `line` pour obtenir un index global fiable,
    // léger car il ne parcourt que jusqu'au point déjà trouvé.
    const snappedPointCoords = snapped.geometry.coordinates as [number, number];
    const globalSnap = usedFullLine
      ? snapped
      : turf.nearestPointOnLine(line, turf.point(snappedPointCoords), {
          units,
        });
    const currentPointIndex = globalSnap.properties.segmentIndex ?? 0;

    // Confirmation par durée plutôt que par nombre de lectures
    if (distanceToRoute > OFF_ROUTE_THRESHOLD_METERS) {
      if (firstExceededAtRef.current === null) {
        firstExceededAtRef.current = now;
      }
    } else {
      firstExceededAtRef.current = null;
    }
    const isOffRoute =
      firstExceededAtRef.current !== null &&
      now - firstExceededAtRef.current > OFF_ROUTE_CONFIRM_MS;

    let traveledLine: GeoJSON.Feature<GeoJSON.LineString> | null = null;
    let remainingLine: GeoJSON.Feature<GeoJSON.LineString> | null = null;

    try {
      const startPoint = turf.along(line, 0, { units });
      const snappedPoint = turf.point(snapped.geometry.coordinates);
      const endPoint = turf.along(line, routeLengthRef.current, { units });

      if (distanceAlongRoute > 5) {
        traveledLine = turf.lineSlice(startPoint, snappedPoint, line);
      }
      if (distanceRemaining > 5) {
        remainingLine = turf.lineSlice(snappedPoint, endPoint, line);
      }
    } catch {
      // cas dégénérés ignorés
    }

    setProgress({
      distanceAlongRoute,
      distanceRemaining,
      distanceToRoute,
      isOffRoute,
      snappedPoint: snapped.geometry.coordinates as [number, number],
      traveledLine,
      remainingLine,
      currentPointIndex,
    });
  }, [position]);

  return progress;
}
