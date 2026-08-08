"use client";

import { Trip } from "@/lib/db";
import { getAllTrips } from "@/lib/db/tripHistory";
import { JSX, useEffect, useState } from "react";

export default function TripList(): JSX.Element {
  const [trips, setTrips] = useState<Trip[]>([]);

  useEffect(() => {
    const fetchTrips = async () => {
      const tripsData = await getAllTrips();
      setTrips(tripsData);
    };

    fetchTrips();
  }, []);

  return (
    <div className="flex flex-col gap-2">
      <h2 className="text-xl font-semibold">Trajets</h2>

      {trips.length === 0 ? (
        <p>Aucun trajet enregistré.</p>
      ) : (
        <ul>
          {trips.map((trip) => (
            <li key={trip.id}>
              {trip.destinationName} - Started at:{" "}
              {new Date(trip.startedAt).toLocaleString()}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
