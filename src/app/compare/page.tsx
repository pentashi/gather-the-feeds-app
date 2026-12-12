import { Suspense } from "react";
import Link from "next/link";
import { ArrowLeft, Columns2 } from "lucide-react";
import { DesignFooter } from "@/components/design-footer";
import { ClipLine } from "@/components/receipt-card";
import { cachedVenueSummaries } from "@/lib/receipts";
import { compareLimit } from "@/lib/venue-board";

const number = new Intl.NumberFormat("en");
const date = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Dubai" });

async function Comparison({ searchParams }: Pick<PageProps<"/compare">, "searchParams">) {
  const { venue } = await searchParams;
  const keys = [...new Set(typeof venue === "string" ? [venue] : venue ?? [])].slice(0, compareLimit);
  const spots = await cachedVenueSummaries(keys);
  if (spots.length < 2) return <div className="results-empty">Choose two or three spots with cached receipts to compare.</div>;
  const metrics = [
    { label: "Hype", values: spots.map((spot) => number.format(Math.round(spot.hype))) },
    { label: "Total views", values: spots.map((spot) => number.format(spot.totalViews)) },
    { label: "Creators", values: spots.map((spot) => number.format(spot.creatorCount)) },
    { label: "Last posted", values: spots.map((spot) => spot.latest ? date.format(new Date(spot.latest)) : "—") },
    { label: "Platform mix", values: spots.map(({ mix }) =>
      `${mix.instagram} IG · ${mix.tiktok} TikTok${mix.youtube > 0 ? ` · ${mix.youtube} YouTube` : ""}`) },
    ...(spots.some(({ mood }) => mood) ? [{
      label: "Crowd mood",
      values: spots.map(({ mood, clipCount }) => mood
        ? `${mood.percent}% positive clips · Oriane comment sentiment (${mood.scored}/${clipCount} scored)` : "—"),
    }] : []),
    { label: "Top clip", values: spots.map(({ topClip }) => topClip ? <ul key={topClip.id}><ClipLine clip={topClip} /></ul> : "No cached clips") },
  ];
  return <div className="comparison-scroll" tabIndex={0} aria-label="Venue comparison table">
    <table className="comparison-table">
      <caption className="sr-only">Cached venue metrics side by side</caption>
      <thead><tr><th scope="col">Metric</th>{spots.map((spot) => <th scope="col" key={spot.handle}>{spot.name}{spot.tag && <span className="popup-tag">{spot.tag}</span>}</th>)}</tr></thead>
      <tbody>{metrics.map(({ label, values }) => <tr key={label}><th scope="row">{label}</th>{values.map((value, i) => <td key={spots[i].handle}>{value}</td>)}</tr>)}</tbody>
    </table>
  </div>;
}

export default function ComparePage({ searchParams }: PageProps<"/compare">) {
  return <section className="results board-page">
    <Link href="/results?category=burgers" className="board-back"><ArrowLeft size={16} /> Browse spots</Link>
    <div className="results-heading"><div><div className="eyebrow"><Columns2 size={15} /> SIDE BY SIDE</div>
      <h1>Compare.</h1><p>See how your picks stack up, based on cached creator receipts.</p></div></div>
    <Suspense fallback={<div className="results-empty">Reading cached receipts…</div>}><Comparison searchParams={searchParams} /></Suspense>
    <DesignFooter />
  </section>;
}
