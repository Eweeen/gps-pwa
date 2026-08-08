"use client";

import { ChevronLeft, Menu } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { JSX, useState } from "react";
import Search from "./Search";
import { GraphHopperHit } from "@/lib/map/types";
import Settings from "./Settings";

interface NavbarProps {
  onSearchSelect: (result: GraphHopperHit) => void;
}

export default function Navbar({ onSearchSelect }: NavbarProps): JSX.Element {
  const [searchModalOpen, setSearchModalOpen] = useState(false);
  const [paramsModalOpen, setParamsModalOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

  const handleCloseSearchModal = () => {
    setSearchModalOpen(false);
    setSearchQuery("");
  };

  const handleSearchSelect = (result: GraphHopperHit) => {
    onSearchSelect(result);
    handleCloseSearchModal();
  };

  return (
    <>
      <div
        className={`absolute top-[calc(0.5rem+env(safe-area-inset-top))] right-[calc(0.5rem+env(safe-area-inset-right))] left-[calc(0.5rem+env(safe-area-inset-left))] z-30 flex h-12 items-center justify-center rounded-full ${searchModalOpen ? "bg-foreground/5" : "bg-background"}`}
      >
        {searchModalOpen && (
          <button
            className="h-full pl-2"
            aria-label="Menu"
            onClick={handleCloseSearchModal}
          >
            <ChevronLeft width={24} height={24} className="text-foreground" />
          </button>
        )}
        {paramsModalOpen ? (
          <h2 className="w-full text-2xl font-bold px-2">Paramètres</h2>
        ) : (
          <input
            type="text"
            placeholder="Rechercher..."
            className="w-full h-full px-4 bg-transparent text-foreground placeholder:text-foreground/50 focus:outline-none"
            onFocus={() => setSearchModalOpen(true)}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        )}
        {!searchModalOpen && (
          <button
            className="h-full px-4"
            aria-label="Menu"
            onClick={() => setParamsModalOpen(!paramsModalOpen)}
          >
            <Menu width={24} height={24} className="text-foreground" />
          </button>
        )}
      </div>

      <AnimatePresence>
        {(searchModalOpen || paramsModalOpen) && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3 }}
            className="fixed inset-0 z-20 bg-background pt-[calc(5rem+env(safe-area-inset-top))] px-4 pb-4"
          >
            {searchModalOpen && (
              <Search query={searchQuery} onSelect={handleSearchSelect} />
            )}
            {paramsModalOpen && <Settings />}
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
