"use client";

import { useCallback, useEffect, useRef } from "react";
import { useGeolocationContext } from "@/lib/context/GeolocationContext";
import { createTrip, endTrip, addTripPoints } from "@/lib/db/tripHistory";
import type { TripPoint } from "@/lib/db";
import { GraphHopperHit } from "@/lib/map/types";

const RECORD_INTERVAL_MS = 3000;
const FLUSH_BATCH_SIZE = 10;

export function useTripRecorder(destination: GraphHopperHit, active: boolean) {
  const { position, isSimulating } = useGeolocationContext();
  const tripIdRef = useRef<string | null>(null);
  const lastRecordRef = useRef(0);
  const bufferRef = useRef<TripPoint[]>([]);

  const flushBuffer = useCallback(async () => {
    if (bufferRef.current.length === 0) return;
    const toFlush = bufferRef.current;
    bufferRef.current = [];
    await addTripPoints(toFlush);
  }, []);

  useEffect(() => {
    if (!active || isSimulating) return;

    const tripId = crypto.randomUUID();
    tripIdRef.current = tripId;
    createTrip(tripId, destination.name);

    return () => {
      flushBuffer();
      endTrip(tripId);
      tripIdRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active, isSimulating]);

  useEffect(() => {
    if (!active || isSimulating || !position || !tripIdRef.current) return;

    const now = Date.now();
    if (now - lastRecordRef.current < RECORD_INTERVAL_MS) return;
    lastRecordRef.current = now;

    bufferRef.current.push({
      tripId: tripIdRef.current,
      timestamp: now,
      latitude: position.coords.latitude,
      longitude: position.coords.longitude,
      speed: position.coords.speed,
      heading: position.coords.heading,
      accuracy: position.coords.accuracy,
    });

    if (bufferRef.current.length >= FLUSH_BATCH_SIZE) {
      flushBuffer();
    }
  }, [active, isSimulating, position, flushBuffer]);
}
