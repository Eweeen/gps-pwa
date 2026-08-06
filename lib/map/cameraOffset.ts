import { Map as MapLibre } from "maplibre-gl";

/**
 * Calcule le centre de carte à appliquer pour que `targetLngLat`
 * apparaisse à `screenYRatio` de la hauteur de l'écran (0 = haut, 1 = bas).
 */
export function getOffsetMapCenter(
  map: MapLibre,
  targetLngLat: [number, number],
  screenYRatio: number,
): [number, number] {
  const canvas = map.getCanvas();
  const width = canvas.clientWidth;
  const height = canvas.clientHeight;

  const currentCenterPx = map.project(map.getCenter());
  const targetPx = map.project(targetLngLat);

  const desiredPx = { x: width / 2, y: height * screenYRatio };
  const deltaX = targetPx.x - desiredPx.x;
  const deltaY = targetPx.y - desiredPx.y;

  const newCenterPx = {
    x: currentCenterPx.x + deltaX,
    y: currentCenterPx.y + deltaY,
  };
  const newCenter = map.unproject([newCenterPx.x, newCenterPx.y]);

  return [newCenter.lng, newCenter.lat];
}
