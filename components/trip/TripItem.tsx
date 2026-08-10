"use client";

import { JSX, useCallback, useEffect, useRef, useState } from "react";
import { TripWithPoints } from "@/lib/db/tripHistory";
import Map from "../Map";
import {
  Map as MapLibre,
  LngLatBounds,
  Marker,
  GeoJSONSource,
} from "maplibre-gl";
import { buildTripEndPoint, buildTripStartPoint } from "@/lib/map/utils";

interface TripItemProps {
  trip: TripWithPoints;
}

export default function TripItem({ trip }: TripItemProps): JSX.Element {
  const mapRef = useRef<MapLibre | null>(null);
  const [mapInstance, setMapInstance] = useState<MapLibre | null>(null);
  const handleMapReady = useCallback((map: MapLibre | null) => {
    setMapInstance(map);
  }, []);

  // Afficher les points avec un layer et un zoom adapté
  useEffect(() => {
    if (!mapInstance || trip.points.length === 0) {
      return;
    }

    // Ajouter point de départ et d'arrivée (Marker)
    const startPoint = trip.points[0];
    const endPoint = trip.points[trip.points.length - 1];

    new Marker({ element: buildTripStartPoint() })
      .setLngLat([startPoint.longitude, startPoint.latitude])
      .addTo(mapInstance);

    new Marker({ element: buildTripEndPoint(), anchor: "bottom" })
      .setLngLat([endPoint.longitude, endPoint.latitude])
      .addTo(mapInstance);

    // Calculer les bounds pour zoomer sur tous les points du trajet
    const bounds = new LngLatBounds();
    trip.points.forEach((point) => {
      bounds.extend([point.longitude, point.latitude]);
    });
    mapInstance.fitBounds(bounds, { padding: 20, duration: 0 });

    // Ajouter un layer pour les points du trajet
    const geojson: GeoJSON.Feature<GeoJSON.LineString> = {
      type: "Feature",
      properties: {},
      geometry: {
        type: "LineString",
        coordinates: trip.points.map((point) => [
          point.longitude,
          point.latitude,
        ]),
      },
    };

    if (mapInstance.getSource("trip-points")) {
      (mapInstance.getSource("trip-points") as GeoJSONSource).setData(geojson);
    } else {
      mapInstance.addSource("trip-points", {
        type: "geojson",
        data: geojson,
      });
      mapInstance.addLayer({
        id: "trip-points-layer",
        type: "line",
        source: "trip-points",
        layout: { "line-join": "round", "line-cap": "round" },
        paint: { "line-color": "#3b82f6", "line-width": 2 },
      });
    }
  }, [mapInstance, trip.points]);

  return (
    <li className="flex gap-3 bg-foreground/10 p-2 rounded-md">
      <div className="size-40 bg-background/50 rounded-md overflow-hidden">
        <Map
          ref={mapRef}
          disableInteractions={true}
          onMapReady={handleMapReady}
        />
      </div>

      <div className="flex flex-col justify-between">
        <p>{trip.destinationName}</p>
        <p className="text-sm">
          {new Date(trip.startedAt).toLocaleString("fr-FR", {
            dateStyle: "short",
            timeStyle: "short",
          })}
        </p>
      </div>
    </li>
  );
}
