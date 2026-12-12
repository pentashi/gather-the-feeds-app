import "server-only";

import { createHash, randomUUID } from "node:crypto";
import { mkdir, readFile, rename, rmdir, writeFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import { setTimeout as delay } from "node:timers/promises";
import deploymentSnapshot from "../../data/receipts-snapshot.json";
import { clipEvidence } from "./clip-evidence";
import { normalizeOrianeVideo, searchOrianeContents, type OrianeRawVideoResult } from "./oriane";
import { matchesVenue, mergePosts, summarize, venues, type Category, type Clip, type Receipt, type Snapshot, type Venue } from "./receipt-model";
import { venueSummary } from "./venue-board";

const ttl = 6 * 60 * 60 * 1000;
export const creditCap = 6060;
const sessionCap = 5;
const directory = resolve(/* turbopackIgnore: true */ process.env.RECEIPTS_CACHE_DIR ?? ".receipts-cache");
const lockPath = join(directory, "write.lock");
const isCode = (error: unknown, code: string) => (error as NodeJS.ErrnoException)?.code === code;
const fresh = (entry: { fetchedAt: number } | null) => entry && Date.now() - entry.fetchedAt < ttl;
const hash = (value: string) => createHash("sha256").update(value).digest("hex");

export class DemoLimit extends Error {}

async function read<T>(key: string): Promise<T | null> {
  try {
    return JSON.parse(await readFile(join(directory, key + ".json"), "utf8")) as T;
  } catch (error) {
    if (isCode(error, "ENOENT")) return null;
    throw error;
  }
}

async function save<T>(key: string, value: T) {
  const file = join(directory, key + ".json");
  const temporary = file + "." + randomUUID();
  await writeFile(temporary, JSON.stringify(value), { mode: 0o600, flush: true });
  await rename(temporary, file);
}

async function locked<T>(work: () => Promise<T>): Promise<T> {
  await mkdir(directory, { recursive: true, mode: 0o700 });
  for (let attempt = 0; ; attempt++) {
    try {
      await mkdir(lockPath);
      break;
    } catch (error) {
      if (!isCode(error, "EEXIST") || attempt >= 300) throw error;
      await delay(100);
    }
  }
  try {
    return await work();
  } finally {
    await rmdir(lockPath);
  }
}

interface Ledger {
  spent: number;
  requests: number;
}

export async function readLedger(): Promise<Ledger> {
  return (await read<Ledger>("ledger")) ?? { spent: 0, requests: 0 };
}

function checkBudget(spent: number, reserved: number) {
  if (spent + reserved > creditCap) throw new DemoLimit("Credit cap reached.");
}

export function resetSessionCounter(digest: string) {
  if (!/^[a-f0-9]{64}$/.test(digest)) throw new Error("Expected the session cache filename’s 64-character hash.");
  return locked(async () => {
    const key = "session-" + digest;
    const previous = await read<number>(key);
    if (previous === null) throw new Error("Session counter not found.");
    await save(key, 0);
    return previous;
  });
}

async function billed(query: Parameters<typeof searchOrianeContents>[0], projection: "basic" | "default", limit: number, sort?: Parameters<typeof searchOrianeContents>[3]) {
  if (!process.env.ORIANE_API_KEY?.trim()) throw new Error("Oriane key unavailable.");
  const ledger = await readLedger();
  const reserved = limit * (projection === "basic" ? 2 : 24);
  checkBudget(ledger.spent, reserved);
  await save("ledger", { spent: ledger.spent + reserved, requests: ledger.requests + 1 });
  const { rows, credits } = await searchOrianeContents(query, projection, limit, sort);
  if (typeof credits === "number" && Number.isSafeInteger(credits) && credits >= 0) {
    await save("ledger", { spent: ledger.spent + credits, requests: ledger.requests + 1 });
  }
  return rows;
}

function terms(values: string[]) {
  const match = { includesExactly: { values } };
  return { operator: "or" as const, filters: { caption: match, transcript: match } };
}

function venueQuery(venue: Venue) {
  const { terms: names, city, cityTerms = [], requiredAny, localName, localPopUp, verifiedLocalHandle } = venue.matching;
  const name = terms([...new Set([...names, venue.handle, ...(localName ? [localName.name] : [])])]);
  const mentionHandles = { exactMatch: { values: [venue.handle] } };
  return {
    filters: {
      format: { includes: ["video"] },
      profileHandle: { excludesExactly: { values: venue.matching.excludeCreators } },
      ...(localPopUp ? { publishedAt: { after: localPopUp.starts, before: localPopUp.ends } } : {}),
    },
    queries: [
      { ...name, filters: { ...name.filters, mentionHandles } },
      { operator: "or" as const, filters: {
        ...terms([city, ...cityTerms, ...(verifiedLocalHandle ? [`@${venue.handle}`] : [])]).filters,
        locationCity: { exactMatch: { values: [city] } },
        ...(localPopUp || verifiedLocalHandle ? { mentionHandles } : {}),
      } },
      ...(requiredAny ? [terms(requiredAny)] : []),
    ],
  };
}

function toClip(raw: OrianeRawVideoResult): Clip | undefined {
  if (raw.viewsCount == null) return;
  const item = normalizeOrianeVideo(raw);
  if (!item) return;
  return {
    id: item.id, creatorHandle: item.creatorHandle, platform: item.platform,
    views: item.views, postedAt: item.publishedAt, url: item.url, thumbnail: null, evidence: clipEvidence(raw),
  };
}

function thumbnail(raw: OrianeRawVideoResult) {
  try {
    const url = new URL(raw.thumbnailMediaUrl ?? "");
    if (url.protocol === "https:" && url.hostname === "social-catalog-static.oriane.xyz") return url.href;
  } catch {}
  return null;
}

const venueSearchLimit = 20;

async function collect(venue: Venue) {
  const query = venueQuery(venue);
  const viral = await billed(query, "basic", venueSearchLimit, "viewsCount:desc");
  const recent = await billed(query, "basic", venueSearchLimit, "publishedAt:desc");
  const qualifies = (row: OrianeRawVideoResult) => Boolean(row.platformId) && matchesVenue(venue, row);
  const matched = mergePosts(viral.filter(qualifies), recent.filter(qualifies));
  const found = new Set(matched.map(({ id }) => id));
  const missing = venue.matching.discoveryIds?.filter((id) => !found.has(id)) ?? [];
  const supplemental = missing.length
    ? await billed({ filters: { id: { includes: missing } } }, "basic", missing.length)
    : [];
  const clips = mergePosts(matched, supplemental.filter(qualifies)).map(toClip).filter((clip) => clip !== undefined);
  const receipt = summarize(clips, Date.now(), venue);
  if (receipt.creatorCount < 2 || receipt.clips.length < 2) return receipt;
  const ids = receipt.clips.slice(0, 3).map((clip) => clip.id);
  if (ids.length) {
    const details = await billed({ filters: { id: { includes: ids } } }, "default", ids.length);
    const byId = new Map(details.map((row) => [row.id, row]));
    for (const clip of receipt.clips) {
      const detail = byId.get(clip.id);
      if (!detail) continue;
      clip.thumbnail = thumbnail(detail);
      clip.evidence = { ...clip.evidence, ...clipEvidence(detail) };
    }
  }
  return receipt;
}

type Entry = { fetchedAt: number; receipt: Receipt };
const bundledVenues = deploymentSnapshot as Record<string, { fetchedAt: number; clips: Clip[] } | undefined>;
const readOnlyDeployment = process.env.VERCEL === "1";

function venueKey(venue: Venue) {
  return "venue-v3-" + hash(venue.handle) +
    (venue.matching.cacheRevision ? "-" + venue.matching.cacheRevision : "");
}

async function readVenue(venue: Venue): Promise<Entry | null> {
  if (!readOnlyDeployment) return read<Entry>(venueKey(venue));
  const entry = bundledVenues[venue.handle];
  return entry ? { fetchedAt: entry.fetchedAt, receipt: summarize(entry.clips, Date.now(), venue) } : null;
}

export async function cachedVenueSummaries(handles: string[]) {
  const now = Date.now();
  const summaries = await Promise.all(handles.map(async (handle) => {
    const venue = venues.find((spot) => spot.handle === handle);
    if (!venue) return null;
    const entry = await readVenue(venue);
    return entry?.receipt.clips.length ? venueSummary(summarize(entry.receipt.clips, now, venue), handle) : null;
  }));
  return summaries.filter((entry) => entry !== null);
}

async function refreshVenue(venue: Venue, session?: string) {
  const key = venueKey(venue);
  const cached = await readVenue(venue);
  if (readOnlyDeployment) {
    if (cached) return cached;
    throw new Error("Venue missing from deployed snapshot.");
  }
  if (cached && (session || fresh(cached))) return cached;
  try {
    return await locked(async () => {
      const latest = await read<Entry>(key);
      if (latest && (session || fresh(latest))) return latest;
      if (session) {
        const sessionKey = "session-" + hash(session);
        const count = (await read<number>(sessionKey)) ?? 0;
        if (count >= sessionCap) throw new DemoLimit("Session cap reached.");
        checkBudget((await readLedger()).spent, venueSearchLimit * 2);
        await save(sessionKey, count + 1);
      }
      const receipt = await collect(venue);
      const entry = { fetchedAt: Date.now(), receipt };
      await save(key, entry);
      return entry;
    });
  } catch (error) {
    if (cached) return cached;
    throw error;
  }
}

export async function categorySnapshot(category: Category): Promise<Snapshot> {
  const entries = [];
  for (const venue of venues.filter((venue) => venue.category === category)) {
    entries.push(await refreshVenue(venue));
  }
  const receipts = entries.map(({ receipt }) => summarize(receipt.clips, Date.now(), venues.find((venue) => venue.handle === receipt.handle)))
    .filter((receipt) => receipt.clips.length >= 2 && receipt.creatorCount >= 2)
    .sort((a, b) => b.hype - a.hype);
  return { fetchedAt: Math.min(...entries.map((entry) => entry.fetchedAt)), receipts };
}

export async function searchSnapshot(venue: Venue): Promise<Snapshot | null> {
  const cached = await readVenue(venue);
  return cached && {
    fetchedAt: cached.fetchedAt,
    receipts: cached.receipt.clips.length ? [summarize(cached.receipt.clips, Date.now(), venue)] : [],
  };
}

export async function searchWithSession(venue: Venue, session: string) {
  await refreshVenue(venue, session);
}
