import * as turf from "@turf/turf";
import { GraphHopperPath } from "@/lib/map/types";

export function buildUserLocationPoint(): HTMLElement {
  const el = document.createElement("div");
  el.style.width = "16px";
  el.style.height = "16px";
  el.style.borderRadius = "50%";
  el.style.background = "#1a73e8";
  el.style.border = "3px solid white";
  el.style.boxShadow = "0 0 0 2px rgba(26,115,232,0.4)";
  return el;
}

export function buildUserDirectionPoint(): HTMLElement {
  const el = document.createElement("div");
  el.style.width = "28px";
  el.style.height = "28px";
  el.style.display = "grid";
  el.style.placeItems = "center";
  el.style.transformOrigin = "center";
  el.style.filter = "drop-shadow(0 2px 6px rgba(15,23,42,0.35))";
  el.innerHTML = `
    <svg viewBox="0 0 24 24" width="28" height="28" aria-hidden="true">
      <path d="M12 2L20 20L12 16L4 20L12 2Z" fill="#1a73e8" stroke="white" stroke-width="1.5" stroke-linejoin="round" />
    </svg>
  `;
  return el;
}

export function buildTripStartPoint(): HTMLElement {
  const el = document.createElement("div");
  el.style.width = "20px";
  el.style.height = "20px";
  el.style.borderRadius = "50%";
  el.style.background = "#000000";
  el.style.display = "flex";
  el.style.alignItems = "center";
  el.style.justifyContent = "center";
  el.style.boxShadow = "0 1px 4px rgba(0,0,0,0.4)";
  el.innerHTML = `
    <svg viewBox="0 0 24 24" width="10" height="10" aria-hidden="true">
      <path d="M12 2L20 20L12 16L4 20L12 2Z" fill="white" stroke="white" stroke-width="1.5" stroke-linejoin="round" />
    </svg>
  `;
  return el;
}

export function buildTripEndPoint(): HTMLElement {
  const el = document.createElement("div");
  el.style.width = "20px";
  el.style.height = "20px";
  el.style.borderRadius = "50%";
  el.style.background = "#000000";
  el.style.display = "flex";
  el.style.alignItems = "center";
  el.style.justifyContent = "center";
  el.style.boxShadow = "0 1px 4px rgba(0,0,0,0.4)";
  el.innerHTML = `
    <svg viewBox="0 0 24 24" width="10" height="10" fill="none" stroke="white" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <path d="M4 22V4c0-1 .5-1.5 1.5-1.5H18c1 0 1.3.7.7 1.4L15 9l4.7 5.1c.6.7.3 1.4-.7 1.4H5.5" />
    </svg>
  `;
  return el;
}

export function getRouteBearing(
  route: GraphHopperPath | null,
  position: GeolocationPosition | null,
): number | null {
  if (!route || !position) return null;

  const line = turf.feature(
    route.points as GeoJSON.LineString,
  ) as GeoJSON.Feature<GeoJSON.LineString>;

  const units = "meters";
  const routeLength = turf.length(line, { units });
  const { coords } = position;
  const userPoint = turf.point([coords.longitude, coords.latitude]);
  const snapped = turf.nearestPointOnLine(line, userPoint, { units });
  const location = snapped.properties.totalDistance ?? 0;
  const nextPoint = turf.along(line, Math.min(location + 25, routeLength), {
    units,
  });

  if (!nextPoint?.geometry?.coordinates) return null;

  const [fromLng, fromLat] = snapped.geometry.coordinates;
  const [toLng, toLat] = nextPoint.geometry.coordinates;

  return turf.bearing(
    turf.point([fromLng, fromLat]),
    turf.point([toLng, toLat]),
  );
}

export function formatDistance(meters: number): string {
  if (meters < 1000) {
    return `${Math.round(meters)} m`;
  } else {
    return `${Math.round(meters / 1000)} km`;
  }
}

export function formatDuration(ms: number): string {
  const seconds = Math.floor(ms / 1000);
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);

  return `${hours}:${minutes.toString().padStart(2, "0")} h`;
}
