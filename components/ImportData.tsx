"use client";

import { importTrips } from "@/lib/db/tripHistory";
import { FileText, X } from "lucide-react";
import { JSX, useState } from "react";

export default function ImportData(): JSX.Element {
  const [file, setFile] = useState<File | null>(null);

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setFile(file);
  };

  const handleImport = async () => {
    if (!file) return;

    try {
      const data = JSON.parse(await file.text());
      console.log("before");
      await importTrips(data);
      console.log("after");
      alert("Importation réussie !");
    } catch (error) {
      console.error("Error parsing JSON:", error);
      alert("Erreur lors de l'importation.");
    }

    setFile(null); // Reset the file input after import
  };

  return (
    <div className="flex flex-col gap-3 items-end">
      <label className="relative w-full flex flex-col items-center gap-4 border rounded-lg p-6 cursor-pointer hover:bg-foreground/5">
        {file && (
          <button
            type="button"
            className="absolute top-2 right-2"
            onClick={() => setFile(null)}
          >
            <X width={24} height={24} className="text-foreground" />
          </button>
        )}

        <FileText width={40} height={40} className="text-foreground" />

        {file ? (
          <span>{file.name}</span>
        ) : (
          <span>Importer des données (.json)</span>
        )}

        <input
          type="file"
          name="file"
          id="file"
          className="hidden"
          accept=".json"
          onChange={handleFileChange}
        />
      </label>

      <button
        type="button"
        className="bg-blue-500 py-2 px-4 rounded-md text-white disabled:bg-blue-500/50 disabled:cursor-not-allowed"
        onClick={handleImport}
        disabled={!file}
      >
        Importer
      </button>
    </div>
  );
}
