"use client";

import { useEffect } from "react";

/** Asks before unsaved changes are lost: when the tab is closed or reloaded, and when a link in the admin (the menu,
    "← All Pages" …) is clicked, because the browser doesn't ask by itself for those. */
export function useUnsaved(dirty: boolean) {
  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    const click = (e: MouseEvent) => {
      const a = (e.target as Element).closest<HTMLAnchorElement>("a[href]");
      if (!a || a.target === "_blank" || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      if (a.origin !== location.origin || a.pathname === location.pathname) return;
      if (confirm("You have changes that are not saved. Leave without saving them?")) window.removeEventListener("beforeunload", warn); // don't ask twice
      else {
        e.preventDefault();
        e.stopPropagation();
      }
    };
    window.addEventListener("beforeunload", warn);
    document.addEventListener("click", click, true);
    return () => {
      window.removeEventListener("beforeunload", warn);
      document.removeEventListener("click", click, true);
    };
  }, [dirty]);
}
