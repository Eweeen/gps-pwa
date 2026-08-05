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
  traveledLine: GeoJSON.Feature<GeoJSON.LineString> | null; // portion déjà parcourue
  remainingLine: GeoJSON.Feature<GeoJSON.LineString> | null; // portion restante
  currentPointIndex: number;
}

const OFF_ROUTE_THRESHOLD_METERS = 40;
const OFF_ROUTE_CONFIRM_COUNT = 3; // nb de lectures consécutives avant de confirmer

export function useRouteProgress(route: GraphHopperPath | null): RouteProgress {
  const units = "meters";
  const { position } = useGeolocationContext();
  const [progress, setProgress] = useState<RouteProgress>({
    distanceAlongRoute: 0,
    distanceRemaining: route?.distance ?? 0,
    distanceToRoute: 0,
    isOffRoute: false,
    traveledLine: null,
    remainingLine: null,
    currentPointIndex: 0,
  });

  // Ligne complète du trajet, mémorisée pour ne pas la reconstruire à chaque tick
  const routeLineRef = useRef<GeoJSON.Feature<GeoJSON.LineString> | null>(null);
  const routeLengthRef = useRef(0);
  const offRouteStreakRef = useRef(0);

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
    offRouteStreakRef.current = 0;
  }, [route]);

  useEffect(() => {
    const line = routeLineRef.current;
    if (!line || !position) return;

    const userPoint = turf.point([
      position.coords.longitude,
      position.coords.latitude,
    ]);

    const snapped = turf.nearestPointOnLine(line, userPoint, { units });

    const distanceToRoute = snapped.properties.pointDistance ?? 0;
    const distanceAlongRoute = snapped.properties.totalDistance ?? 0; // en mètres depuis le départ
    const currentPointIndex = snapped.properties.segmentIndex ?? 0;
    const distanceRemaining = Math.max(
      routeLengthRef.current - distanceAlongRoute,
      0,
    );

    // Confirmation sur plusieurs lectures consécutives pour éviter les faux
    // positifs (bruit GPS ponctuel, pont, tunnel...)
    if (distanceToRoute > OFF_ROUTE_THRESHOLD_METERS) {
      offRouteStreakRef.current += 1;
    } else {
      offRouteStreakRef.current = 0;
    }
    const isOffRoute = offRouteStreakRef.current >= OFF_ROUTE_CONFIRM_COUNT;

    // Découpe la ligne en "parcouru" / "restant" pour l'affichage deux tons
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
      // lineSlice peut échouer sur des cas dégénérés (points quasi identiques) ; on ignore, pas critique
    }

    setProgress({
      distanceAlongRoute,
      distanceRemaining,
      distanceToRoute,
      isOffRoute,
      traveledLine,
      remainingLine,
      currentPointIndex,
    });
  }, [position]);

  return progress;
}
