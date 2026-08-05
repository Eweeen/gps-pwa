import { openDB, DBSchema, IDBPDatabase } from "idb";
import type { GraphHopperHit } from "./map/types";

interface PointHistoryEntry extends GraphHopperHit {
  savedAt: number;
}

interface PointHistoryDB extends DBSchema {
  points: {
    key: number; // osm_id
    value: PointHistoryEntry;
    indexes: { "by-savedAt": number };
  };
}

const MAX_ENTRIES = 10;

let dbPromise: Promise<IDBPDatabase<PointHistoryDB>> | null = null;

function getDB() {
  if (!dbPromise) {
    dbPromise = openDB<PointHistoryDB>("gps-app-db", 1, {
      upgrade(db) {
        const store = db.createObjectStore("points", { keyPath: "osm_id" });
        store.createIndex("by-savedAt", "savedAt");
      },
    });
  }
  return dbPromise;
}

export async function savePoint(hit: GraphHopperHit): Promise<void> {
  const db = await getDB();
  const tx = db.transaction("points", "readwrite");
  const store = tx.objectStore("points");

  await store.put({
    ...hit,
    savedAt: Date.now(),
  });

  // Rotation : si on dépasse MAX_ENTRIES, supprime les plus anciens
  const index = store.index("by-savedAt");
  const count = await index.count();

  if (count > MAX_ENTRIES) {
    const excess = count - MAX_ENTRIES;
    let cursor = await index.openCursor(); // ordre croissant = plus ancien en premier
    let deleted = 0;

    while (cursor && deleted < excess) {
      await cursor.delete();
      deleted++;
      cursor = await cursor.continue();
    }
  }

  await tx.done;
}

export async function getPoint(
  osmId: number,
): Promise<PointHistoryEntry | undefined> {
  const db = await getDB();
  return db.get("points", osmId);
}

export async function getAllPoints(): Promise<PointHistoryEntry[]> {
  const db = await getDB();
  const all = await db.getAllFromIndex("points", "by-savedAt");
  return all.reverse(); // plus récent en premier
}
