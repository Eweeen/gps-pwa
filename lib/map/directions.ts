import { GraphHopperPath } from "@/lib/map/types";

interface FetchDirectionsParams {
  fromLat: number;
  fromLng: number;
  toLat: number;
  toLng: number;
  vehicle?: string;
}

export async function fetchDirections({
  fromLat,
  fromLng,
  toLat,
  toLng,
  vehicle = "car",
}: FetchDirectionsParams): Promise<GraphHopperPath> {
  const params = new URLSearchParams({ vehicle });
  params.append("point", `${fromLat},${fromLng}`);
  params.append("point", `${toLat},${toLng}`);

  const res = await fetch(`/api/directions?${params}`);
  const data = await res.json();

  if (data.error) {
    throw new Error(data.error);
  }

  return data as GraphHopperPath;
}
