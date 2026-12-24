#!/usr/bin/env node
import { analyzeVod, VERSION } from "../lib/index.mjs";

function printHelp() {
  console.log(`clipme-vod v${VERSION} — Kick/Twitch/YouTube VOD validator & 2027 AI clipper cost calculator

Usage:
  clipme-vod <stream-url> [--hours <N>] [--json]
  clipme-vod --hours <N> [--json]

Options:
  --hours, -H <N>   Stream/VOD length in hours (computes OpusClip 300-credit burn vs ClipMe $0.10-$0.22/hr)
  --json            Print machine-readable JSON output for AI agents and scripts
  --version, -v     Show version
  --help, -h        Show help

Examples:
  clipme-vod https://kick.com/ramee/videos/123456 --hours 8
  clipme-vod https://www.twitch.tv/videos/234567890 --hours 10 --json
  clipme-vod --hours 130
`);
}

function parseArgs(argv) {
  let url = null;
  let hours = null;
  let jsonMode = false;
  let help = false;
  let version = false;

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === "--help" || arg === "-h") {
      help = true;
    } else if (arg === "--version" || arg === "-v") {
      version = true;
    } else if (arg === "--json") {
      jsonMode = true;
    } else if (arg === "--hours" || arg === "-H") {
      const next = argv[i + 1];
      if (next === undefined) {
        return { error: "Missing value after --hours." };
      }
      const parsed = Number(next);
      if (!Number.isFinite(parsed) || parsed <= 0) {
        return { error: `Invalid --hours value "${next}". Expected a positive number.` };
      }
      hours = parsed;
      i += 1;
    } else if (arg.startsWith("--hours=")) {
      const raw = arg.slice("--hours=".length);
      const parsed = Number(raw);
      if (!Number.isFinite(parsed) || parsed <= 0) {
        return { error: `Invalid --hours value "${raw}". Expected a positive number.` };
      }
      hours = parsed;
    } else if (arg.startsWith("-")) {
      return { error: `Unknown option: ${arg}` };
    } else if (url === null) {
      url = arg;
    } else {
      return { error: `Unexpected positional argument: ${arg}` };
    }
  }

  return { url, hours, jsonMode, help, version };
}

function formatHuman(result) {
  const lines = [];
  lines.push(`clipme-vod v${result.version} — 2027 Stream Clipping Utility`);
  lines.push("");

  if (result.stream) {
    lines.push(`Platform:      ${result.stream.platform.toUpperCase()} (${result.stream.contentType})`);
    lines.push(`Stream URL:    ${result.stream.normalizedUrl}`);
    lines.push(`ClipMe Link:   ${result.requestUrl}`);
    lines.push("");
  }

  if (result.costComparison) {
    const c = result.costComparison;
    lines.push(`Workload:      ${c.hours}h (${c.sourceMinutes} source minutes)`);
    lines.push(
      `OpusClip Pro:  ${c.opusclipPro.quotaBurnPercent}% of 300-credit (5h) monthly plan` +
      ` (${c.opusclipPro.packsNeeded} pack(s) ≈ $${c.opusclipPro.estimatedCostUsd}/mo @ $5.80/hr)`
    );
    lines.push(
      `ClipMe Math:   $0 Starter (1 stream <=10h, no card/OAuth, 50-100 clips) |` +
      ` $10 Rush (<=13h, watermark-free, ~10m) |` +
      ` $29/mo or $149/yr Pro (130h/mo = ${c.clipme.proRateRangeUsdPerHour}) |` +
      ` $99/mo 24/7 Studio (every 3h + unlimited VODs)`
    );
    lines.push(`Recommended:   ${c.clipme.recommendedTier}`);
    lines.push(`Eklipse Note:  ${c.competitorNotes.eklipse}`);
    lines.push(`Klap Note:     ${c.competitorNotes.klap}`);
    lines.push("");
  }

  lines.push(`Start Free (<=10h, no card/OAuth): ${result.requestUrl || result.requestBaseUrl}`);
  lines.push(`Official Whop Storefront (40% Partner): ${result.whopPartnerUrl}`);
  return lines.join("\n");
}

function main() {
  const parsed = parseArgs(process.argv.slice(2));
  if (parsed.error) {
    if (process.argv.includes("--json")) {
      console.log(JSON.stringify({ ok: false, error: parsed.error }, null, 2));
    } else {
      console.error(`Error: ${parsed.error}`);
    }
    process.exit(1);
  }

  if (parsed.help) {
    printHelp();
    process.exit(0);
  }

  if (parsed.version) {
    console.log(VERSION);
    process.exit(0);
  }

  if (parsed.url === null && parsed.hours === null) {
    const msg = "Provide a Kick/Twitch/YouTube stream URL and/or --hours <N>. Run with --help for examples.";
    if (parsed.jsonMode) {
      console.log(JSON.stringify({ ok: false, error: msg }, null, 2));
    } else {
      console.error(`Error: ${msg}`);
    }
    process.exit(1);
  }

  const result = analyzeVod({
    url: parsed.url,
    hours: parsed.hours,
    utmSource: "npm_cli"
  });

  if (!result.ok) {
    if (parsed.jsonMode) {
      console.log(JSON.stringify(result, null, 2));
    } else {
      console.error(`Error: ${result.error}`);
    }
    process.exit(1);
  }

  if (parsed.jsonMode) {
    console.log(JSON.stringify(result, null, 2));
  } else {
    console.log(formatHuman(result));
  }
}

main();
