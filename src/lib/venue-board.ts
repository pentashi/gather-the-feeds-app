import type { Clip, Receipt } from "./receipt-model";
import { commentSummary } from "./clip-evidence";

export const compareLimit = 3;

export function toggleCompared(handles: string[], handle: string) {
  if (handles.includes(handle)) return handles.filter((item) => item !== handle);
  return handles.length < compareLimit ? [...handles, handle] : handles;
}

export interface VenueMetrics {
  totalViews: number;
  clipCount: number;
  latest: string | null;
}

export function sinceSaved(current: VenueMetrics, saved: VenueMetrics) {
  return {
    views: current.totalViews - saved.totalViews,
    clips: current.clipCount - saved.clipCount,
    newerPost: Boolean(current.latest && (!saved.latest || Date.parse(current.latest) > Date.parse(saved.latest))),
  };
}

export interface VenueSummary extends VenueMetrics {
  name: string;
  handle: string;
  tag?: string;
  hype: number;
  creatorCount: number;
  mix: Record<Clip["platform"], number>;
  topClip?: Clip;
  mood?: ReturnType<typeof commentSummary>["mood"];
}

export function venueSummary(receipt: Receipt, handle: string): VenueSummary {
  const { name, tag, hype, creatorCount, totalViews, latest, clips } = receipt;
  const mix = { instagram: 0, tiktok: 0, youtube: 0 };
  for (const clip of clips) mix[clip.platform]++;
  return { name, handle, tag, hype, creatorCount, totalViews, latest, clipCount: clips.length, mix, topClip: clips[0], mood: commentSummary(clips).mood };
}
