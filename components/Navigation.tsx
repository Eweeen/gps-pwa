"use client";

import { JSX, useCallback, useEffect, useRef, useState } from "react";
import { GeoJSONSource, Map as MapLibre, Marker } from "maplibre-gl";
import { Flag, LocateFixed, X } from "lucide-react";
import { GraphHopperHit, GraphHopperPath } from "@/lib/map/types";
import { useGeolocationContext } from "@/lib/context/GeolocationContext";
import { useNavigationCamera } from "@/lib/hooks/useNavigationCamera";
import { useNavigationInstructions } from "@/lib/hooks/useNavigationInstructions";
import { useRouteProgress } from "@/lib/hooks/useRouteProgress";
import InstructionIcon from "@/components/InstructionIcon";
import {
  buildUserDirectionPoint,
  formatDistance,
  getRouteBearing,
} from "@/lib/map/utils";
import { useRouteRecalculation } from "@/lib/hooks/useRouteRecalculation";
import { useWakeLock } from "@/lib/hooks/useWakeLock";
import { useSpeed } from "@/lib/hooks/useSpeed";
import { useSpeedLimit } from "@/lib/hooks/useSpeedLimit";
import { useTripRecorder } from "@/lib/hooks/useTripRecorder";
import { useArrivalDetection } from "@/lib/hooks/useArrivalDetection";

interface NavigationProps {
  map: MapLibre | null;
  destination: GraphHopperHit;
  route: GraphHopperPath;
  onExit: () => void;
}

const TRAVELED_SOURCE_ID = "route-traveled";
const REMAINING_SOURCE_ID = "route-remaining";

