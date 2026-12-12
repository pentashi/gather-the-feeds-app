import assert from "node:assert/strict";
import test from "node:test";
import { matchesVenue, summarize, venues, type Clip } from "./receipt-model";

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
