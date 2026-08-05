"use client";

import { useSyncExternalStore } from "react";

function isStandalonePwa(): boolean {
  if (typeof window === "undefined") return false;

  const iosStandalone =
    (window.navigator as Navigator & { standalone?: boolean }).standalone ===
    true;

  const displayModeStandalone = window.matchMedia(
    "(display-mode: standalone)",
  ).matches;

  return iosStandalone || displayModeStandalone;
}

function subscribe(callback: () => void) {
  const mql = window.matchMedia("(display-mode: standalone)");
  mql.addEventListener("change", callback);
  return () => mql.removeEventListener("change", callback);
}

function getSnapshot(): boolean {
  return isStandalonePwa();
}

function getServerSnapshot(): boolean {
  return false; // pas de notion de PWA côté serveur
}

export function useIsStandalonePwa(): boolean {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}
