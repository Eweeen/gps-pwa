import { openDB, DBSchema, IDBPDatabase } from "idb";
import type { GraphHopperHit } from "../map/types";

export interface PointHistoryEntry extends GraphHopperHit {
  savedAt: number;
}

export interface Trip {
  id: string;
  destinationName: string;
  startedAt: number;
  endedAt: number | null;
  distanceMeters: number | null;
}

export interface TripPoint {
  id?: number; // autoIncrement
  tripId: string;
  timestamp: number;
  latitude: number;
  longitude: number;
  speed: number | null;
  heading: number | null;
  accuracy: number | null;
}

interface AppDB extends DBSchema {
  points: {
    key: number; // osm_id
    value: PointHistoryEntry;
    indexes: { "by-savedAt": number };
  };
  trips: {
    key: string;
    value: Trip;
    indexes: { "by-startedAt": number };
  };
  tripPoints: {
    key: number;
    value: TripPoint;
    indexes: { "by-tripId": string };
  };
}

const DB_NAME = "gps-app-db";
const DB_VERSION = 2; // 👈 incrémenté depuis 1

let dbPromise: Promise<IDBPDatabase<AppDB>> | null = null;

export function getDB(): Promise<IDBPDatabase<AppDB>> {
  if (!dbPromise) {
    dbPromise = openDB<AppDB>(DB_NAME, DB_VERSION, {
      upgrade(db, oldVersion) {
        // v1 → création initiale du store "points" (historique de recherche)
        if (oldVersion < 1) {
          const store = db.createObjectStore("points", { keyPath: "osm_id" });
          store.createIndex("by-savedAt", "savedAt");
        }

        // v1 → v2 : ajout des stores pour l'enregistrement de trajets
        if (oldVersion < 2) {
          const trips = db.createObjectStore("trips", { keyPath: "id" });
          trips.createIndex("by-startedAt", "startedAt");

          const points = db.createObjectStore("tripPoints", {
            keyPath: "id",
            autoIncrement: true,
          });
          points.createIndex("by-tripId", "tripId");
        }
      },
    });
  }
  return dbPromise;
}
