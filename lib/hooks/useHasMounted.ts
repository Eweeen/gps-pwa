"use client";

import { useSyncExternalStore } from "react";

// Pas de vraie souscription nécessaire ici : rien ne change après le montage,
// donc `subscribe` ne fait jamais rien (noop) et ne notifie jamais de changement.
function subscribe() {
  return () => {};
}

function getSnapshot(): boolean {
  return true; // côté client, après hydratation
}

function getServerSnapshot(): boolean {
  return false; // côté serveur / avant hydratation
}

export function useHasMounted(): boolean {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}
