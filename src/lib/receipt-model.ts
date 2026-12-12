import approvedSpots from "../../data/spots.json";

export const categories = ["matcha", "burgers", "brunch"] as const;
export type Category = (typeof categories)[number];
export const isCategory = (value: string): value is Category =>
  categories.some((category) => category === value);

export interface Clip {
  id: string;
  creatorHandle: string;
  platform: "instagram" | "tiktok" | "youtube";
  views: number;
  postedAt: string;
  url: string;
  thumbnail: string | null;
}

export interface Venue {
  name: string;
  handle: string;
  category: Category;
  tag?: string;
  firstSwapIfNoisy?: boolean;
  matching: {
    terms: string[];
    city: string;
    cityTerms?: string[];
    localPopUp?: { starts: string; ends: string };
    cacheRevision?: string;
    excludeCreators: string[];
    creatorAliases: Record<string, string>;
    keepCrossPosts: boolean;
    requiredAny?: string[];
    exactNameWithCityOrMention?: boolean;
  };
}

export const venues = approvedSpots as Venue[];

export interface Receipt {
  name: string;
  handle?: string;
  tag?: string;
  hype: number;
  totalViews: number;
  creatorCount: number;
  latest: string | null;
  clips: Clip[];
}

export interface Snapshot {
  fetchedAt: number;
  receipts: Receipt[];
}

const normalize = (text: string) => text.toLowerCase().replaceAll("’", "'");
const escape = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

function phrase(text: string, term: string) {
  return new RegExp(`(?<![\\p{L}\\p{N}_])${escape(normalize(term))}(?![\\p{L}\\p{N}_])`, "u").test(text);
}

export function matchesVenue(
  venue: Venue,
  raw: { caption?: string | null; title?: string | null; mentions?: { profileHandle?: string }[] },
) {
  const { terms, city, requiredAny, exactNameWithCityOrMention } = venue.matching;
  const text = normalize(`${raw.caption ?? ""} ${raw.title ?? ""}`);
  const mention = raw.mentions?.some((entry) => normalize(entry.profileHandle ?? "").replace(/^@/, "") === venue.handle)
    || new RegExp(`(?<![\\w.])@${escape(venue.handle)}(?![\\w]|\\.[\\w]|-[\\w])`, "u").test(text);
  const hasName = terms.some((term) => phrase(text, term));
  if (requiredAny && !requiredAny.some((term) => phrase(text, term))) return false;
  if (exactNameWithCityOrMention) return Boolean(mention || (hasName && phrase(text, city)));
  return Boolean(mention || hasName);
}

export function summarize(clips: Clip[], now: number, venue?: Venue): Receipt {
  const distinct = [...new Map(clips.map((clip) => [clip.id, clip])).values()];
  const creators = new Set(distinct.map((clip) => {
    const handle = normalize(clip.creatorHandle).replace(/^@/, "");
    const aliases = venue?.matching.creatorAliases;
    return aliases && Object.hasOwn(aliases, handle) ? aliases[handle] : handle;
  }).filter((handle) => !venue?.matching.excludeCreators.includes(handle)));
  return {
    name: venue?.name ?? "",
    handle: venue?.handle,
    tag: venue?.tag,
    creatorCount: creators.size,
    totalViews: distinct.reduce((total, clip) => total + clip.views, 0),
    hype: distinct.reduce((total, clip) =>
      total + clip.views * 0.5 ** (Math.max(0, now - Date.parse(clip.postedAt)) / (30 * 86_400_000)), 0),
    latest: distinct.reduce<string | null>((latest, clip) =>
      !latest || Date.parse(clip.postedAt) > Date.parse(latest) ? clip.postedAt : latest, null),
    clips: distinct.sort((a, b) => b.views - a.views || Date.parse(b.postedAt) - Date.parse(a.postedAt)),
  };
}
