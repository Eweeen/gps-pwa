"use client";

import { getTripsWithPoints, TripWithPoints } from "@/lib/db/tripHistory";
import { JSX, useEffect, useState } from "react";
import TripItem from "./TripItem";

export default function TripList(): JSX.Element {
  const [trips, setTrips] = useState<TripWithPoints[]>([]);

  useEffect(() => {
    const fetchTrips = async () => {
      const tripsData = await getTripsWithPoints();
      setTrips(tripsData);
    };

    fetchTrips();
  }, []);

  return (
    <div className="flex flex-col gap-2">
      <h2 className="text-xl font-semibold">Trajets ({trips.length})</h2>

      {trips.length === 0 ? (
        <p>Aucun trajet enregistré.</p>
      ) : (
        <ul className="flex flex-col gap-2">
          {trips.map((trip) => (
            <>
              {trip.points.length > 1 && <TripItem key={trip.id} trip={trip} />}
            </>
          ))}
        </ul>
      )}
    </div>
  );
}
