"use client";

import { useSyncExternalStore } from "react";

const changed = "receipts-venue-storage";

function subscribe(notify: () => void) {
  window.addEventListener("storage", notify);
  window.addEventListener(changed, notify);
  return () => {
    window.removeEventListener("storage", notify);
    window.removeEventListener(changed, notify);
  };
}

export function readList(key: string) {
  try { return localStorage.getItem(key) ?? "[]"; }
  catch { return "[]"; }
}

export function parseList<T>(raw: string): T[] {
  try {
    const items = JSON.parse(raw);
    return Array.isArray(items) ? items : [];
  } catch { return []; }
}

export function useVenueList<T>(key: string) {
  return parseList<T>(useSyncExternalStore(subscribe, () => readList(key), () => "[]"));
}

export function writeList<T>(key: string, items: T[]) {
  localStorage.setItem(key, JSON.stringify(items));
  window.dispatchEvent(new Event(changed));
}
