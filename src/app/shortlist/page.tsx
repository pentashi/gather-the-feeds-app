import { Suspense } from "react";
import Link from "next/link";
import { connection } from "next/server";
import { ArrowLeft, Bookmark } from "lucide-react";
import { DesignFooter } from "@/components/design-footer";
import { ShortlistCards } from "@/components/shortlist";
import { venues } from "@/lib/receipt-model";
import { cachedVenueSummaries } from "@/lib/receipts";

async function CurrentShortlist() {
  await connection();
  return <ShortlistCards current={await cachedVenueSummaries(venues.map(({ handle }) => handle))} />;
}

export default function ShortlistPage() {
  return <section className="results board-page">
    <Link href="/results?category=burgers" className="board-back"><ArrowLeft size={16} /> Browse spots</Link>
    <div className="results-heading"><div><div className="eyebrow"><Bookmark size={15} /> SAVED ON THIS DEVICE</div>
      <h1>Shortlist.</h1><p>Keep the spots you want to try. See what’s changed in their cached receipts since you saved them.</p></div></div>
    <Suspense fallback={<div className="results-empty">Reading cached receipts…</div>}><CurrentShortlist /></Suspense>
    <DesignFooter />
  </section>;
}
