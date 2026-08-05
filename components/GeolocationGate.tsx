"use client";

import { JSX, useEffect } from "react";
import { useGeolocationContext } from "@/lib/context/GeolocationContext";
import { useHasMounted } from "@/lib/hooks/useHasMounted";
import { LocateFixed } from "lucide-react";

export default function GeolocationGate({
  children,
}: {
  children: React.ReactNode;
}): JSX.Element {
  const hasMounted = useHasMounted();
  const { position, permission, isLocating, error, locate } =
    useGeolocationContext();

  useEffect(() => {
    if (!hasMounted) return;
    locate();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hasMounted]);

  // Rendu identique serveur / premier rendu client : neutre, sans branche
  // dépendant de `navigator` ou de `permission`.
  if (!hasMounted) {
    return (
      <div className="flex h-full w-full items-center justify-center p-6 text-center">
        <span className="h-6 w-6 animate-spin rounded-full border-2 border-gray-300 border-t-blue-600" />
      </div>
    );
  }

  if (permission === "unsupported") {
    return (
      <div className="flex h-full w-full items-center justify-center p-6 text-center">
        <p>
          Votre navigateur ne supporte pas la géolocalisation. Cette application
          en a besoin pour fonctionner.
        </p>
      </div>
    );
  }

  if (position) {
    return <>{children}</>;
  }

  return (
    <div className="flex h-full w-full flex-col items-center justify-center gap-4 p-6 text-center">
      <LocateFixed width={48} height={48} className="text-blue-600" />

      <h2 className="text-lg font-semibold">Position requise</h2>
      <p className="text-sm text-gray-600 max-w-xs">
        Cette application a besoin de votre position pour fonctionner comme GPS.
        Autorisez l&apos;accès pour continuer.
      </p>

      {permission === "denied" && (
        <p className="text-sm text-red-600 max-w-xs">
          La géolocalisation a été refusée. Vérifiez les réglages de
          localisation de votre navigateur pour ce site, puis réessayez.
        </p>
      )}

      {error && permission !== "denied" && (
        <p className="text-sm text-red-600 max-w-xs">
          Une erreur est survenue ({error.message}). Réessayez.
        </p>
      )}

      <button
        type="button"
        onClick={locate}
        disabled={isLocating}
        className="rounded-full bg-blue-600 px-6 py-2 text-white disabled:opacity-50"
      >
        {isLocating ? "Localisation en cours..." : "Autoriser ma position"}
      </button>
    </div>
  );
}
