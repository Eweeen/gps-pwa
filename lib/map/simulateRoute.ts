import * as turf from "@turf/turf";
import { GraphHopperPath } from "@/lib/map/types";

interface SimulationOptions {
  cruiseSpeedKmh?: number;
  accelerationMs2?: number;
  decelerationMs2?: number;
}

export interface RouteSimulator {
  start: () => void;
  stop: () => void;
  getInitialPosition: () => GeolocationPosition;
}

export function createRouteSimulator(
  route: GraphHopperPath,
  onUpdate: (position: GeolocationPosition) => void,
  onEnd: () => void,
  options: SimulationOptions = {},
): RouteSimulator {
  const cruiseSpeed = (options.cruiseSpeedKmh ?? 50) / 3.6;
  const acceleration = options.accelerationMs2 ?? 2.5;
  const deceleration = options.decelerationMs2 ?? 3.5;

  const line = turf.feature(
    route.points as GeoJSON.LineString,
  ) as GeoJSON.Feature<GeoJSON.LineString>;
  const totalLength = turf.length(line, { units: "meters" });

  let traveled = 0;
  let currentSpeed = 0;
  let lastTime = performance.now();
  let rafId: number | null = null;

  function buildPosition(distance: number): GeolocationPosition {
    const point = turf.along(line, distance, { units: "meters" });
    const lookAhead = turf.along(line, Math.min(distance + 5, totalLength), {
      units: "meters",
    });
    const bearing = (turf.bearing(point, lookAhead) + 360) % 360;
    const [lng, lat] = point.geometry.coordinates;

    return {
      coords: {
        latitude: lat,
        longitude: lng,
        accuracy: 5,
        altitude: null,
        altitudeAccuracy: null,
        heading: currentSpeed > 0.5 ? bearing : null,
        speed: currentSpeed,
      },
      timestamp: Date.now(),
    } as GeolocationPosition;
  }

  function tick() {
    const now = performance.now();
    const dt = Math.min((now - lastTime) / 1000, 0.2);
    lastTime = now;

    const remaining = totalLength - traveled;
    const brakingDistance = (currentSpeed * currentSpeed) / (2 * deceleration);

    if (remaining <= brakingDistance) {
      currentSpeed = Math.max(currentSpeed - deceleration * dt, 0);
    } else if (currentSpeed < cruiseSpeed) {
      currentSpeed = Math.min(currentSpeed + acceleration * dt, cruiseSpeed);
    }

    traveled = Math.min(traveled + currentSpeed * dt, totalLength);
    onUpdate(buildPosition(traveled));

    if (traveled >= totalLength) {
      onEnd();
      return;
    }
    rafId = requestAnimationFrame(tick);
  }

  return {
    // Permet d'obtenir une position valide de façon SYNCHRONE, avant de
    // démarrer la boucle RAF, pour éviter tout instant avec position=null.
    getInitialPosition() {
      return buildPosition(0);
    },
    start() {
      lastTime = performance.now();
      rafId = requestAnimationFrame(tick);
    },
    stop() {
      if (rafId !== null) cancelAnimationFrame(rafId);
      rafId = null;
    },
  };
}
