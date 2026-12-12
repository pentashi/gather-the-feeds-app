"use client";

import Link from "next/link";
import { ArrowRight, Check, Columns2, X } from "lucide-react";
import { compareLimit, toggleCompared } from "@/lib/venue-board";
import { parseList, readList, useVenueList, writeList } from "./venue-storage";

const key = "receipts:compare";
const toggle = (handle: string) => writeList(key, toggleCompared(parseList<string>(readList(key)), handle));

export function CompareButton({ handle }: { handle: string }) {
  const selected = useVenueList<string>(key);
  const active = selected.includes(handle);
  return <button type="button" className="board-button" aria-pressed={active}
    disabled={!active && selected.length >= compareLimit} onClick={() => toggle(handle)}>
    {active ? <Check size={15} /> : <Columns2 size={15} />} Compare
  </button>;
}

export function CompareTray() {
  const selected = useVenueList<string>(key);
  if (!selected.length) return null;
  return <aside className="compare-tray" aria-label="Compare selection">
    <Columns2 size={19} aria-hidden />
    <div aria-live="polite"><strong>{selected.length} of {compareLimit} selected</strong>
      <small>{selected.length < 2 ? "Pick one more spot" : "Ready to compare"}</small>
    </div>
    <button className="board-button" type="button" aria-label="Clear comparison" onClick={() => writeList(key, [])}><X size={17} /></button>
    {selected.length >= 2 && <Link className="receipt-submit" href={"/compare?" + new URLSearchParams(selected.map((handle) => ["venue", handle]))}>Compare <ArrowRight size={15} /></Link>}
  </aside>;
}
