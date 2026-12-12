export default function Loading() {
  return <section className="results" role="status">
    <p className="eyebrow">CHECKING THE RECEIPTS…</p>
    <div className="receipt-grid mt-8" aria-hidden>
      {[0, 1].map((id) => <div className="receipt-card min-h-64 animate-pulse" key={id} />)}
    </div>
  </section>;
}
