import { GraphHopperHit } from "@/lib/map/types";
import { NextRequest, NextResponse } from "next/server";

export async function GET(req: NextRequest) {
  const q = req.nextUrl.searchParams.get("q");
  if (!q) {
    return NextResponse.json({ error: "Missing query" }, { status: 400 });
  }

  const url = new URL("https://graphhopper.com/api/1/geocode");
  url.searchParams.set("q", q);
  url.searchParams.set("limit", "5");
  url.searchParams.set("locale", "fr");
  url.searchParams.set("key", process.env.GRAPHHOPPER_API_KEY!);

  const res = await fetch(url.toString());
  const data = await res.json();

  if (!res.ok) {
    return NextResponse.json({ error: data }, { status: res.status });
  }

  const results: GraphHopperHit[] = data.hits;
  return NextResponse.json({ results });
}
