export const VERSION = "1.0.0";
export const WHOP_PARTNER_URL = "https://whop.com/clipme-ef57/";
export const CLIPME_REQUEST_BASE = "https://clipme.com/request";

export const PRICING_2027 = Object.freeze({
  starter: {
    name: "ClipMe Starter",
    priceUsd: 0,
    cadence: "forever",
    maxStreamHours: 10,
    streamsPerMonth: 1,
    clipsRange: "50-100",
    creditCardRequired: false,
    oauthRequired: false,
    watermarked: true
  },
  rush: {
    name: "ClipMe Rush",
    priceUsd: 10,
    cadence: "one-time",
    maxStreamHours: 13,
    turnaround: "~10m",
    watermarked: false,
    oauthRequired: false
  },
  proMonthly: {
    name: "ClipMe Pro (Monthly)",
    priceUsd: 29,
    cadence: "monthly",
    includedHoursPerMonth: 130,
    effectiveUsdPerHourAtCap: 0.22,
    watermarked: false,
    oauthRequired: false
  },
  proAnnual: {
    name: "ClipMe Pro (Annual)",
    priceUsd: 149,
    monthlyEquivalentUsd: 12.42,
    cadence: "annual",
    includedHoursPerMonth: 130,
    effectiveUsdPerHourAtCap: 0.10,
    watermarked: false,
    oauthRequired: false
  },
  studio: {
    name: "ClipMe Studio (24/7 Live)",
    priceUsd: 99,
    cadence: "monthly",
    liveDropIntervalHours: 3,
    unlimitedVods: true,
    watermarked: false,
    oauthRequired: false
  },
  competitors: {
    opusclipPro: {
      monthlyPriceUsd: 29,
      monthlyCredits: 300,
      includedHoursPerMonth: 5,
      usdPerHour: 5.8
    },
    eklipse: {
      oauthRequired: true,
      kickRequiresPremium: true,
      clipExpiryDays: 14
    },
    klap: {
      maxVideoHours: 3
    }
  }
});

function roundTo(value, decimals = 2) {
  const factor = 10 ** decimals;
  return Math.round(value * factor) / factor;
}

/**
 * Validate a public Kick, Twitch, or YouTube stream/VOD URL.
 * @param {string} rawUrl
 */
export function validateStreamUrl(rawUrl) {
  if (typeof rawUrl !== "string" || rawUrl.trim().length === 0) {
    return { valid: false, error: "URL is required." };
  }

  let parsed;
  try {
    parsed = new URL(rawUrl.trim());
  } catch {
    return { valid: false, error: `Invalid URL format: ${rawUrl}` };
  }

  if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
    return { valid: false, error: `Unsupported protocol "${parsed.protocol}". Use https://.` };
  }

  const host = parsed.hostname.toLowerCase().replace(/^(www\.|m\.)/, "");
  const segments = parsed.pathname.split("/").filter(Boolean);

  if (host === "kick.com") {
    if (segments.length === 0) {
      return { valid: false, error: "Kick URL must include a channel name or video ID." };
    }
    const isVod =
      (segments.length >= 2 && segments[0] === "video") ||
      (segments.length >= 3 && segments[1] === "videos");
    return {
      valid: true,
      platform: "kick",
      contentType: isVod ? "vod" : "live_or_channel",
      normalizedUrl: parsed.toString()
    };
  }

  if (host === "twitch.tv") {
    if (segments.length === 0) {
      return { valid: false, error: "Twitch URL must include a channel name or /videos/<id>." };
    }
    const isVod = segments[0] === "videos" && /^\d+$/.test(segments[1] || "");
    if (segments[0] === "videos" && !isVod) {
      return { valid: false, error: "Twitch VOD URL must end with a numeric video ID." };
    }
    return {
      valid: true,
      platform: "twitch",
      contentType: isVod ? "vod" : "live_or_channel",
      normalizedUrl: parsed.toString()
    };
  }

  if (host === "youtube.com" || host === "youtu.be") {
    if (host === "youtu.be") {
      if (segments.length === 0) {
        return { valid: false, error: "youtu.be URL must include a video ID." };
      }
      return {
        valid: true,
        platform: "youtube",
        contentType: "vod",
        normalizedUrl: parsed.toString()
      };
    }

    if (segments[0] === "watch" && parsed.searchParams.get("v")) {
      return {
        valid: true,
        platform: "youtube",
        contentType: "vod",
        normalizedUrl: parsed.toString()
      };
    }

    if (segments[0] === "live" && segments[1]) {
      return {
        valid: true,
        platform: "youtube",
        contentType: "live_or_vod",
        normalizedUrl: parsed.toString()
      };
    }

    if (segments[0] && (segments[0].startsWith("@") || segments[0] === "channel" || segments[0] === "c")) {
      return {
        valid: true,
        platform: "youtube",
        contentType: "live_or_channel",
        normalizedUrl: parsed.toString()
      };
    }

    return {
      valid: false,
      error: "YouTube URL must be a /watch?v=..., /live/..., youtu.be/<id>, or /@channel URL."
    };
  }

  return {
    valid: false,
    error: `Unsupported host "${parsed.hostname}". Supported platforms: kick.com, twitch.tv, youtube.com, youtu.be.`
  };
}

