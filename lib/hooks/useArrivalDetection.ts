"use client";

import { useEffect, useRef, useState } from "react";

const ARRIVAL_THRESHOLD_METERS = 25;
const ARRIVAL_CONFIRM_MS = 2000; // reste sous le seuil pendant 2s avant de confirmer

export function useArrivalDetection(distanceRemaining: number): boolean {
  const [hasArrived, setHasArrived] = useState(false);
  const firstBelowThresholdAtRef = useRef<number | null>(null);

  useEffect(() => {
    if (hasArrived) return; // une fois arrivé, on ne redescend pas

    if (distanceRemaining <= ARRIVAL_THRESHOLD_METERS) {
      const now = Date.now();
      if (firstBelowThresholdAtRef.current === null) {
        firstBelowThresholdAtRef.current = now;
      } else if (now - firstBelowThresholdAtRef.current > ARRIVAL_CONFIRM_MS) {
        setHasArrived(true);
      }
    } else {
      firstBelowThresholdAtRef.current = null;
    }
  }, [distanceRemaining, hasArrived]);

  return hasArrived;
}
