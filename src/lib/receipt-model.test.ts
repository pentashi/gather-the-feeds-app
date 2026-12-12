import assert from "node:assert/strict";
import test from "node:test";
import deploymentSnapshot from "../../data/receipts-snapshot.json";
import { clipEvidence, commentSummary, excerptLink, extractExcerpt } from "./clip-evidence";
import { classifyTypedQuery, cleanQuery, matchesVenue, mergePosts, resolveVenue, summarize, venues, type Clip } from "./receipt-model";
import { sinceSaved, toggleCompared, venueSummary } from "./venue-board";

test("bundles public clip metadata for every approved venue without ledger or session data", () => {
  const snapshots = deploymentSnapshot as Record<string, { fetchedAt: number; clips: Clip[] }>;
  assert.deepEqual(Object.keys(snapshots).sort(), venues.map(({ handle }) => handle).sort());
  for (const venue of venues) {
    const snapshot = snapshots[venue.handle];
    assert.deepEqual(Object.keys(snapshot).sort(), ["clips", "fetchedAt"]);
    const receipt = summarize(snapshot.clips, snapshot.fetchedAt, venue);
    assert(receipt.clips.length >= 2 && receipt.creatorCount >= 2, venue.name);
    for (const clip of snapshot.clips) {
      const { evidence, ...metadata } = clip;
      assert.deepEqual(Object.keys(metadata).sort(), ["creatorHandle", "id", "platform", "postedAt", "thumbnail", "url", "views"]);
      if (evidence) assert(Object.keys(evidence).every(key => ["quote", "caption", "comments", "commentPolarity"].includes(key)));
      assert.equal(new URL(clip.url).hostname, `www.${clip.platform}.com`);
      if (clip.thumbnail) assert.equal(new URL(clip.thumbnail).hostname, "social-catalog-static.oriane.xyz");
    }
  }
});

test("quotes are verbatim, prefer timestamped transcript, and skip tag-only and contact lines", () => {
  assert.equal(extractExcerpt("@example #Dubai 🍔", "Caption"), undefined);
  assert.equal(extractExcerpt("Email us at venue@example.com for reservations.", "Caption"), undefined);
  assert.equal(extractExcerpt("Call +971 50 123 4567 to book.", "Caption"), undefined);
  const evidence = clipEvidence({
    caption: "#Dubai 🍔\nThe burger was excellent. The line was long.",
    media: [{ transcript: "The line was long.", transcriptChunks: [{ text: "The burger was excellent. The line was long.", startSeconds: 13.6 }] }],
  });
  assert.deepEqual(evidence?.quote, { text: "The burger was excellent.", source: "Transcript", seconds: 13.6, truncated: true });
  assert.equal(evidence?.caption?.text, "The burger was excellent.");
  assert.equal(excerptLink("https://www.youtube.com/shorts/abcdefghijk", "youtube", evidence!.quote!), "https://www.youtube.com/watch?v=abcdefghijk&t=13");
  assert.deepEqual(clipEvidence({ caption: "The line was long." })?.quote, { text: "The line was long.", source: "Caption", truncated: false });
});

test("comment counts distinguish missing from zero and mood excludes unscored clips", () => {
  const clips = [
    clipEvidence({ commentsCount: 0, commentsGlobalSentimentPolarity: 0, commentsGlobalSentimentPolarityConfidence: 0 }),
    clipEvidence({ commentsCount: 12, commentsGlobalSentimentPolarity: .4, commentsGlobalSentimentPolarityConfidence: .9 }),
    clipEvidence({ commentsGlobalSentimentPolarity: -.3, commentsGlobalSentimentPolarityConfidence: .8 }),
    undefined,
  ].map(evidence => ({ evidence }));
  assert.deepEqual(commentSummary(clips), { comments: { total: 12, counted: 2 }, mood: { percent: 50, scored: 2 } });
  assert.deepEqual(commentSummary(clips.slice(0, 1)), { comments: { total: 0, counted: 1 }, mood: undefined });
});

