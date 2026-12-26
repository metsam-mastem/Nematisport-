"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { getDocumentLocale } from "@/lib/route-surfaces.mjs";

/**
 * Synchronize document language/direction with the active App Router locale.
 * The root layout provides Persian defaults for the initial server response.
 */
export default function DocumentLocale() {
  const pathname = usePathname() ?? "/";
  useEffect(() => {
    const { lang, dir } = getDocumentLocale(pathname);
    document.documentElement.lang = lang;
    document.documentElement.dir = dir;
  }, [pathname]);
  return null;
}
