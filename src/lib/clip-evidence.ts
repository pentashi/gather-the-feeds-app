export type Excerpt = { text: string; source: "Transcript" | "Caption"; truncated: boolean; seconds?: number };
export type ClipEvidence = { quote?: Excerpt; caption?: Excerpt; comments?: number; commentPolarity?: number };

type Source = {
  caption?: string | null;
  commentsCount?: number | null;
  commentsGlobalSentimentPolarity?: number | null;
  commentsGlobalSentimentPolarityConfidence?: number | null;
  media?: {
    transcript?: string | null;
    transcriptChunks?: { text: string; startSeconds: number }[] | null;
  }[] | null;
};

const sentences = new Intl.Segmenter(undefined, { granularity: "sentence" });
const privateContact = /[\w.+-]+@[\w.-]+\.[a-z]{2,}|(?:\+?\d[ .()-]*){8,}/iu;

export function extractExcerpt(raw: string | undefined | null, source: Excerpt["source"], seconds?: number): Excerpt | undefined {
  if (typeof raw !== "string") return;
  const input = raw.trim();
  for (const { segment, index } of sentences.segment(input)) {
    for (const line of segment.split(/\r?\n/)) {
      const text = line.trim();
      const words = text.replace(/(?:^|\s)[@#][\p{L}\p{M}\p{N}_.]+/gu, "").match(/\p{L}[\p{L}\p{M}]*/gu) ?? [];
      if (text.length > 180 || words.length < 3 || privateContact.test(text) || /https?:\/\//i.test(text)) continue;
      return {
        text, source, truncated: Boolean(input.slice(index + segment.indexOf(text) + text.length).trim()),
        ...(seconds !== undefined && Number.isFinite(seconds) && seconds >= 0 ? { seconds } : {}),
      };
    }
  }
}

export function clipEvidence(raw: Source): ClipEvidence | undefined {
  const caption = extractExcerpt(raw.caption, "Caption");
  const transcript = (raw.media ?? []).flatMap((media) => [
    ...(media.transcriptChunks ?? []).map((chunk) => extractExcerpt(chunk.text, "Transcript", chunk.startSeconds)),
    extractExcerpt(media.transcript, "Transcript"),
  ]).find(Boolean);
  const quote = transcript ?? caption;
  const comments = raw.commentsCount;
  const polarity = raw.commentsGlobalSentimentPolarity;
  const confidence = raw.commentsGlobalSentimentPolarityConfidence;
  const evidence: ClipEvidence = {
    ...(quote ? { quote } : {}),
    ...(caption && transcript ? { caption } : {}),
    ...(typeof comments === "number" && Number.isSafeInteger(comments) && comments >= 0 ? { comments } : {}),
    ...(typeof polarity === "number" && Math.abs(polarity) <= 1 && typeof confidence === "number" && confidence > 0
      ? { commentPolarity: polarity } : {}),
  };
  return Object.keys(evidence).length ? evidence : undefined;
}

export function commentSummary(clips: { evidence?: ClipEvidence }[]) {
  const values = clips.flatMap(({ evidence }) => evidence?.comments === undefined ? [] : [evidence.comments]);
  const scores = clips.flatMap(({ evidence }) => evidence?.commentPolarity === undefined ? [] : [evidence.commentPolarity]);
  return {
    comments: values.length ? { total: values.reduce((a, b) => a + b, 0), counted: values.length } : undefined,
    mood: scores.length ? { percent: Math.round(100 * scores.filter(score => score > 0).length / scores.length), scored: scores.length } : undefined,
  };
}

export function excerptLink(url: string, clipPlatform: string, excerpt: Excerpt) {
  if (clipPlatform !== "youtube" || !excerpt.seconds) return url;
  const target = new URL(url);
  if (target.pathname.startsWith("/shorts/")) {
    target.searchParams.set("v", target.pathname.split("/")[2]);
    target.pathname = "/watch";
  }
  target.searchParams.set("t", String(Math.floor(excerpt.seconds)));
  return target.href;
}
