"use client";

import { createContext, JSX, useContext } from "react";
import { useGeolocation } from "@/lib/hooks/useGeolocation";

type GeolocationContextValue = ReturnType<typeof useGeolocation>;

const GeolocationContext = createContext<GeolocationContextValue | null>(null);

export function GeolocationProvider({
  children,
}: {
  children: React.ReactNode;
}): JSX.Element {
  // Un seul watchPosition pour toute l'app, partagé par tous les consommateurs
  const geolocation = useGeolocation({ watch: true });

  return (
    <GeolocationContext.Provider value={geolocation}>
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
