import "server-only";

export interface SocialVideoItem {
  id: string;
  platform: "tiktok" | "instagram" | "youtube";
  creatorHandle: string;
  creatorName?: string;
  views: number;
  publishedAt: string;
  url: string;
  thumbnailUrl?: string;
  captionOrTranscript?: string;
}

export interface OrianeRawVideoResult {
  id: string;
  platform: SocialVideoItem["platform"];
  platformId: string;
  profileHandle: string;
  profileDisplayName: string | null;
  format: "image" | "video" | "carousel" | null;
  platformType:
    | "image"
    | "carousel_album"
    | "reel"
    | "photo"
    | "video"
    | "short"
    | "live"
    | "post"
    | null;
  viewsCount: number | null;
  publishedAt: string;
  thumbnailMediaUrl: string | null;
  caption: string | null;
  title: string | null;
  mentions?: { profileHandle?: string }[];
  commentsCount?: number | null;
  commentsGlobalSentimentPolarity?: number | null;
  commentsGlobalSentimentPolarityConfidence?: number | null;
  media: {
    type: "image" | "video";
    transcript: string | null;
    transcriptChunks?: { text: string; startSeconds: number }[] | null;
  }[];
}

const searchEndpoint = "https://connect.oriane.xyz/rest/contents/search";

function nonBlank(value: unknown): string | undefined {
  return typeof value === "string" && value.trim() ? value : undefined;
}

function isPlatform(value: unknown): value is SocialVideoItem["platform"] {
  return value === "tiktok" || value === "instagram" || value === "youtube";
}

function videoUrl(
  platform: SocialVideoItem["platform"],
  platformId: string,
  handle: string,
  platformType?: OrianeRawVideoResult["platformType"],
): string | undefined {
  switch (platform) {
    case "instagram":
      if (/^[\w-]+$/.test(platformId)) {
        const path = platformType === "reel" ? "reel" : "p";
        return `https://www.instagram.com/${path}/${platformId}/`;
      }
      break;
    case "tiktok": {
      const username = handle.replace(/^@/, "");
      if (/^[\w.]+$/.test(username) && /^\d+$/.test(platformId)) {
        return `https://www.tiktok.com/@${username}/video/${platformId}`;
      }
      break;
    }
    case "youtube":
      if (/^[\w-]{11}$/.test(platformId)) {
        return platformType === "short"
          ? `https://www.youtube.com/shorts/${platformId}`
          : `https://www.youtube.com/watch?v=${platformId}`;
      }
      break;
  }
}

export function normalizeOrianeVideo(
  raw: Partial<OrianeRawVideoResult> | null | undefined,
): SocialVideoItem | undefined {
  if (!raw || raw.format !== "video") return;

  const { platform, viewsCount, media } = raw;
  const id = nonBlank(raw.id);
  const platformId = nonBlank(raw.platformId);
  const creatorHandle = nonBlank(raw.profileHandle);
  const publishedAt = nonBlank(raw.publishedAt);
  const views = viewsCount === null ? 0 : viewsCount;
  if (
    !id ||
    !platformId ||
    !creatorHandle ||
    !publishedAt ||
    !Number.isFinite(Date.parse(publishedAt)) ||
    !isPlatform(platform) ||
    typeof views !== "number" ||
    !Number.isFinite(views) ||
    views < 0
  ) {
    return;
  }

  const url = videoUrl(platform, platformId, creatorHandle, raw.platformType);
  if (!url) return;

  const transcript = Array.isArray(media)
    ? media
        .map((item) =>
          item?.type === "video" ? nonBlank(item.transcript) : undefined,
        )
        .find((text) => text !== undefined)
    : undefined;

  return {
    id,
    platform,
    creatorHandle,
    creatorName: nonBlank(raw.profileDisplayName),
    views,
    publishedAt,
    url,
    thumbnailUrl: nonBlank(raw.thumbnailMediaUrl),
    captionOrTranscript: nonBlank(raw.caption) ?? nonBlank(raw.title) ?? transcript,
  };
}

export async function searchSocialVideosWithRaw(
  query: string,
  options?: { limit: number },
): Promise<{ raw: unknown; items: SocialVideoItem[] }> {
  const text = query.trim();
  if (!text) throw new Error("Oriane search requires a non-empty query.");
  const textMatch = { includesFuzzy: { values: [text] } };
  const { raw, rows } = await searchOrianeContents({
    filters: { format: { includes: ["video"] } },
    queries: [
      { operator: "or", filters: { caption: textMatch, transcript: textMatch } },
    ],
  }, "default", options?.limit);
  return { raw, items: rows.map(normalizeOrianeVideo).filter((item) => item !== undefined) };
}

type Query = {
  operator?: "and" | "or";
  filters?: Record<string, unknown>;
  queries?: Query[];
};

export async function searchOrianeContents(
  query: Query,
  projection: "basic" | "default",
  limit?: number,
  sort?: "viewsCount:desc" | "publishedAt:desc",
) {
  const key = process.env.ORIANE_API_KEY?.trim();
  if (!key) {
    throw new Error(
      "Missing ORIANE_API_KEY. Set it in .env.local or your environment.",
    );
  }

  const url = new URL(searchEndpoint);
  url.searchParams.set("projection", projection);
  if (limit !== undefined) url.searchParams.set("limit", String(limit));
  if (sort) url.searchParams.set("sort", sort);

  const response = await fetch(url, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${key}`,
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    cache: "no-store",
    signal: AbortSignal.timeout(12_000),
    body: JSON.stringify({ operator: "and", ...query }),
  });

  if (!response.ok) {
    throw new Error(`Oriane content search failed (HTTP ${response.status}).`);
  }

  const raw: {
    data?: { results?: OrianeRawVideoResult[] };
    metadata?: { creditsConsumed?: number };
  } | null =
    await response.json();
  if (!Array.isArray(raw?.data?.results)) {
    throw new Error("Oriane content search response is missing data.results.");
  }

  return { raw, rows: raw.data.results, credits: raw.metadata?.creditsConsumed };
}

export async function searchSocialVideos(
  query: string,
): Promise<SocialVideoItem[]> {
  return (await searchSocialVideosWithRaw(query)).items;
}
