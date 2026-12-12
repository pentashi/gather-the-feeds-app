import { Clock3, MapPin, ReceiptText } from "lucide-react";
import { CategoryLinks } from "@/components/category-links";
import { ReceiptCard } from "@/components/receipt-card";
import { ReceiptSearch } from "@/components/receipt-search";
import { CompareTray } from "@/components/compare-selection";
import { DesignFooter } from "@/components/design-footer";
import { classifyTypedQuery, cleanQuery, isCategory, type Snapshot } from "@/lib/receipt-model";
import { categorySnapshot, DemoLimit, searchSnapshot } from "@/lib/receipts";

function cacheAge(timestamp: number) {
  const minutes = Math.max(0, Math.floor((Date.now() - timestamp) / 60_000));
  if (minutes < 1) return "just now";
  return minutes < 60 ? `${minutes}m ago` : `${Math.floor(minutes / 60)}h ${minutes % 60}m ago`;
}

export default async function Results({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const params = await searchParams;
  const query = typeof params.q === "string" ? cleanQuery(params.q) : "";
  const target = classifyTypedQuery(query);
  const category = typeof params.category === "string" && isCategory(params.category) ? params.category
    : target.kind === "category" ? target.category : undefined;
  const unsupported = Boolean(!category && query && target.kind === "unsupported");
  const title = category ? category[0].toUpperCase() + category.slice(1) : query || "Explore";
  let status = params.status;
  let snapshot: Snapshot | null = null;
  try {
    snapshot = category ? await categorySnapshot(category) : target.kind === "venue" ? await searchSnapshot(target.venue) : null;
  } catch (error) {
    status = error instanceof DemoLimit ? "limit" : "unavailable";
  }
  const message = unsupported ? "Receipts covers matcha, burgers and brunch in Dubai"
    : status === "limit"
    ? "Demo limit reached. Try matcha, burgers, or brunch."
    : status === "unavailable"
      ? "Couldn’t refresh clips right now. Try again or browse a category."
      : snapshot ? "No matching receipts yet. Try a different Dubai spot." : "Browse a category or submit a Dubai venue to see its receipts.";

  return <section className="results">
    <div className="results-controls"><ReceiptSearch key={query} query={query} /><CategoryLinks compact selected={category} /></div>
    <div className="results-heading">
      <div><div className="eyebrow"><MapPin size={14} aria-hidden /> DUBAI, UAE <span /> {category ? "RANKED BY HYPE" : "VENUE SEARCH"}</div>
        <h1 className={query && !category ? "typed-heading" : undefined}>{title}</h1>
        {!unsupported && <p>{category ? "Recent views count more. Open a receipt to see the original posts." : "Original posts and creator data from Oriane."}</p>}</div>
      {snapshot && <span className="age-badge"><Clock3 size={14} aria-hidden /> Cached {cacheAge(snapshot.fetchedAt)}</span>}
    </div>
    {(snapshot?.receipts.length ?? 0) > 0 ? <>
      {status && <p className="results-notice" role="status">{message}</p>}
      <div className="results-count">{snapshot!.receipts.length} {category ? (snapshot!.receipts.length === 1 ? "SPOT" : "SPOTS") : "RECEIPT"}</div>
      <div className="receipt-grid">{snapshot!.receipts.map((receipt, index) => <ReceiptCard key={receipt.handle ?? receipt.name} receipt={receipt} rank={category ? index + 1 : undefined} />)}</div>
    </> : <div className="results-empty" role="status"><ReceiptText aria-hidden /><p>{message}</p></div>}
    <DesignFooter />
    <CompareTray />
  </section>;
}
