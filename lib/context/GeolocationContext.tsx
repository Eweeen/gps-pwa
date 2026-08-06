"use client";

import {
  createContext,
  JSX,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
} from "react";
import { useGeolocation } from "@/lib/hooks/useGeolocation";
import { GraphHopperPath } from "@/lib/map/types";
import { createRouteSimulator, RouteSimulator } from "@/lib/map/simulateRoute";

type BaseGeolocation = ReturnType<typeof useGeolocation>;

interface GeolocationContextValue extends Omit<BaseGeolocation, "position"> {
  position: GeolocationPosition | null;
  isSimulating: boolean;
  startSimulation: (route: GraphHopperPath) => void;
  stopSimulation: () => void;
}

const GeolocationContext = createContext<GeolocationContextValue | null>(null);

export function GeolocationProvider({
  children,
}: {
  children: React.ReactNode;
}): JSX.Element {
  const real = useGeolocation({ watch: true });
  const [simulatedPosition, setSimulatedPosition] =
    useState<GeolocationPosition | null>(null);
  const [isSimulating, setIsSimulating] = useState(false);
  const simulatorRef = useRef<RouteSimulator | null>(null);

  const stopSimulation = useCallback(() => {
    simulatorRef.current?.stop();
    simulatorRef.current = null;
    setIsSimulating(false);
    setSimulatedPosition(null);
  }, []);

  const startSimulation = useCallback(
    (route: GraphHopperPath) => {
      stopSimulation();

      const simulator = createRouteSimulator(route, setSimulatedPosition, () =>
        setIsSimulating(false),
      );
      simulatorRef.current = simulator;

      // On fixe une position initiale ET active isSimulating dans le même batch,
      // pour qu'aucun render intermédiaire n'ait position=null.
      setSimulatedPosition(simulator.getInitialPosition());
      setIsSimulating(true);

      simulator.start();
    },
    [stopSimulation],
  );

  const position = isSimulating ? simulatedPosition : real.position;

  // Mémorisé : ne change QUE si une de ses vraies dépendances change,
  // évite de re-render tous les consommateurs à chaque render du Provider.
  const value = useMemo<GeolocationContextValue>(
    () => ({
      ...real,
      position,
      isSimulating,
      startSimulation,
      stopSimulation,
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [
      real.permission,
      real.error,
      real.isLocating,
      real.locate,
      real.stopWatching,
      position,
      isSimulating,
      startSimulation,
      stopSimulation,
    ],
  );

  return (
    <GeolocationContext.Provider value={value}>
      {children}
    </GeolocationContext.Provider>
  );
}

export function useGeolocationContext(): GeolocationContextValue {
  const ctx = useContext(GeolocationContext);
  if (!ctx) {
    throw new Error(
      "useGeolocationContext must be used within a GeolocationProvider",
    );
  }
  return ctx;
}
