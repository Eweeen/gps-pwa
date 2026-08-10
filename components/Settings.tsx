"use client";

import { JSX } from "react";
import ImportData from "./ImportData";
import TripList from "./trip/TripList";

export default function Settings(): JSX.Element {
  return (
    <div className="flex flex-col gap-8">
      <TripList />

      <hr />

      <ImportData />
    </div>
  );
}
