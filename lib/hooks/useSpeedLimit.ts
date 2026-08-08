"use client";

import { useMemo } from "react";
import { GraphHopperPath } from "@/lib/map/types";

export function useSpeedLimit(
  route: GraphHopperPath | null,
  currentPointIndex: number,
): number | null {
  return useMemo(() => {
    const details = route?.details?.max_speed;
    if (!details) return null;

    const match = details.find(
      (detail) =>
        currentPointIndex >= detail[0] && currentPointIndex < detail[1],
    );

    return match?.[2] ?? null;
  }, [route, currentPointIndex]);
}
