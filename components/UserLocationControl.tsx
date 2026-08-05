"use client";

import { JSX, useCallback, useEffect, useRef } from "react";
import { Map as MapLibre, Marker } from "maplibre-gl";
import { useGeolocationContext } from "@/lib/context/GeolocationContext";
import { LocateFixed } from "lucide-react";
import { buildUserLocationPoint } from "@/lib/map/utils";

interface UserLocationControlProps {
  map: MapLibre | null;
  zoom?: number;
}

export default function UserLocationControl({
  map,
  zoom = 10.3,
}: UserLocationControlProps): JSX.Element {
  const { position, permission, isLocating, locate } = useGeolocationContext();
  const markerRef = useRef<Marker | null>(null);
  // true si l'utilisateur a cliqué et qu'on attend une position pour centrer
  const wantsCenterRef = useRef(false);

  // Ce effect ne fait QUE suivre la position (marqueur), jamais de flyTo.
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

    // On centre ici seulement si un clic l'a explicitement demandé et
    // qu'on attendait une position fraîche pour le faire.
    if (wantsCenterRef.current) {
      wantsCenterRef.current = false;
      map.flyTo({ center: [longitude, latitude], zoom, duration: 1000 });
    }
  }, [map, position, zoom]);

  // Le clic est le SEUL déclencheur du centrage.
  const handleClick = useCallback(() => {
    if (!map) return;

    if (position) {
      // Position déjà connue (watchPosition tourne en continu grâce au
      // context) : on centre immédiatement, pas besoin d'attendre.
      const { latitude, longitude } = position.coords;
      // Met le nord vers le haut
      map.flyTo({
        center: [longitude, latitude],
        zoom,
        duration: 1000,
        bearing: 0,
        pitch: 0,
      });
    } else {
      // Pas encore de position : on marque l'intention, le centrage se
      // fera dès que l'effect ci-dessus recevra la prochaine position.
      wantsCenterRef.current = true;
      locate();
    }
  }, [map, position, zoom, locate]);

  useEffect(() => {
    handleClick(); // on centre dès que la permission est accordée

    return () => {
      markerRef.current?.remove();
      markerRef.current = null;
    };
  }, [handleClick]);

  return (
    <button
      type="button"
      onClick={handleClick}
      disabled={isLocating}
      className="absolute bottom-4 right-[calc(1rem+env(safe-area-inset-right))] z-10 flex h-11 w-11 items-center justify-center rounded-full bg-background shadow-md active:scale-95 transition-transform"
      aria-label="Me géolocaliser"
      title={
        permission === "denied"
          ? "Géolocalisation refusée, vérifiez les permissions du navigateur"
          : "Centrer sur ma position"
      }
    >
      {isLocating ? (
        <span className="h-4 w-4 animate-spin rounded-full border-2 border-gray-300 border-t-blue-600" />
      ) : (
        <LocateFixed
          width={20}
          height={20}
          className={permission === "denied" ? "text-red-600" : "text-blue-600"}
        />
      )}
    </button>
  );
}
