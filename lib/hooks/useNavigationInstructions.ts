"use client";

import { useMemo } from "react";
import * as turf from "@turf/turf";
import { GraphHopperInstruction, GraphHopperPath } from "@/lib/map/types";

interface InstructionWithDistance extends GraphHopperInstruction {
  cumulativeDistance: number; // distance depuis le départ jusqu'à cette instruction
}

interface NavigationInstructionsState {
  current: InstructionWithDistance | null;
  next: InstructionWithDistance | null;
  distanceToNext: number; // mètres restants avant la prochaine manœuvre
}

export function useNavigationInstructions(
  route: GraphHopperPath | null,
  distanceAlongRoute: number,
): NavigationInstructionsState {
  // Précalcul une seule fois par route : distance cumulée jusqu'à chaque instruction
  const instructionsWithDistance = useMemo<InstructionWithDistance[]>(() => {
    if (!route) return [];

    const line = turf.feature(
      route.points as GeoJSON.LineString,
    ) as GeoJSON.Feature<GeoJSON.LineString>;
    const coords = line.geometry.coordinates;

    return route.instructions.map((instruction) => {
      const pointIndex = instruction.interval[0];
      const partialCoords = coords.slice(0, pointIndex + 1);

      const cumulativeDistance =
        partialCoords.length > 1
          ? turf.length(turf.lineString(partialCoords), { units: "meters" })
          : 0;

      return { ...instruction, cumulativeDistance };
    });
  }, [route]);

  const state = useMemo<NavigationInstructionsState>(() => {
    if (instructionsWithDistance.length === 0) {
      return { current: null, next: null, distanceToNext: 0 };
    }

    const nextIndex = instructionsWithDistance.findIndex(
      (instr) => instr.cumulativeDistance > distanceAlongRoute,
    );

    const next = nextIndex !== -1 ? instructionsWithDistance[nextIndex] : null;
    const current =
      nextIndex > 0 ? instructionsWithDistance[nextIndex - 1] : null;

    const distanceToNext = next
      ? Math.max(next.cumulativeDistance - distanceAlongRoute, 0)
      : 0;

    return { current, next, distanceToNext };
  }, [instructionsWithDistance, distanceAlongRoute]);

  return state;
}
