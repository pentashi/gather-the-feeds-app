import { ArrowUpRight, Flame } from "lucide-react";
import { ClipThumbnail } from "./clip-thumbnail";
import { CompareButton } from "./compare-selection";
import { SaveButton } from "./shortlist";
import type { Clip, Receipt } from "@/lib/receipt-model";

const number = new Intl.NumberFormat("en");
const shortDate = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", timeZone: "Asia/Dubai" });
const fullDate = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Dubai" });
const platforms = { instagram: "Instagram", tiktok: "TikTok", youtube: "YouTube" };

export function ClipLine({ clip }: { clip: Clip }) {
  return <li><a className="clip-row" href={clip.url} target="_blank" rel="noreferrer">
    <ClipThumbnail platform={clip.platform} thumbnail={clip.thumbnail} />
    <span className="clip-details"><strong>@{clip.creatorHandle.replace(/^@/, "")}</strong>
      <span>{platforms[clip.platform]} <b>·</b> {number.format(clip.views)} views <b>·</b> <time dateTime={clip.postedAt}>{fullDate.format(new Date(clip.postedAt))}</time></span>
    </span>
    <ArrowUpRight size={16} aria-label="Opens the original post" />
  </a></li>;
}

export function ReceiptCard({ receipt, rank }: { receipt: Receipt; rank?: number }) {
  return <article className="receipt-card">
    <div className="card-heading">
      <span className="rank-chip">{rank ? `#${String(rank).padStart(2, "0")}` : "SEARCH"}</span>
      <span className="hype-chip" title="Views weighted by age, with a 30-day half-life"><Flame size={14} aria-hidden /> {number.format(Math.round(receipt.hype))} HYPE</span>
    </div>
    <h2>{receipt.name}</h2>
    {(receipt.handle || receipt.tag) && <div className="card-subheading">{receipt.handle && <span>@{receipt.handle}</span>}{receipt.tag && <span className="popup-tag">{receipt.tag}</span>}</div>}
    <dl className="receipt-stats">
      <div><dt>TOTAL VIEWS</dt><dd>{number.format(receipt.totalViews)}</dd></div>
      <div><dt>CREATORS</dt><dd>{receipt.creatorCount}</dd></div>
      <div><dt>LAST POSTED</dt><dd>{receipt.latest ? <time dateTime={receipt.latest} title={fullDate.format(new Date(receipt.latest))}>{shortDate.format(new Date(receipt.latest))}</time> : "—"}</dd></div>
    </dl>
    <div className="evidence-heading"><span>ORIGINAL POSTS</span><span>{receipt.clips.length} {receipt.clips.length === 1 ? "CLIP" : "CLIPS"}</span></div>
    <ul>{receipt.clips.slice(0, 3).map((clip) => <ClipLine key={clip.id} clip={clip} />)}</ul>
    {receipt.clips.length > 3 && <details className="more-clips"><summary>Show {receipt.clips.length - 3} more clips</summary>
      <ul>{receipt.clips.slice(3).map((clip) => <ClipLine key={clip.id} clip={clip} />)}</ul>
    </details>}
    {receipt.handle && <div className="board-actions">
      <CompareButton handle={receipt.handle} />
      <SaveButton venue={{ handle: receipt.handle, name: receipt.name, totalViews: receipt.totalViews,
        clipCount: receipt.clips.length, latest: receipt.latest }} />
    </div>}
  </article>;
}
