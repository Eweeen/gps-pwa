"use client";

import { GraphHopperHit } from "@/lib/map/types";
import { getAllPoints, savePoint } from "@/lib/db/pointHistory";
import { RotateCcwClock } from "lucide-react";
import { JSX, useEffect, useState } from "react";

interface SearchProps {
  query?: string;
  onSelect?: (result: GraphHopperHit) => void;
}

export default function Search({ query, onSelect }: SearchProps): JSX.Element {
  const [results, setResults] = useState<GraphHopperHit[]>([]);
  const [recents, setRecents] = useState<GraphHopperHit[]>([]);

  useEffect(() => {
    // Fetch recent points when the component mounts
    const fetchRecents = async () => {
      const recentPoints = await getAllPoints();
      setRecents(recentPoints);
    };
    fetchRecents();
  }, []);

  const fetchSearchResults = async (searchQuery?: string) => {
    try {
      if (!searchQuery || searchQuery.trim() === "") {
        setResults([]);
        return;
      }

      const res = await fetch(
        `/api/geocode?q=${encodeURIComponent(searchQuery)}`,
      );
      const data: { results: GraphHopperHit[] } = await res.json();
      setResults(data.results ?? []);
    } catch (error) {
      console.error("Error fetching search results:", error);
    }
  };

  const dataLabel = (data: GraphHopperHit, all: boolean = false): string => {
    const parts = [];
    if (data.housenumber) {
      parts.push(`${data.housenumber} ` + data.street);
    } else if (data.street) {
      parts.push(data.street);
    }
    if (data.city) parts.push(data.city);
    if (data.state) parts.push(data.state);
    if (data.country && all) parts.push(data.country);

    return parts.join(", ");
  };

  const handleSelect = async (result: GraphHopperHit) => {
    await savePoint(result);
    onSelect?.(result);
  };

  // debounce the search query to avoid excessive API calls
  useEffect(() => {
    const handler = setTimeout(() => {
      fetchSearchResults(query);
    }, 1000);

    return () => {
      clearTimeout(handler);
    };
  }, [query]);

  return (
    <div>
      {results.length > 0 ? (
        <div className="flex flex-col gap-3 divide-y divide-foreground/30">
          {results.map((result, index) => (
            <button
              key={index}
              className="flex flex-col pb-3 text-start"
              onClick={() => handleSelect(result)}
            >
              <span className="font-semibold">{result.name}</span>
              <span className="text-sm text-foreground/70">
                {dataLabel(result)}
              </span>
            </button>
          ))}
        </div>
      ) : (
        <>
          {recents.length > 0 && (
            <h3 className="font-bold text-sm text-foreground/60 mb-2">
              Récemment
            </h3>
          )}

          <div className="flex flex-col gap-3 divide-y divide-foreground/30">
            {recents.map((result, index) => (
              <button
                key={index}
                className="flex gap-2 pb-3 text-start"
                onClick={() => handleSelect(result)}
              >
                <RotateCcwClock size={18} className="mt-1 text-foreground" />
                <div className="flex flex-col">
                  <span className="font-semibold">{result.name}</span>
                  <span className="text-sm text-foreground/70">
                    {dataLabel(result)}
                  </span>
                </div>
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
