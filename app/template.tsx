"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";

export default function Template({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isFirstMount = useRef(true);
  const [transitioning, setTransitioning] = useState(false);

  useEffect(() => {
    if (isFirstMount.current) {
      isFirstMount.current = false;
      return;
    }
    if (pathname?.startsWith("/admin")) return;
    if (
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches
    ) {
      return;
    }

    setTransitioning(true);
    const t = setTimeout(() => setTransitioning(false), 320);
    return () => clearTimeout(t);
  }, [pathname]);

  return (
    <>
      {transitioning && (
        <div
          aria-hidden="true"
          className="fixed top-0 left-0 right-0 h-1 z-[100] bg-gradient-to-r from-[#FF5A00] via-[#FFB400] to-[#FF5A00] animate-pulse pointer-events-none"
        />
      )}
      <div className={transitioning ? "opacity-90 transition-opacity duration-200" : "opacity-100 transition-opacity duration-200"}>
        {children}
      </div>
    </>
  );
}