test("uses the approved seed and its matching exceptions", () => {
  assert.equal(venues.length, 13);
  const cake = venues.find(({ handle }) => handle === "brunchandcake")!;
  assert.equal(matchesVenue(cake, { caption: "We had brunch and cake in Bahrain" }), false);
  assert.equal(matchesVenue(cake, { caption: "We tried Brunch & Cake in Dubai" }), true);
  assert.equal(matchesVenue(cake, { caption: "Thanks @brunchandcake." }), true);
  assert.equal(matchesVenue(cake, { caption: "Thanks @brunchandcake.esp" }), false);
  assert.equal(matchesVenue(cake, { caption: "brunchcake in Dubai", mentions: [{ profileHandle: "brunchandcake" }] }), true);
  const hotel = venues.find(({ handle }) => handle === "tajpalmdubai")!;
  assert.equal(matchesVenue(hotel, { caption: "Staycation @tajpalmdubai in Dubai" }), false);
  assert.equal(matchesVenue(hotel, { caption: "Brunch at @tajpalmdubai in Dubai" }), true);
  assert.equal(venues.find(({ handle }) => handle === "communitymatchacoffee")?.tag, "pop-up");
});

test("keeps cross-posts, dedupes identical posts and aliases, excludes organizers and weights by age", () => {
  const venue = venues.find(({ handle }) => handle === "agrabahbrunchdubai")!;
  const postedAt = "2026-11-12T00:00:00Z";
  const now = Date.parse(postedAt) + 30 * 86400000;
  const clip = (id: string, creatorHandle: string, platform: Clip["platform"] = "instagram"): Clip =>
    ({ id, creatorHandle, platform, postedAt, views: 10, url: "https://example.invalid", thumbnail: null });
  const original = clip("1", "poppyowen");
  const receipt = summarize([original, original, clip("2", "thepoppyowen", "tiktok"), clip("3", "familybrunchdubai"), clip("4", "another_creator")], now, venue);
  assert.equal(receipt.clips.length, 4);
  assert.equal(receipt.creatorCount, 2);
  assert.equal(receipt.totalViews, 40);
  assert.equal(receipt.hype, 20);
  assert.equal(receipt.latest, postedAt);
});

test("merges viral and recent batches by native post ID within platform", () => {
  const viral = { platform: "instagram", platformId: "post1", id: "viral-result", viewsCount: 1_477_300 };
  const duplicate = { ...viral, id: "recency-result" };
  const crossPost = { ...viral, platform: "tiktok", id: "cross-post" };
  const newPost = { ...viral, platformId: "post2", id: "recent", viewsCount: 500 };
  assert.deepEqual(mergePosts([viral], [duplicate, newPost, crossPost]), [viral, newPost, crossPost]);
});

test("resolves approved typed venues and rejects other venues and irrelevant events", () => {
  const house = resolveVenue("House of Bun Dubai")!;
  assert.equal(house.handle, "houseofbun.ae");
  assert.equal(resolveVenue("@houseofbun.ae"), house);
  assert.equal(resolveVenue("  @HOUSEOFBUN.AE  "), house);
  assert.equal(resolveVenue("Beach Bar & Grill (Agrabah Brunch)")?.handle, "agrabahbrunchdubai");
  assert.equal(matchesVenue(house, { caption: "Just a burger in Dubai" }), false);
  assert.equal(matchesVenue(house, { mentions: [{ profileHandle: house.handle }] }), true);
  const koncrete = resolveVenue("Koncrete")!;
  assert.equal(matchesVenue(koncrete, { caption: "NikeSKIMS pop-up at Koncrete Jumeirah" }), false);
  assert.equal(matchesVenue(koncrete, { caption: "Matcha at @koncretespace from Time Out Dubai" }), true);
});