export default function Navigation({
  map,
  destination,
  route: initialRoute,
  onExit,
}: NavigationProps): JSX.Element {
  const { position, isSimulating, stopSimulation } = useGeolocationContext();
  const [followUser, setFollowUser] = useState(true);
  const [showFreeMapBadge, setShowFreeMapBadge] = useState(false);
  const [activeRoute, setActiveRoute] = useState(initialRoute);
  const userMarkerRef = useRef<Marker | null>(null);
  const userMarkerElementRef = useRef<HTMLElement | null>(null);

  const { recenter } = useNavigationCamera({
    map,
    active: true,
    route: activeRoute,
    follow: followUser,
  });
  const progress = useRouteProgress(activeRoute);
  const hasArrived = useArrivalDetection(progress.distanceRemaining);
  const { current, next, distanceToNext } = useNavigationInstructions(
    activeRoute,
    progress.distanceAlongRoute,
  );
  const { isRecalculating, recalculationError, isOnline } =
    useRouteRecalculation({
      destination,
      isOffRoute: progress.isOffRoute,
      onRecalculated: setActiveRoute,
    });

  const speed = useSpeed();
  const speedLimit = useSpeedLimit(activeRoute, progress.currentPointIndex);
  const isOverLimit = speedLimit !== null && speed > speedLimit + 5; // marge de tolérance

  useWakeLock(true);
  useTripRecorder(destination);

  const handleRecenter = useCallback(() => {
    setFollowUser(true);
    setShowFreeMapBadge(false);
    recenter();
  }, [recenter]);

  const handleExit = useCallback(() => {
    if (isSimulating) stopSimulation();
    onExit();
  }, [isSimulating, stopSimulation, onExit]);

  useEffect(() => {
    // Désactive le suivi automatique si l'utilisateur manipule la carte.
    if (!map) return;

    const handleUserInteraction = () => {
      setFollowUser(false);
      setShowFreeMapBadge(true);
    };

    window.addEventListener("touchmove", handleUserInteraction, {
      passive: true,
    });

    return () => {
      window.removeEventListener("touchmove", handleUserInteraction);
    };
  }, [followUser, map]);

  /**
   * Met à jour le marker utilisateur en fonction de sa position et du cap de la route.
   * Le marker est mis à jour à chaque mouvement de la carte pour éviter un décalage visuel.
   * La flèche est orientée en fonction du cap de la route calculé par getRouteBearing().
   * Le marker est ajouté à la carte lors du premier rendu et retiré lors du démontage.
   */
  useEffect(() => {
    if (!map || !position) return;

    const { latitude, longitude } = position.coords;
    const bearing = getRouteBearing(activeRoute, position) ?? 0;

    const updateUserMarker = () => {
      userMarkerRef.current?.setLngLat([longitude, latitude]);

      const currentMapBearing = map.getBearing();
      const currentArrowBearing =
        ((bearing - currentMapBearing + 540) % 360) - 180;

      const arrow = userMarkerElementRef.current?.querySelector("svg");
      if (arrow instanceof SVGElement) {
        arrow.style.transformOrigin = "center";
        arrow.style.transformBox = "fill-box";
        arrow.style.transform = `rotate(${currentArrowBearing}deg)`;
      }
    };

    // La flèche utilisateur est un marker custom qui suit la position GPS et le cap de la route.
    if (!userMarkerRef.current) {
      const el = buildUserDirectionPoint();
      userMarkerElementRef.current = el;
      userMarkerRef.current = new Marker({ element: el })
        .setLngLat([longitude, latitude])
        .addTo(map);
    } else {
      updateUserMarker();
    }

    updateUserMarker();

    map.on("move", updateUserMarker);

    return () => {
      map.off("move", updateUserMarker);
    };
  }, [map, position, activeRoute]);

  useEffect(() => {
    return () => {
      userMarkerRef.current?.remove();
      userMarkerRef.current = null;
      userMarkerElementRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (!map) return;

    // Deux couches distinctes : le trajet déjà parcouru et le trajet restant.
    if (!map.getSource(REMAINING_SOURCE_ID)) {
      map.addSource(REMAINING_SOURCE_ID, {
        type: "geojson",
        data: turfEmptyLine(),
      });
      map.addLayer({
        id: "route-remaining-line",
        type: "line",
        source: REMAINING_SOURCE_ID,
        layout: { "line-join": "round", "line-cap": "round" },
        paint: { "line-color": "#3b82f6", "line-width": 6 },
      });
    }

    if (!map.getSource(TRAVELED_SOURCE_ID)) {
      map.addSource(TRAVELED_SOURCE_ID, {
        type: "geojson",
        data: turfEmptyLine(),
      });
      map.addLayer({
        id: "route-traveled-line",
        type: "line",
        source: TRAVELED_SOURCE_ID,
        layout: { "line-join": "round", "line-cap": "round" },
        paint: { "line-color": "#9ca3af", "line-width": 6 },
      });
    }

    return () => {
      if (map.getLayer("route-remaining-line"))
        map.removeLayer("route-remaining-line");
      if (map.getLayer("route-traveled-line"))
        map.removeLayer("route-traveled-line");
      if (map.getSource(REMAINING_SOURCE_ID))
        map.removeSource(REMAINING_SOURCE_ID);
      if (map.getSource(TRAVELED_SOURCE_ID))
        map.removeSource(TRAVELED_SOURCE_ID);
    };
  }, [map]);

  useEffect(() => {
    if (!map) return;

    const remainingSource = map.getSource(REMAINING_SOURCE_ID) as
      | GeoJSONSource
      | undefined;
    const traveledSource = map.getSource(TRAVELED_SOURCE_ID) as
      | GeoJSONSource
      | undefined;

    // Les lignes du trajet se mettent à jour à chaque nouveau calcul de progression.
    if (remainingSource && progress.remainingLine) {
      remainingSource.setData(progress.remainingLine);
    }
    if (traveledSource && progress.traveledLine) {
      traveledSource.setData(progress.traveledLine);
    }
  }, [map, progress.remainingLine, progress.traveledLine]);

  if (hasArrived) {
    return (
      <div className="absolute inset-0 z-40 bg-background flex flex-col items-center justify-center gap-6 p-6 text-center">
        <div className="w-20 h-20 rounded-full bg-green-600 flex items-center justify-center">
          <Flag className="text-white" size={36} />
        </div>
        <div>
          <h2 className="text-xl font-semibold">Vous êtes arrivé</h2>
          <p className="text-sm text-foreground/60 mt-1">{destination.name}</p>
        </div>
        <button
          type="button"
          className="bg-green-600 text-white rounded-full px-8 py-3 text-lg font-semibold"
          onClick={onExit}
        >
          Terminer
        </button>
      </div>
    );
  }

  return (
    <>
      <button
        className="absolute top-[calc(6rem+env(safe-area-inset-top))] left-[calc(1rem+env(safe-area-inset-left))] bg-background p-2 rounded-full z-30"
        onClick={handleExit}
        aria-label="Quitter la navigation"
      >
        <X width={24} height={24} className="text-foreground" />
      </button>

      {next && (
        <div className="absolute top-[calc(1rem+env(safe-area-inset-top))] left-[calc(0.5rem+env(safe-area-inset-left))] right-[calc(0.5rem+env(safe-area-inset-right))] z-30 bg-background rounded-2xl px-4 py-3 flex items-center gap-3 shadow-md">
          <div className="shrink-0 bg-blue-500 text-white rounded-full p-2">
            <InstructionIcon sign={next.sign} />
          </div>
          <div className="flex flex-col">
            <span className="font-semibold text-lg">
              {formatDistance(distanceToNext)}
            </span>
            <span className="text-sm text-foreground/70 truncate w-full">
              {next.text}
            </span>
          </div>
        </div>
      )}

      <div className="absolute bottom-0 left-0 right-0 z-30 bg-background rounded-t-2xl p-4 pb-12 flex flex-col justify-between items-center gap-4">
        {/* Center button */}
        {!followUser && showFreeMapBadge && (
          <button
            type="button"
            className="absolute -top-12 right-3 z-30 flex items-center gap-2 rounded-full bg-background px-3 py-2 shadow-md"
            onClick={handleRecenter}
            aria-label="Recentrer sur ma position"
            title="Recentrer sur ma position"
          >
            <LocateFixed width={18} height={18} className="text-blue-600" />
            <span className="text-sm font-medium text-foreground">
              Recentrer
            </span>
          </button>
        )}

        <div className="absolute -top-22 left-3 z-30 flex flex-col items-center gap-2">
          {/* Vitesse actuelle */}
          <div className="rounded-full size-19 bg-background flex flex-col items-center justify-center">
            <span
              className={`text-3xl font-bold tabular-nums ${isOverLimit ? "text-red-400" : "text-foreground"}`}
            >
              {speed}
            </span>
            <span className="text-xs opacity-70">km/h</span>
          </div>

          {/* Panneau limitation */}
          {speedLimit !== null && (
            <div className="absolute -top-1.5 -right-1.5 w-8 h-8 rounded-full bg-white border-4 border-red-600 flex items-center justify-center shadow-md overflow-hidden">
              <span className="text-sm font-semibold text-black leading-0">
                {speedLimit}
              </span>
            </div>
          )}
        </div>

        {!isOnline && (
          <div className="bg-orange-500 text-white text-sm font-medium rounded-full px-4 py-1.5 shadow-md">
            Hors connexion
          </div>
        )}

        {recalculationError && (
          <div className="w-full bg-red-100 text-red-700 rounded-xl px-4 py-2 text-sm text-center">
            Impossible de recalculer l&apos;itinéraire ({recalculationError})
          </div>
        )}

        {/* Progress infos */}
        <div className="w-full text-center">
          {isRecalculating ? (
            <span className="block font-semibold text-blue-500">
              Recalcul de l&apos;itinéraire...
            </span>
          ) : (
            <>
              <span className="block font-semibold">
                {formatDistance(progress.distanceRemaining)} restants
              </span>
              <span className="block text-xs text-foreground/60 truncate">
                {current?.text ?? destination.name}
              </span>
            </>
          )}
        </div>

        {progress.isOffRoute && !isRecalculating && (
          <span className="text-orange-500 text-sm w-full text-center">
            Hors trajet
          </span>
        )}
      </div>
    </>
  );
}

function turfEmptyLine(): GeoJSON.Feature<GeoJSON.LineString> {
  return {
    type: "Feature",
    properties: {},
    geometry: { type: "LineString", coordinates: [] },
  };
}