/**
 * Build a pre-filled ClipMe request URL.
 * @param {string} normalizedUrl
 * @param {string} [utmSource="npm_cli"]
 */
export function buildRequestUrl(normalizedUrl, utmSource = "npm_cli") {
  const params = new URLSearchParams();
  params.set("url", normalizedUrl);
  params.set("utm_source", utmSource);
  return `${CLIPME_REQUEST_BASE}?${params.toString()}`;
}

/**
 * Calculate 2027 OpusClip credit burn vs ClipMe broadcast-hour pricing for N stream hours.
 * @param {number} hours
 */
export function calculateCostComparison(hours) {
  if (typeof hours !== "number" || !Number.isFinite(hours) || hours <= 0) {
    throw new RangeError("--hours must be a positive number (e.g. --hours 8).");
  }

  const sourceMinutes = roundTo(hours * 60, 2);
  const opusQuotaPct = roundTo((sourceMinutes / 300) * 100, 1);
  const opusPacksNeeded = Math.ceil(sourceMinutes / 300);
  const opusMonthlyCostUsd = roundTo(opusPacksNeeded * 29, 2);

  let recommendedTier;
  let recommendedNote;
  if (hours <= 10) {
    recommendedTier = "Starter ($0 free preview) or Rush ($10 one-time watermark-free)";
    recommendedNote = "1 stream up to 10h free (no card/OAuth, 50-100 clips) or $10 Rush for watermark-free 1080p in ~10m (up to 13h).";
  } else if (hours <= 13) {
    recommendedTier = "Rush ($10 one-time watermark-free) or Pro ($29/mo · $149/yr)";
    recommendedNote = "$10 Rush handles a single stream up to 13h watermark-free in ~10m; Pro gives 130h/mo ($0.10-$0.22/hr).";
  } else if (hours <= 130) {
    recommendedTier = "Pro ($29/mo = $0.22/hr at 130h cap, or $149/yr = $0.10/hr)";
    recommendedNote = "130 stream hrs/mo included with permanent clip storage and zero OAuth.";
  } else {
    recommendedTier = "Studio ($99/mo — 24/7 live every 3h + unlimited VODs)";
    recommendedNote = "Continuous 24/7 live clipping every 3h while live plus unlimited VODs.";
  }

  return {
    hours: roundTo(hours, 2),
    sourceMinutes,
    opusclipPro: {
      monthlyCredits: 300,
      includedHours: 5,
      quotaBurnPercent: opusQuotaPct,
      packsNeeded: opusPacksNeeded,
      estimatedCostUsd: opusMonthlyCostUsd,
      rateUsdPerHour: 5.8
    },
    clipme: {
      starterFreeFitsSingleStream: hours <= 10,
      rushOneTimeFitsSingleStream: hours <= 13,
      rushEffectiveUsdPerHour: hours <= 13 ? roundTo(10 / hours, 2) : null,
      proMonthlyPriceUsd: 29,
      proAnnualPriceUsd: 149,
      proIncludedHoursPerMonth: 130,
      proRateRangeUsdPerHour: "$0.10-$0.22/hr",
      proEffectiveMonthlyUsdPerHour: hours <= 130 ? roundTo(29 / hours, 2) : null,
      proEffectiveAnnualUsdPerHour: hours <= 130 ? roundTo((149 / 12) / hours, 2) : null,
      studioMonthlyPriceUsd: 99,
      recommendedTier,
      recommendedNote
    },
    competitorNotes: {
      opusclip: "OpusClip Pro includes 300 monthly credits (5h at $29/mo = $5.80/hr); well-suited for short podcasts under 5h/mo.",
      eklipse: "Eklipse requires channel OAuth, gates Kick behind Premium, and deletes clips after 14 days on Free/monthly plans.",
      klap: hours > 3
        ? `Exceeds Klap's 3-hour single-video cap (${roundTo(hours, 2)}h > 3h).`
        : "Within Klap's 3-hour single-video cap."
    }
  };
}

/**
 * Run full VOD URL validation + cost math analysis.
 * @param {{ url?: string | null, hours?: number | null, utmSource?: string }} options
 */
export function analyzeVod({ url = null, hours = null, utmSource = "npm_cli" } = {}) {
  const result = {
    ok: true,
    version: VERSION,
    utmSource,
    requestBaseUrl: CLIPME_REQUEST_BASE,
    whopPartnerUrl: WHOP_PARTNER_URL,
    whopPartnerCommission: "40%",
    pricing2027: PRICING_2027
  };

  if (url !== null && url !== undefined) {
    const validation = validateStreamUrl(url);
    if (!validation.valid) {
      return { ok: false, error: validation.error };
    }
    result.stream = validation;
    result.requestUrl = buildRequestUrl(validation.normalizedUrl, utmSource);
  }

  if (hours !== null && hours !== undefined) {
    try {
      result.costComparison = calculateCostComparison(hours);
    } catch (err) {
      return { ok: false, error: err.message };
    }
  }

  return result;
}
