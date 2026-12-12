import approvedSpots from "../../data/spots.json";
import creatorAliases from "../../data/creator-aliases.json";
import type { ClipEvidence } from "./clip-evidence";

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
  evidence?: ClipEvidence;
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
    verifiedLocalHandle?: boolean;
    cacheRevision?: string;
    excludeCreators: string[];
    keepCrossPosts: boolean;
    requiredAny?: string[];
    rejectAny?: string[];
    exactNameWithCityOrMention?: boolean;
    localName?: { name: string; area: string };
    discoveryIds?: string[];
    focusedCoverage?: { roundupTerms: string[]; otherVenues: string[][] };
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

type PostText = { caption?: string | null; title?: string | null; mentions?: { profileHandle?: string }[]; media?: { transcript?: string | null }[] };
const postText = ({ caption, title }: PostText) => normalize(`${caption ?? ""} ${title ?? ""}`);

function mentionsHandle(raw: PostText, text: string, handle: string) {
  return Boolean(raw.mentions?.some((entry) => normalize(entry.profileHandle ?? "").replace(/^@/, "") === handle)
    || new RegExp(`(?<![\\w.])@${escape(handle)}(?![\\w]|\\.[\\w]|-[\\w])`, "u").test(text));
}

export function matchesVenue(venue: Venue, raw: PostText) {
  const { terms, city, requiredAny, rejectAny, exactNameWithCityOrMention, localName, focusedCoverage } = venue.matching;
  const text = focusedCoverage
    ? normalize([raw.caption, ...(raw.media ?? []).map(({ transcript }) => transcript)].join(" "))
    : postText(raw);
  if (rejectAny?.some((term) => phrase(text, term))) return false;
  const mention = mentionsHandle(focusedCoverage ? {} : raw, text, venue.handle);
  const hasName = terms.some((term) => phrase(text, term)) ||
    Boolean(localName && phrase(text, localName.name) && phrase(text, localName.area));
  if (focusedCoverage && (focusedCoverage.roundupTerms.some((term) => phrase(text, term)) ||
    focusedCoverage.otherVenues.filter((aliases) => aliases.some((term) =>
      term.startsWith("@") ? mentionsHandle({}, text, term.slice(1)) : phrase(text, term))).length >= 2)) return false;
  if (requiredAny && !requiredAny.some((term) => phrase(text, term))) return false;
  if (exactNameWithCityOrMention) return Boolean(mention || (hasName && phrase(text, city)));
  return Boolean(mention || hasName);
}

export function resolveVenue(query: string) {
  const input = normalize(query.trim()).replace(/^@/, "");
  const withoutCity = input.replace(/\s+dubai$/, "");
  return venues.find((venue) => venue.handle === withoutCity ||
    [venue.name, ...venue.matching.terms].some((term) => normalize(term) === input || normalize(term) === withoutCity));
}

export const cleanQuery = (value: string) => value.trim().replace(/\s+/g, " ").slice(0, 80);

export function classifyTypedQuery(query: string) {
  const category = query.toLowerCase();
  if (isCategory(category)) return { kind: "category", category } as const;
  const venue = resolveVenue(query);
  if (venue) return { kind: "venue", venue } as const;
  return { kind: "unsupported" } as const;
}

export function mergePosts<T extends { platform: string; platformId: string }>(first: T[], second: T[]) {
  const seen = new Set<string>();
  return [...first, ...second].filter(({ platform, platformId }) => {
    const key = `${platform}:${platformId}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

export function summarize(clips: Clip[], now: number, venue?: Venue): Receipt {
  const distinct = [...new Map(clips.map((clip) => [clip.id, clip])).values()];
  const creators = new Set(distinct.map((clip) => {
    const handle = normalize(clip.creatorHandle).replace(/^@/, "");
    const aliases: Record<string, string> = creatorAliases;
    return Object.hasOwn(aliases, handle) ? aliases[handle] : handle;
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
