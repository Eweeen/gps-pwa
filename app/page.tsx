"use client";

import Map from "@/components/Map";
import { JSX, useCallback, useRef, useState } from "react";
import { Map as MapLibre } from "maplibre-gl";
import { GeolocationProvider } from "@/lib/context/GeolocationContext";
import GeolocationGate from "@/components/GeolocationGate";
import UserLocationControl from "@/components/UserLocationControl";
import Navbar from "@/components/Navbar";
import { useViewportHeight } from "@/lib/hooks/useViewportHeight";
import { GraphHopperHit, GraphHopperPath } from "@/lib/map/types";
import Destination from "@/components/Destination";
import Navigation from "@/components/Navigation";
import { exportAllTrips } from "@/lib/db/tripHistory";
import { downloadJson } from "@/lib/exportUtils";

type Screen =
  | { mode: "idle" }
  | { mode: "previewing"; destination: GraphHopperHit }
  | { mode: "navigating"; destination: GraphHopperHit; route: GraphHopperPath };

export default function Home(): JSX.Element {
  const mapRef = useRef<MapLibre | null>(null);
  const [mapInstance, setMapInstance] = useState<MapLibre | null>(null);
  const handleMapReady = useCallback((map: MapLibre | null) => {
    setMapInstance(map);
  }, []);
  const [screen, setScreen] = useState<Screen>({ mode: "idle" });

  useViewportHeight();

  return (
    <GeolocationProvider>
      <div className="w-full h-full relative">
        <GeolocationGate>
          <Map
            ref={mapRef}
            disableInteractions={false}
            onMapReady={handleMapReady}
          />

          {screen.mode === "idle" && (
            <>
              <Navbar
                onSearchSelect={(dest) =>
                  setScreen({ mode: "previewing", destination: dest })
                }
              />
              <UserLocationControl map={mapInstance} />
            </>
          )}

          {screen.mode === "previewing" && (
            <Destination
              map={mapInstance}
              destination={screen.destination}
              onStart={(route) =>
                setScreen({
                  mode: "navigating",
                  destination: screen.destination,
                  route,
                })
              }
              onClose={() => setScreen({ mode: "idle" })}
            />
          )}

          {screen.mode === "navigating" && (
            <Navigation
              map={mapInstance}
              destination={screen.destination}
              route={screen.route}
              onExit={() => setScreen({ mode: "idle" })}
            />
          )}

          {process.env.NODE_ENV === "development" && (
            <button
              type="button"
              className="absolute bottom-4 left-1/2 -translate-x-1/2 text-orange-500 font-bold underline"
              onClick={async () => {
                const data = await exportAllTrips();
                downloadJson(data, `trips-export-${Date.now()}.json`);
              }}
            >
              Exporter les trajets (dev)
            </button>
          )}
        </GeolocationGate>
      </div>
    </GeolocationProvider>
  );
}
