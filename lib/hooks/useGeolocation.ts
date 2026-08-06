"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";

export type GeolocationPermissionState =
  | "prompt"
  | "granted"
  | "denied"
  | "unsupported";

interface UseGeolocationOptions {
  enableHighAccuracy?: boolean;
  watch?: boolean;
}

interface UseGeolocationState {
  position: GeolocationPosition | null;
  error: GeolocationPositionError | null;
  permission: GeolocationPermissionState;
  isLocating: boolean;
}

function getInitialPermission(): GeolocationPermissionState {
  if (typeof navigator === "undefined" || !("geolocation" in navigator)) {
    return "unsupported";
  }
  return "prompt";
}

export function useGeolocation(options: UseGeolocationOptions = {}) {
  const { enableHighAccuracy = true, watch = true } = options;

  // L'état "unsupported" est déterminé dès l'initialisation, plus besoin
  // de setState synchrone dans l'effect pour ce cas.
  const [state, setState] = useState<UseGeolocationState>(() => ({
    position: null,
    error: null,
    permission: getInitialPermission(),
    isLocating: false,
  }));
  const watchIdRef = useRef<number | null>(null);

  // Ici, on ne fait QUE s'abonner à l'API Permissions. Le setState n'est
  // appelé que dans des callbacks asynchrones (.then / onchange), jamais
  // de façon synchrone dans le corps de l'effect.
  useEffect(() => {
    if (!("geolocation" in navigator) || !("permissions" in navigator)) {
      return;
    }

    let cancelled = false;

    navigator.permissions
      .query({ name: "geolocation" as PermissionName })
      .then((status) => {
        if (cancelled) return;

        setState((s) => ({
          ...s,
          permission: status.state as GeolocationPermissionState,
        }));

        status.onchange = () => {
          setState((s) => ({
            ...s,
            permission: status.state as GeolocationPermissionState,
          }));
        };
      })
      .catch(() => {
        // Permissions API non supportée pour la géoloc sur ce navigateur
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const stopWatching = useCallback(() => {
    if (watchIdRef.current !== null) {
      navigator.geolocation.clearWatch(watchIdRef.current);
      watchIdRef.current = null;
    }
  }, []);

  const locate = useCallback(() => {
    if (!("geolocation" in navigator)) {
      setState((s) => ({ ...s, permission: "unsupported" }));
      return;
    }

    setState((s) => ({ ...s, isLocating: true, error: null }));

    const onSuccess = (position: GeolocationPosition) => {
      setState((s) => ({
        ...s,
        position,
        permission: "granted",
        isLocating: false,
        error: null,
      }));
    };

    const onError = (error: GeolocationPositionError) => {
      setState((s) => ({
        ...s,
        error,
        isLocating: false,
        permission:
          error.code === error.PERMISSION_DENIED ? "denied" : s.permission,
      }));
    };

    navigator.geolocation.getCurrentPosition(onSuccess, onError, {
      enableHighAccuracy,
      timeout: 10000,
      maximumAge: 0,
    });

    if (watch) {
      stopWatching();
      watchIdRef.current = navigator.geolocation.watchPosition(
        onSuccess,
        onError,
        { enableHighAccuracy, maximumAge: 0, timeout: 15000 },
      );
    }
  }, [enableHighAccuracy, watch, stopWatching]);

  useEffect(() => stopWatching, [stopWatching]);

  // Mémorisé : ne change que si state, locate ou stopWatching changent réellement,
  // pas à chaque render du composant appelant.
  return useMemo(
    () => ({ ...state, locate, stopWatching }),
    [state, locate, stopWatching],
  );
}
