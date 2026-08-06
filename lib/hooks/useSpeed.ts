"use client";

import { useEffect, useState } from "react";
import { useGeolocationContext } from "@/lib/context/GeolocationContext";

const MIN_RELIABLE_SPEED_MS = 0.5; // ~1.8 km/h, en dessous on affiche 0

export function useSpeed(): number {
  const { position } = useGeolocationContext();
  const [speedKmh, setSpeedKmh] = useState(0);

  useEffect(() => {
    const updateSpeed = () => {
      if (!position) return;

      const rawSpeed = position.coords.speed;
      const speedMs =
        rawSpeed !== null && rawSpeed > MIN_RELIABLE_SPEED_MS ? rawSpeed : 0;

      setSpeedKmh(Math.round(speedMs * 3.6));
    };

    updateSpeed();
  }, [position]);

  return speedKmh;
}