test("dispatches only supported categories and curated venue searches", () => {
  assert.deepEqual(classifyTypedQuery(cleanQuery(" Outdoor  workout ")), { kind: "unsupported" });
  assert.deepEqual(classifyTypedQuery("best burgers in Dubai"), { kind: "unsupported" });
  assert.deepEqual(classifyTypedQuery("@unverified.cafe"), { kind: "unsupported" });
  assert.deepEqual(classifyTypedQuery(cleanQuery(" BURGERS ")), { kind: "category", category: "burgers" });
  assert.deepEqual(classifyTypedQuery("@HOUSEOFBUN.AE"), { kind: "venue", venue: resolveVenue("House of Bun") });
  assert.equal(cleanQuery("outdoor workout"), "outdoor workout");
});

test("matches the localized FLIP shorthand without accepting FLIP on its own", () => {
  const flip = resolveVenue("FLIP Smash Burgers")!;
  assert(matchesVenue(flip, { caption: "Must Try Wagyu Smash Burgers 📍Flip , Al Mizhar , Dubai" }));
  assert(!matchesVenue(flip, { caption: "Flip your burgers on the grill in Dubai" }));
});

test("requires focused caption or transcript evidence for Maxzi", () => {
  const maxzi = resolveVenue("Maxzi")!;
  assert(matchesVenue(maxzi, { caption: "Burgers and steaks at Maxzi, with 11 branches in the UAE" }));
  assert(matchesVenue(maxzi, { media: [{ transcript: "We tried the burger at @maxzithegoodfoodshop" }] }));
  assert(!matchesVenue(maxzi, { caption: "Burgers in Dubai", mentions: [{ profileHandle: maxzi.handle }] }));
  assert(!matchesVenue(maxzi, { caption: "Dubai Burger Championship: try a burger at Maxzi" }));
  assert(!matchesVenue(maxzi, { caption: "Best burgers: One Life, Eleven Green and Maxzi" }));
});

test("applies creator aliases even outside the venue where they were discovered", () => {
  const venue = resolveVenue("FLIP Smash Burgers")!;
  const handles = ["twins.dubai", "TWINS.DUBAI.TIKTOK", "biggroove", "iambiggroove", "yasmine_says", "yasminesays"];
  const clips: Clip[] = handles.map((creatorHandle, i) => ({
    id: String(i), platform: "instagram", creatorHandle, views: 1,
    postedAt: "2026-12-12", url: "", thumbnail: null,
  }));
  const receipt = summarize(clips, Date.parse("2026-12-12"), venue);
  assert.equal(receipt.creatorCount, 3);
  assert.equal(receipt.clips.length, 6);
});

test("keeps comparison selection ordered and capped at three venues", () => {
  assert.deepEqual(toggleCompared(["a", "b"], "c"), ["a", "b", "c"]);
  assert.deepEqual(toggleCompared(["a", "b", "c"], "d"), ["a", "b", "c"]);
  assert.deepEqual(toggleCompared(["a", "b", "c"], "b"), ["a", "c"]);
});

test("projects top evidence and a platform mix from a cached receipt", () => {
  const base = { creatorHandle: "creator", postedAt: "2026-12-12", url: "", thumbnail: null };
  const clips: Clip[] = [
    { ...base, id: "1", platform: "instagram", views: 20 },
    { ...base, id: "2", platform: "tiktok", views: 30 },
    { ...base, id: "3", platform: "tiktok", views: 25 },
  ];
  const summary = venueSummary(summarize(clips, Date.parse(base.postedAt)), "venue");
  assert.deepEqual(summary.mix, { instagram: 1, tiktok: 2, youtube: 0 });
  assert.equal(summary.topClip?.id, "2");
  assert.equal(summary.clipCount, 3);
});

test("reports signed shortlist deltas against the saved snapshot", () => {
  const saved = { totalViews: 1000, clipCount: 5, latest: "2026-12-10" };
  assert.deepEqual(sinceSaved({ totalViews: 1200, clipCount: 4, latest: "2026-12-11" }, saved),
    { views: 200, clips: -1, newerPost: true });
  assert.deepEqual(sinceSaved(saved, saved), { views: 0, clips: 0, newerPost: false });
});
