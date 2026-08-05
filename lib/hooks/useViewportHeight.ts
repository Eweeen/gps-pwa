"use client";

import { useEffect } from "react";
import { useIsStandalonePwa } from "@/lib/hooks/useIsStandalonePwa";
import { useIsMobile } from "@/lib/hooks/useIsMobile";

export function useViewportHeight() {
  const isStandalonePwa = useIsStandalonePwa();
  const isMobile = useIsMobile();
  const shouldApplyFix = isStandalonePwa && isMobile;

  useEffect(() => {
    if (!shouldApplyFix) return;

    function setVh() {
      const isPortrait = window.matchMedia("(orientation: portrait)").matches;
      const height = isPortrait
        ? Math.max(window.screen.height, window.screen.width)
        : Math.min(window.screen.height, window.screen.width);
      document.documentElement.style.setProperty("--app-height", `${height}px`);
    }

    setVh();
    window.addEventListener("resize", setVh);
    window.addEventListener("orientationchange", setVh);
    window.visualViewport?.addEventListener("resize", setVh);

    return () => {
      window.removeEventListener("resize", setVh);
      window.removeEventListener("orientationchange", setVh);
      window.visualViewport?.removeEventListener("resize", setVh);
    };
  }, [shouldApplyFix]);
}
