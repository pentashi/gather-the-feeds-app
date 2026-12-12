import { ArrowDownRight, MapPin, ReceiptText } from "lucide-react";
import { CategoryLinks } from "@/components/category-links";
import { ReceiptSearch } from "@/components/receipt-search";

export default function Home() {
  return <>
    <section className="home-grid">
      <div className="home-main">
        <div className="eyebrow"><MapPin size={14} aria-hidden /> DUBAI, UAE <span /> LOCAL FOOD INDEX</div>
        <h1>Dubai,<br />with <em>proof.</em></h1>
        <p>Find your next food spot in Dubai. See what creators actually posted before you decide where to go.</p>
        <ReceiptSearch />
        <p className="search-example">Try “House of Bun” or “matcha”.</p>
        <div className="home-categories"><p className="micro">OR BROWSE BY CRAVING <ArrowDownRight size={13} aria-hidden /></p><CategoryLinks /></div>
      </div>
      <aside className="index-slip" aria-label="How Receipts works">
        <div className="slip-top"><ReceiptText size={29} aria-hidden /><span>RECEIPTS<br />DUBAI FOOD INDEX</span></div>
        <h2>What counts<br />as proof?</h2>
        <dl>
          <div><dt>01</dt><dd><strong>Real posts</strong><span>Instagram, TikTok and YouTube</span></dd></div>
          <div><dt>02</dt><dd><strong>More than one voice</strong><span>At least two creators per ranked spot</span></dd></div>
          <div><dt>03</dt><dd><strong>Recent views count more</strong><span>A fresh clip carries more weight</span></dd></div>
        </dl>
        <div className="slip-bottom"><span>SOCIAL DATA BY ORIANE</span><i aria-hidden /></div>
      </aside>
    </section>
    <footer className="receipt-footer"><span>RECEIPTS / DUBAI</span><span>GATHER THE FEEDS</span></footer>
  </>;
}
