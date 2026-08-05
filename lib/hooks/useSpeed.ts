"use client";

import { useEffect, useRef, useState } from "react";
import { useGeolocationContext } from "@/lib/context/GeolocationContext";

const MIN_RELIABLE_SPEED_MS = 0.5; // ~1.8 km/h, en dessous on considère "à l'arrêt"
const SMOOTHING_FACTOR = 0.3; // lissage exponentiel simple

export function useSpeed(): number {
  const { position } = useGeolocationContext();
  const [speedKmh, setSpeedKmh] = useState(0);
  const smoothedRef = useRef(0);

  useEffect(() => {
    if (!position) return;

    const rawSpeed = position.coords.speed;

    // null ou bruit sous le seuil : on traite comme "arrêté"
    const speedMs =
      rawSpeed !== null && rawSpeed > MIN_RELIABLE_SPEED_MS ? rawSpeed : 0;

    smoothedRef.current += (speedMs - smoothedRef.current) * SMOOTHING_FACTOR;

    setSpeedKmh(Math.round(smoothedRef.current * 3.6));
  }, [position]);

  return speedKmh;
}
