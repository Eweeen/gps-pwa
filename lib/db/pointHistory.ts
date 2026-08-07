import { getDB, PointHistoryEntry } from "./index";
import type { GraphHopperHit } from "../map/types";

const MAX_ENTRIES = 10;

export async function savePoint(hit: GraphHopperHit): Promise<void> {
  const db = await getDB();
  const tx = db.transaction("points", "readwrite");
  const store = tx.objectStore("points");

  await store.put({
    ...hit,
    savedAt: Date.now(),
  });

  const index = store.index("by-savedAt");
  const count = await index.count();

  if (count > MAX_ENTRIES) {
    const excess = count - MAX_ENTRIES;
    let cursor = await index.openCursor();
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
  return all.reverse();
}
