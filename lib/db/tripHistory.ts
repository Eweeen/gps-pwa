import { getDB, Trip, TripPoint } from "./index";

export interface TripExport {
  trip: Trip;
  points: TripPoint[];
}

export interface TripWithPoints extends Trip {
  points: TripPoint[];
}

export async function createTrip(
  id: string,
  destinationName: string,
): Promise<void> {
  const db = await getDB();
  await db.put("trips", {
    id,
    destinationName,
    startedAt: Date.now(),
    endedAt: null,
    distanceMeters: null,
  });
}

export async function endTrip(
  id: string,
  distanceMeters?: number,
): Promise<void> {
  const db = await getDB();
  const trip = await db.get("trips", id);
  if (!trip) return;

  await db.put("trips", {
    ...trip,
    endedAt: Date.now(),
    distanceMeters: distanceMeters ?? trip.distanceMeters,
  });
}

export async function addTripPoints(points: TripPoint[]): Promise<void> {
  if (points.length === 0) return;

  const db = await getDB();
  const tx = db.transaction("tripPoints", "readwrite");
  await Promise.all(points.map((p) => tx.store.add(p)));
  await tx.done;
}

export async function getAllTrips(): Promise<Trip[]> {
  const db = await getDB();
  const all = await db.getAllFromIndex("trips", "by-startedAt");
  return all.reverse(); // plus récent en premier
}

export async function getTripPoints(tripId: string): Promise<TripPoint[]> {
  const db = await getDB();
  return db.getAllFromIndex("tripPoints", "by-tripId", tripId);
}

export async function deleteTrip(tripId: string): Promise<void> {
  const db = await getDB();
  await db.delete("trips", tripId);

  const tx = db.transaction("tripPoints", "readwrite");
  const points = await db.getAllFromIndex("tripPoints", "by-tripId", tripId);
  await Promise.all(points.map((p) => tx.store.delete(p.id!)));
  await tx.done;
}

export async function getTripsWithPoints(): Promise<TripWithPoints[]> {
  const trips = await getAllTrips();
  const db = await getDB();

  const tripsWithPoints: TripWithPoints[] = await Promise.all(
    trips.map(async (trip) => {
      const points = await db.getAllFromIndex(
        "tripPoints",
        "by-tripId",
        trip.id,
      );
      return { ...trip, points };
    }),
  );

  return tripsWithPoints;
}

export async function exportAllTrips(): Promise<TripExport[]> {
  const trips = await getAllTrips();
  const db = await getDB();

  const exports = await Promise.all(
    trips.map(async (trip) => ({
      trip,
      points: await db.getAllFromIndex("tripPoints", "by-tripId", trip.id),
    })),
  );

  return exports;
}

export async function exportTrip(tripId: string): Promise<TripExport | null> {
  const db = await getDB();
  const trip = await db.get("trips", tripId);
  if (!trip) return null;

  const points = await db.getAllFromIndex("tripPoints", "by-tripId", tripId);
  return { trip, points };
}

export async function importTrips(data: TripExport[]): Promise<void> {
  const db = await getDB();

  for (const { trip, points } of data) {
    await db.put("trips", trip);
    const tx = db.transaction("tripPoints", "readwrite");
    await Promise.all(points.map((p) => tx.store.put(p)));
    await tx.done;
  }
}
