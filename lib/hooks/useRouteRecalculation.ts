"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { GraphHopperHit, GraphHopperPath } from "@/lib/map/types";
import { useGeolocationContext } from "@/lib/context/GeolocationContext";
import { useOnlineStatus } from "@/lib/hooks/useOnlineStatus";
import { fetchDirections } from "@/lib/map/directions";

interface UseRouteRecalculationOptions {
  destination: GraphHopperHit;
  isOffRoute: boolean;
  onRecalculated: (route: GraphHopperPath) => void;
  cooldownMs?: number;
}

interface UseRouteRecalculationState {
  isRecalculating: boolean;
  recalculationError: string | null;
  isOnline: boolean;
}

export function useRouteRecalculation({
  destination,
  isOffRoute,
  onRecalculated,
  cooldownMs = 15000,
}: UseRouteRecalculationOptions): UseRouteRecalculationState {
  const { position } = useGeolocationContext();
  const isOnline = useOnlineStatus();
  const [state, setState] = useState<{
    isRecalculating: boolean;
    recalculationError: string | null;
  }>({
    isRecalculating: false,
    recalculationError: null,
  });

  const isRecalculatingRef = useRef(false);
  const lastRecalculationRef = useRef(0);
  const pendingRetryRef = useRef(false);
  const positionRef = useRef(position);
  useEffect(() => {
    positionRef.current = position;
  }, [position]);

  const recalculate = useCallback(async () => {
    await Promise.resolve();
    const currentPosition = positionRef.current;
    if (!currentPosition || isRecalculatingRef.current) return;

    const now = Date.now();
    if (now - lastRecalculationRef.current < cooldownMs) return;

    if (!navigator.onLine) {
      pendingRetryRef.current = true;
      lastRecalculationRef.current = now;
      setState((s) =>
        s.recalculationError === "Hors connexion"
          ? s
          : { ...s, recalculationError: "Hors connexion" },
      );
      return;
    }

    isRecalculatingRef.current = true;
    lastRecalculationRef.current = now;
    setState({ isRecalculating: true, recalculationError: null });

    try {
      const newRoute = await fetchDirections({
        fromLat: currentPosition.coords.latitude,
        fromLng: currentPosition.coords.longitude,
        toLat: destination.point.lat,
        toLng: destination.point.lng,
      });
      onRecalculated(newRoute);
      pendingRetryRef.current = false;
      setState({ isRecalculating: false, recalculationError: null });
    } catch (err) {
      setState({
        isRecalculating: false,
        recalculationError:
          err instanceof Error ? err.message : "Erreur de recalcul",
      });
    } finally {
      isRecalculatingRef.current = false;
    }
  }, [destination, cooldownMs, onRecalculated]);

  useEffect(() => {
    if (isOffRoute) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      recalculate();
    }
  }, [isOffRoute, recalculate]);

  useEffect(() => {
    if (isOnline && pendingRetryRef.current) {
      pendingRetryRef.current = false;
      recalculate();
    }
  }, [isOnline, recalculate]);

  return { ...state, isOnline };
}
