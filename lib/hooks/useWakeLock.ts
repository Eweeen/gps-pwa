"use client";

import { useEffect, useRef, useState } from "react";

interface UseWakeLockState {
  isSupported: boolean;
  isActive: boolean;
}

function getIsSupported(): boolean {
  return typeof navigator !== "undefined" && "wakeLock" in navigator;
}

export function useWakeLock(active: boolean): UseWakeLockState {
  // Calculé une seule fois à l'initialisation, plus besoin d'un effect pour ça
  const [state, setState] = useState<UseWakeLockState>(() => ({
    isSupported: getIsSupported(),
    isActive: false,
  }));
  const wakeLockRef = useRef<WakeLockSentinel | null>(null);

  useEffect(() => {
    if (!active || !("wakeLock" in navigator)) return;

    let cancelled = false;

    async function requestWakeLock() {
      try {
        const sentinel = await navigator.wakeLock.request("screen");
        if (cancelled) {
          sentinel.release();
          return;
        }
        wakeLockRef.current = sentinel;
        setState((s) => ({ ...s, isActive: true }));

        sentinel.addEventListener("release", () => {
          setState((s) => ({ ...s, isActive: false }));
        });
      } catch (err) {
        console.error("Wake Lock refusé :", err);
        setState((s) => ({ ...s, isActive: false }));
      }
    }

    requestWakeLock();

    return () => {
      cancelled = true;
      wakeLockRef.current?.release();
      wakeLockRef.current = null;
    };
  }, [active]);

  useEffect(() => {
    if (!active || !("wakeLock" in navigator)) return;

    async function handleVisibilityChange() {
      if (document.visibilityState === "visible" && !wakeLockRef.current) {
        try {
          const sentinel = await navigator.wakeLock.request("screen");
          wakeLockRef.current = sentinel;
          setState((s) => ({ ...s, isActive: true }));
        } catch (err) {
          console.error("Wake Lock refusé au retour au premier plan :", err);
        }
      }
    }

    document.addEventListener("visibilitychange", handleVisibilityChange);
    return () => {
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, [active]);

  return state;
}
