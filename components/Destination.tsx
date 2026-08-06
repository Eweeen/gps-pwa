"use client";

import { JSX, useCallback, useEffect, useRef, useState } from "react";
import {
  Map as MapLibre,
  Marker,
  GeoJSONSource,
  LngLatBounds,
} from "maplibre-gl";
import { GraphHopperHit, GraphHopperPath } from "@/lib/map/types";
import { Clock, Flag, Ruler, Send, X } from "lucide-react";
import { useGeolocationContext } from "@/lib/context/GeolocationContext";
import {
  buildUserLocationPoint,
  formatDistance,
  formatDuration,
} from "@/lib/map/utils";
import { fetchDirections } from "@/lib/map/directions";

interface DestinationProps {
  map: MapLibre | null;
  destination: GraphHopperHit;
  onStart: (route: GraphHopperPath) => void;
  onClose: () => void;
}

export default function Destination({
  map,
  destination,
  onStart,
  onClose,
}: DestinationProps): JSX.Element {
  const { position, startSimulation } = useGeolocationContext();
  const markerRef = useRef<Marker | null>(null);
  const destMarkerRef = useRef<Marker | null>(null);
  const [route, setRoute] = useState<GraphHopperPath | null>(null);
  const hasFetchedRef = useRef(false); // évite de re-fetch à chaque tick GPS

  const handleStart = useCallback(
    (startedRoute: GraphHopperPath) => {
      onStart(startedRoute);
      if (markerRef.current) {
        markerRef.current.remove();
        markerRef.current = null;
      }
      if (destMarkerRef.current) {
        destMarkerRef.current.remove();
        destMarkerRef.current = null;
      }
      if (map && map.getLayer("route-line")) {
        map.removeLayer("route-line");
      }
      if (map && map.getSource("route")) {
        map.removeSource("route");
      }
    },
    [onStart, map],
  );

  const handleClose = useCallback(() => {
    onClose();
    if (markerRef.current) {
      markerRef.current.remove();
      markerRef.current = null;
    }
    if (destMarkerRef.current) {
      destMarkerRef.current.remove();
      destMarkerRef.current = null;
    }
    if (map && map.getLayer("route-line")) {
      map.removeLayer("route-line");
    }
    if (map && map.getSource("route")) {
      map.removeSource("route");
    }
  }, [onClose, map]);

  const fetchRoute = useCallback(
    async (lat: number, lng: number): Promise<void> => {
      if (!map) return;

      // Ajouter le point de destination sur la map
      if (destMarkerRef.current) {
        destMarkerRef.current.setLngLat([
          destination.point.lng,
          destination.point.lat,
        ]);
      } else {
        destMarkerRef.current = new Marker()
          .setLngLat([destination.point.lng, destination.point.lat])
          .addTo(map);
      }

      const { point } = destination;

      try {
        const data = await fetchDirections({
          fromLat: lat,
          fromLng: lng,
          toLat: point.lat,
          toLng: point.lng,
        });

        setRoute(data);
        const sourceId = "route";
        const geojson: GeoJSON.Feature<GeoJSON.LineString> = {
          type: "Feature",
          properties: {},
          geometry: (data as GraphHopperPath)
            .points as unknown as GeoJSON.LineString,
        };

        if (map.getSource(sourceId)) {
          (map.getSource(sourceId) as GeoJSONSource).setData(geojson);
        } else {
          map.addSource(sourceId, { type: "geojson", data: geojson });
          map.addLayer({
            id: "route-line",
            type: "line",
            source: sourceId,
            layout: { "line-join": "round", "line-cap": "round" },
            paint: { "line-color": "#3b82f6", "line-width": 4 },
          });
        }

        const coords = geojson.geometry.coordinates as [number, number][];
        const bounds = coords.reduce(
          (b, c) => b.extend(c),
          new LngLatBounds(coords[0], coords[0]),
        );

        map.fitBounds(bounds, {
          padding: {
            top: 80,
            bottom: window.innerHeight * 0.5,
            left: 40,
            right: 40,
          },
        });
      } catch (err) {
        console.error("Erreur lors du calcul de l'itinéraire", err);
      }
    },
    [map, destination],
  );

  // Fetch l'itinéraire une seule fois, dès qu'on a une position et une carte
  useEffect(() => {
    if (!map || !position || hasFetchedRef.current) return;

    hasFetchedRef.current = true;
    fetchRoute(position.coords.latitude, position.coords.longitude);
  }, [map, position, fetchRoute]);

  // Reset le flag si la destination change, pour permettre un nouveau fetch
  useEffect(() => {
    hasFetchedRef.current = false;
  }, [destination]);

  // Marqueur de position utilisateur (suivi continu, indépendant du fetch)
  useEffect(() => {
    if (!map || !position) return;

    const { latitude, longitude } = position.coords;

    if (!markerRef.current) {
      const el = buildUserLocationPoint();

      markerRef.current = new Marker({ element: el })
        .setLngLat([longitude, latitude])
        .addTo(map);
    } else {
      markerRef.current.setLngLat([longitude, latitude]);
    }
  }, [map, position]);

  // Nettoyage de la source/layer route au démontage
  useEffect(() => {
    return () => {
      if (!map) return;

      try {
        if (map.getLayer("route-line")) map.removeLayer("route-line");
        if (map.getSource("route")) map.removeSource("route");
      } catch (err) {
        // La carte peut déjà être en cours de démontage/suppression
        // (map.remove() appelé ailleurs) : on ignore silencieusement.
        console.warn(
          "Impossible de nettoyer la source/layer route : la carte est déjà en cours de démontage.",
          err,
        );
      }
    };
  }, [map]);

  return (
    <>
      {/* Close Button */}
      <button
        className="absolute top-[calc(1rem+env(safe-area-inset-top))] left-[calc(1rem+env(safe-area-inset-right))] bg-background p-2 rounded-full"
        onClick={handleClose}
        aria-label="Close"
      >
        <X width={24} height={24} className="text-foreground" />
      </button>

      {/* Content */}
      <div className="absolute bottom-0 right-[calc(env(safe-area-inset-right))] left-[calc(env(safe-area-inset-left))] z-30 flex flex-col p-4 rounded-t-3xl bg-background">
        <div className="h-1 w-1/3 rounded-full bg-foreground/50 mx-auto mb-4"></div>

        {route && (
          <div className="flex items-center gap-4 mb-4">
            <div className="flex gap-2 items-center">
              <Ruler size={16} className="text-foreground" />
              <span>{formatDistance(route.distance)}</span>
            </div>
            <div className="flex gap-2 items-center">
              <Clock size={16} className="text-foreground" />
              <span>{formatDuration(route.time)}</span>
            </div>
          </div>
        )}

        <div className="flex flex-col gap-2">
          {/* Starting Point */}
          <div className="bg-foreground/10 p-2 rounded-lg flex gap-2 items-center">
            <div className="size-8 flex gap-2 items-center justify-center bg-foreground/20 rounded-lg">
              <Send size={16} />
            </div>
            <span>De</span>
            <button type="button" className="cursor-pointer">
              <span className="text-blue-500">Ma position</span>
            </button>
          </div>
          {/* Destination Point */}
          <div className="bg-foreground/10 p-2 rounded-lg flex gap-2 items-center">
            <div className="size-8 flex gap-2 items-center justify-center bg-foreground/20 rounded-lg">
              <Flag size={16} />
            </div>
            <span>à</span>
            <button type="button" className="cursor-pointer">
              <span className="text-blue-500">{destination.name}</span>
            </button>
          </div>
        </div>

        <div className="flex-1"></div>

        <div className="flex items-center justify-end gap-8 mt-4 mb-2">
          {process.env.NODE_ENV === "development" && route && (
            <button
              type="button"
              className="text-orange-500 underline"
              onClick={() => {
                startSimulation(route);
                handleStart(route);
              }}
            >
              Simuler ce trajet (dev)
            </button>
          )}
          <button
            className="bg-green-600 text-white rounded-full px-6 py-3 text-lg font-semibold"
            onClick={() => route && handleStart(route)}
            disabled={!route}
          >
            Démarrer
          </button>
        </div>
      </div>
    </>
  );
}
