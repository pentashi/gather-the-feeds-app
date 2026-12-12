"use client";

import Link from "next/link";
import { Bookmark, BookmarkCheck, X } from "lucide-react";
import { sinceSaved, type VenueMetrics, type VenueSummary } from "@/lib/venue-board";
import { parseList, readList, useVenueList, writeList } from "./venue-storage";

type SavedVenue = VenueMetrics & { handle: string; name: string; savedAt: number };
const key = "receipts:shortlist";
const number = new Intl.NumberFormat("en");
const deltaNumber = new Intl.NumberFormat("en", { signDisplay: "exceptZero" });
const date = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Dubai" });

function savedVenues() {
  return parseList<SavedVenue>(readList(key));
}

function remove(handle: string) {
  writeList(key, savedVenues().filter((spot) => spot.handle !== handle));
}

export function SaveButton({ venue }: { venue: Omit<SavedVenue, "savedAt"> }) {
  const active = useVenueList<SavedVenue>(key).some((spot) => spot.handle === venue.handle);
  return <button type="button" className="board-button" aria-pressed={active} onClick={() => {
    if (active) remove(venue.handle);
    else writeList(key, [{ ...venue, savedAt: Date.now() }, ...savedVenues()]);
  }}>{active ? <BookmarkCheck size={15} /> : <Bookmark size={15} />}{active ? "Saved" : "Save"}</button>;
}

export function ShortlistLink() {
  const count = useVenueList<SavedVenue>(key).length;
  return <Link href="/shortlist" className="board-back"><Bookmark size={16} /><span className="shortlist-label">Shortlist</span>{count > 0 && <span className="rank-chip">{count}</span>}</Link>;
}

export function ShortlistCards({ current }: { current: VenueSummary[] }) {
  const saved = useVenueList<SavedVenue>(key);
  const latest = new Map(current.map((spot) => [spot.handle, spot]));
  if (!saved.length) return <div className="results-empty">
    <Bookmark size={23} aria-hidden />
    <p>No spots saved yet. Save a receipt to track what changes.</p>
    <Link href="/results?category=burgers" className="board-back">Browse spots</Link>
  </div>;
  return <div className="receipt-grid">
    {saved.map((baseline) => {
      const spot = latest.get(baseline.handle);
      const delta = spot && sinceSaved(spot, baseline);
      return <article className="receipt-card shortlist-card" key={baseline.handle}>
        <div className="card-heading"><span className="hype-chip"><BookmarkCheck size={14} /> Saved {date.format(baseline.savedAt)}</span>
          <button type="button" className="board-button" aria-label={"Remove " + baseline.name} onClick={() => remove(baseline.handle)}><X size={17} /></button></div>
        <h2><Link href={"/results?" + new URLSearchParams({ q: "@" + baseline.handle })}>{baseline.name}</Link></h2>
        <div className="card-subheading">@{baseline.handle}{spot?.tag && <span className="popup-tag">{spot.tag}</span>}</div>
        <dl className="receipt-stats shortlist-stats">
          <div><dt>VIEWS</dt><dd>{number.format((spot ?? baseline).totalViews)}</dd></div>
          <div><dt>CLIPS</dt><dd>{number.format((spot ?? baseline).clipCount)}</dd></div>
          <div><dt>LAST POSTED</dt><dd>{(spot ?? baseline).latest ? date.format(new Date((spot ?? baseline).latest!)) : "—"}</dd></div>
        </dl>
        <h3 className="eyebrow">Since you saved</h3>
        {delta ? <ul className="shortlist-deltas" aria-label="Changes since save">
          <li>{deltaNumber.format(delta.views)} views</li>
          <li>{deltaNumber.format(delta.clips)} clips</li>
          <li>{delta.newerPost ? "Newer post" : "No newer post"}</li>
        </ul> : <p className="card-subheading">Current cache unavailable. Showing the saved snapshot.</p>}
      </article>;
    })}
  </div>;
}
