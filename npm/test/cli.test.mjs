import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";
import {
  validateStreamUrl,
  calculateCostComparison,
  buildRequestUrl,
  analyzeVod,
  WHOP_PARTNER_URL
} from "../lib/index.mjs";

const __dirname = dirname(fileURLToPath(import.meta.url));
const BIN = resolve(__dirname, "../bin/clipme-vod.mjs");

test("validateStreamUrl accepts Kick, Twitch, and YouTube URLs", () => {
  const kick = validateStreamUrl("https://kick.com/ramee/videos/abc-123");
  assert.equal(kick.valid, true);
  assert.equal(kick.platform, "kick");
  assert.equal(kick.contentType, "vod");

  const twitch = validateStreamUrl("https://www.twitch.tv/videos/234567890");
  assert.equal(twitch.valid, true);
  assert.equal(twitch.platform, "twitch");
  assert.equal(twitch.contentType, "vod");

  const yt = validateStreamUrl("https://www.youtube.com/watch?v=dQw4w9WgXcQ");
  assert.equal(yt.valid, true);
  assert.equal(yt.platform, "youtube");
  assert.equal(yt.contentType, "vod");

  const ytShort = validateStreamUrl("https://youtu.be/dQw4w9WgXcQ");
  assert.equal(ytShort.valid, true);
  assert.equal(ytShort.platform, "youtube");
});

test("validateStreamUrl rejects unsupported hosts and invalid URLs", () => {
  assert.equal(validateStreamUrl("https://example.com/video/1").valid, false);
  assert.equal(validateStreamUrl("not-a-url").valid, false);
  assert.equal(validateStreamUrl("ftp://kick.com/ramee").valid, false);
  assert.equal(validateStreamUrl("https://twitch.tv/videos/not-digits").valid, false);
});

test("calculateCostComparison computes exact 2027 OpusClip vs ClipMe math", () => {
  const eightHr = calculateCostComparison(8);
  assert.equal(eightHr.sourceMinutes, 480);
  assert.equal(eightHr.opusclipPro.quotaBurnPercent, 160);
  assert.equal(eightHr.opusclipPro.packsNeeded, 2);
  assert.equal(eightHr.opusclipPro.estimatedCostUsd, 58);
  assert.equal(eightHr.clipme.starterFreeFitsSingleStream, true);
  assert.equal(eightHr.clipme.rushOneTimeFitsSingleStream, true);

  const hundredHr = calculateCostComparison(100);
  assert.equal(hundredHr.sourceMinutes, 6000);
  assert.equal(hundredHr.opusclipPro.packsNeeded, 20);
  assert.equal(hundredHr.opusclipPro.estimatedCostUsd, 580);
  assert.equal(hundredHr.clipme.proIncludedHoursPerMonth, 130);
  assert.equal(hundredHr.clipme.proRateRangeUsdPerHour, "$0.10-$0.22/hr");

  const heavy = calculateCostComparison(200);
  assert.match(heavy.clipme.recommendedTier, /Studio/);
});

test("buildRequestUrl emits pre-filled clipme.com/request URL with utm_source=npm_cli", () => {
  const url = buildRequestUrl("https://kick.com/ramee/videos/abc-123");
  assert.equal(
    url,
    "https://clipme.com/request?url=https%3A%2F%2Fkick.com%2Framee%2Fvideos%2Fabc-123&utm_source=npm_cli"
  );
  assert.equal(WHOP_PARTNER_URL, "https://whop.com/clipme-ef57/");
});

test("CLI --json output works for AI agents and includes verified specs", () => {
  const stdout = execFileSync(
    process.execPath,
    [BIN, "https://kick.com/ramee/videos/12345", "--hours", "8", "--json"],
    { encoding: "utf8" }
  );
  const data = JSON.parse(stdout);
  assert.equal(data.ok, true);
  assert.equal(data.stream.platform, "kick");
  assert.equal(data.costComparison.opusclipPro.quotaBurnPercent, 160);
  assert.equal(data.whopPartnerUrl, "https://whop.com/clipme-ef57/");
  assert.match(data.requestUrl, /^https:\/\/clipme\.com\/request\?url=.*&utm_source=npm_cli$/);
});

test("CLI human-readable mode runs cleanly without URL (--hours only)", () => {
  const stdout = execFileSync(
    process.execPath,
    [BIN, "--hours", "130"],
    { encoding: "utf8" }
  );
  assert.match(stdout, /\$0\.10-\$0\.22\/hr/);
  assert.match(stdout, /https:\/\/whop\.com\/clipme-ef57\//);
  assert.match(stdout, /https:\/\/clipme\.com\/request/);
});

test("CLI returns non-zero exit code on invalid host", () => {
  assert.throws(
    () => execFileSync(process.execPath, [BIN, "https://vimeo.com/12345", "--json"], { encoding: "utf8" }),
    (err) => {
      assert.equal(err.status, 1);
      const parsed = JSON.parse(err.stdout);
      assert.equal(parsed.ok, false);
      return true;
    }
  );
});

test("analyzeVod preserves exact verified 2027 constants", () => {
  const res = analyzeVod({ url: "https://twitch.tv/videos/987654321", hours: 13 });
  assert.equal(res.ok, true);
  assert.equal(res.pricing2027.starter.maxStreamHours, 10);
  assert.equal(res.pricing2027.rush.priceUsd, 10);
  assert.equal(res.pricing2027.proMonthly.priceUsd, 29);
  assert.equal(res.pricing2027.proAnnual.priceUsd, 149);
  assert.equal(res.pricing2027.studio.priceUsd, 99);
});
