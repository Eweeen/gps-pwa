import { GraphHopperRouteResponse } from "@/lib/map/types";
import { NextRequest, NextResponse } from "next/server";

export async function GET(req: NextRequest) {
  const points = req.nextUrl.searchParams.getAll("point");
  const vehicle = req.nextUrl.searchParams.get("vehicle") ?? "car";

  if (points.length < 2) {
    return NextResponse.json(
      { error: "Il faut au moins 2 points (départ + arrivée)" },
      { status: 400 },
    );
  }

  const url = new URL("https://graphhopper.com/api/1/route");
  points.forEach((p) => url.searchParams.append("point", p));
  url.searchParams.set("profile", vehicle);
  url.searchParams.set("snap_prevention", "motorway");
  url.searchParams.set("points_encoded", "false"); // renvoie du GeoJSON, pas une polyline encodée
  url.searchParams.set("details", "max_speed");
  url.searchParams.set("locale", "fr");
  url.searchParams.set("key", process.env.GRAPHHOPPER_API_KEY!);

  console.log(url.toString());

  const res = await fetch(url.toString());
  const data: GraphHopperRouteResponse = await res.json();

  if (!res.ok) {
    return NextResponse.json({ error: data }, { status: res.status });
  }

  const path = data.paths[0];
  return NextResponse.json(path);
}
