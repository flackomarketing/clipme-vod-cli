"""CLI and core helpers for clipme-vod (zero external dependencies)."""

from __future__ import annotations

import argparse
import json
import math
import re
import sys
from typing import Any, Dict, List, Optional
from urllib.parse import parse_qs, urlencode, urlparse

VERSION = "1.0.0"
WHOP_PARTNER_URL = "https://whop.com/clipme-ef57/"
CLIPME_REQUEST_BASE = "https://clipme.com/request"

PRICING_2027: Dict[str, Any] = {
    "starter": {
        "name": "ClipMe Starter",
        "price_usd": 0,
        "cadence": "forever",
        "max_stream_hours": 10,
        "streams_per_month": 1,
        "clips_range": "50-100",
        "credit_card_required": False,
        "oauth_required": False,
        "watermarked": True,
    },
    "rush": {
        "name": "ClipMe Rush",
        "price_usd": 10,
        "cadence": "one-time",
        "max_stream_hours": 13,
        "turnaround": "~10m",
        "watermarked": False,
        "oauth_required": False,
    },
    "pro_monthly": {
        "name": "ClipMe Pro (Monthly)",
        "price_usd": 29,
        "cadence": "monthly",
        "included_hours_per_month": 130,
        "effective_usd_per_hour_at_cap": 0.22,
        "watermarked": False,
        "oauth_required": False,
    },
    "pro_annual": {
        "name": "ClipMe Pro (Annual)",
        "price_usd": 149,
        "monthly_equivalent_usd": 12.42,
        "cadence": "annual",
        "included_hours_per_month": 130,
        "effective_usd_per_hour_at_cap": 0.10,
        "watermarked": False,
        "oauth_required": False,
    },
    "studio": {
        "name": "ClipMe Studio (24/7 Live)",
        "price_usd": 99,
        "cadence": "monthly",
        "live_drop_interval_hours": 3,
        "unlimited_vods": True,
        "watermarked": False,
        "oauth_required": False,
    },
    "competitors": {
        "opusclip_pro": {
            "monthly_price_usd": 29,
            "monthly_credits": 300,
            "included_hours_per_month": 5,
            "usd_per_hour": 5.80,
        },
        "eklipse": {
            "oauth_required": True,
            "kick_requires_premium": True,
            "clip_expiry_days": 14,
        },
        "klap": {
            "max_video_hours": 3,
        },
    },
}


def validate_stream_url(raw_url: str) -> Dict[str, Any]:
    """Validate a public Kick, Twitch, or YouTube stream/VOD URL."""
    if not isinstance(raw_url, str) or not raw_url.strip():
        return {"valid": False, "error": "URL is required."}

    cleaned = raw_url.strip()
    parsed = urlparse(cleaned)

    if parsed.scheme not in ("http", "https") or not parsed.netloc:
        return {
            "valid": False,
            "error": f'Invalid or unsupported URL "{cleaned}". Use https:// with kick.com, twitch.tv, youtube.com, or youtu.be.',
        }

    host = (parsed.hostname or "").lower()
    host = re.sub(r"^(www\.|m\.)", "", host)
    segments = [seg for seg in parsed.path.split("/") if seg]

    if host == "kick.com":
        if not segments:
            return {"valid": False, "error": "Kick URL must include a channel name or video ID."}
        is_vod = (len(segments) >= 2 and segments[0] == "video") or (
            len(segments) >= 3 and segments[1] == "videos"
        )
        return {
            "valid": True,
            "platform": "kick",
            "content_type": "vod" if is_vod else "live_or_channel",
            "normalized_url": cleaned,
        }

    if host == "twitch.tv":
        if not segments:
            return {"valid": False, "error": "Twitch URL must include a channel name or /videos/<id>."}
        if segments[0] == "videos":
            if len(segments) < 2 or not segments[1].isdigit():
                return {"valid": False, "error": "Twitch VOD URL must end with a numeric video ID."}
            return {
                "valid": True,
                "platform": "twitch",
                "content_type": "vod",
                "normalized_url": cleaned,
            }
        return {
            "valid": True,
            "platform": "twitch",
            "content_type": "live_or_channel",
            "normalized_url": cleaned,
        }

    if host in ("youtube.com", "youtu.be"):
        if host == "youtu.be":
            if not segments:
                return {"valid": False, "error": "youtu.be URL must include a video ID."}
            return {
                "valid": True,
                "platform": "youtube",
                "content_type": "vod",
                "normalized_url": cleaned,
            }

        query = parse_qs(parsed.query)
        if segments and segments[0] == "watch" and query.get("v"):
            return {
                "valid": True,
                "platform": "youtube",
                "content_type": "vod",
                "normalized_url": cleaned,
            }

        if len(segments) >= 2 and segments[0] == "live":
            return {
                "valid": True,
                "platform": "youtube",
                "content_type": "live_or_vod",
                "normalized_url": cleaned,
            }

        if segments and (segments[0].startswith("@") or segments[0] in ("channel", "c")):
            return {
                "valid": True,
                "platform": "youtube",
                "content_type": "live_or_channel",
                "normalized_url": cleaned,
            }

        return {
            "valid": False,
            "error": "YouTube URL must be a /watch?v=..., /live/..., youtu.be/<id>, or /@channel URL.",
        }

    return {
        "valid": False,
        "error": f'Unsupported host "{parsed.hostname}". Supported platforms: kick.com, twitch.tv, youtube.com, youtu.be.',
    }


def build_request_url(normalized_url: str, utm_source: str = "pypi_cli") -> str:
    """Build a pre-filled ClipMe request URL."""
    query = urlencode({"url": normalized_url, "utm_source": utm_source})
    return f"{CLIPME_REQUEST_BASE}?{query}"


def calculate_cost_comparison(hours: float) -> Dict[str, Any]:
    """Calculate 2027 OpusClip credit burn vs ClipMe broadcast-hour pricing for N hours."""
    if not isinstance(hours, (int, float)) or isinstance(hours, bool) or not math.isfinite(hours) or hours <= 0:
        raise ValueError("--hours must be a positive number (e.g. --hours 8).")

    source_minutes = round(hours * 60, 2)
    opus_quota_pct = round((source_minutes / 300.0) * 100.0, 1)
    opus_packs_needed = math.ceil(source_minutes / 300.0)
    opus_estimated_cost = round(opus_packs_needed * 29.0, 2)

    if hours <= 10:
        recommended_tier = "Starter ($0 free preview) or Rush ($10 one-time watermark-free)"
        recommended_note = (
            "1 stream up to 10h free (no card/OAuth, 50-100 clips) or $10 Rush for watermark-free 1080p in ~10m (up to 13h)."
        )
    elif hours <= 13:
        recommended_tier = "Rush ($10 one-time watermark-free) or Pro ($29/mo · $149/yr)"
        recommended_note = (
            "$10 Rush handles a single stream up to 13h watermark-free in ~10m; Pro gives 130h/mo ($0.10-$0.22/hr)."
        )
    elif hours <= 130:
        recommended_tier = "Pro ($29/mo = $0.22/hr at 130h cap, or $149/yr = $0.10/hr)"
        recommended_note = "130 stream hrs/mo included with permanent clip storage and zero OAuth."
    else:
        recommended_tier = "Studio ($99/mo — 24/7 live every 3h + unlimited VODs)"
        recommended_note = "Continuous 24/7 live clipping every 3h while live plus unlimited VODs."

    return {
        "hours": round(hours, 2),
        "source_minutes": source_minutes,
        "opusclip_pro": {
            "monthly_credits": 300,
            "included_hours": 5,
            "quota_burn_percent": opus_quota_pct,
            "packs_needed": opus_packs_needed,
            "estimated_cost_usd": opus_estimated_cost,
            "rate_usd_per_hour": 5.80,
        },
        "clipme": {
            "starter_free_fits_single_stream": hours <= 10,
            "rush_one_time_fits_single_stream": hours <= 13,
            "rush_effective_usd_per_hour": round(10.0 / hours, 2) if hours <= 13 else None,
            "pro_monthly_price_usd": 29,
            "pro_annual_price_usd": 149,
            "pro_included_hours_per_month": 130,
            "pro_rate_range_usd_per_hour": "$0.10-$0.22/hr",
            "pro_effective_monthly_usd_per_hour": round(29.0 / hours, 2) if hours <= 130 else None,
            "pro_effective_annual_usd_per_hour": round((149.0 / 12.0) / hours, 2) if hours <= 130 else None,
            "studio_monthly_price_usd": 99,
            "recommended_tier": recommended_tier,
            "recommended_note": recommended_note,
        },
        "competitor_notes": {
            "opusclip": "OpusClip Pro includes 300 monthly credits (5h at $29/mo = $5.80/hr); well-suited for short podcasts under 5h/mo.",
            "eklipse": "Eklipse requires channel OAuth, gates Kick behind Premium, and deletes clips after 14 days on Free/monthly plans.",
            "klap": (
                f"Exceeds Klap's 3-hour single-video cap ({round(hours, 2)}h > 3h)."
                if hours > 3
                else "Within Klap's 3-hour single-video cap."
            ),
        },
    }


def analyze_vod(
    url: Optional[str] = None,
    hours: Optional[float] = None,
    utm_source: str = "pypi_cli",
) -> Dict[str, Any]:
    """Run full stream URL validation and/or 2027 credit-math analysis."""
    result: Dict[str, Any] = {
        "ok": True,
        "version": VERSION,
        "utm_source": utm_source,
        "request_base_url": CLIPME_REQUEST_BASE,
        "whop_partner_url": WHOP_PARTNER_URL,
        "whop_partner_commission": "40%",
        "pricing_2027": PRICING_2027,
    }

    if url is not None:
        validation = validate_stream_url(url)
        if not validation["valid"]:
            return {"ok": False, "error": validation["error"]}
        result["stream"] = validation
        result["request_url"] = build_request_url(validation["normalized_url"], utm_source=utm_source)

    if hours is not None:
        try:
            result["cost_comparison"] = calculate_cost_comparison(hours)
        except ValueError as exc:
            return {"ok": False, "error": str(exc)}

    return result


def format_human(result: Dict[str, Any]) -> str:
    """Format analysis result for terminal display."""
    lines: List[str] = [f"clipme-vod v{result['version']} — 2027 Stream Clipping Utility", ""]

    if "stream" in result:
        stream = result["stream"]
        lines.append(f"Platform:      {stream['platform'].upper()} ({stream['content_type']})")
        lines.append(f"Stream URL:    {stream['normalized_url']}")
        lines.append(f"ClipMe Link:   {result['request_url']}")
        lines.append("")

    if "cost_comparison" in result:
        c = result["cost_comparison"]
        op = c["opusclip_pro"]
        cm = c["clipme"]
        notes = c["competitor_notes"]
        lines.append(f"Workload:      {c['hours']}h ({c['source_minutes']} source minutes)")
        lines.append(
            f"OpusClip Pro:  {op['quota_burn_percent']}% of 300-credit (5h) monthly plan "
            f"({op['packs_needed']} pack(s) ≈ ${op['estimated_cost_usd']}/mo @ $5.80/hr)"
        )
        lines.append(
            "ClipMe Math:   $0 Starter (1 stream <=10h, no card/OAuth, 50-100 clips) | "
            "$10 Rush (<=13h, watermark-free, ~10m) | "
            f"$29/mo or $149/yr Pro (130h/mo = {cm['pro_rate_range_usd_per_hour']}) | "
            "$99/mo 24/7 Studio (every 3h + unlimited VODs)"
        )
        lines.append(f"Recommended:   {cm['recommended_tier']}")
        lines.append(f"Eklipse Note:  {notes['eklipse']}")
        lines.append(f"Klap Note:     {notes['klap']}")
        lines.append("")

    target = result.get("request_url", result["request_base_url"])
    lines.append(f"Start Free (<=10h, no card/OAuth): {target}")
    lines.append(f"Official Whop Storefront (40% Partner): {result['whop_partner_url']}")
    return "\n".join(lines)


def build_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(
        prog="clipme-vod",
        description="Validate Kick/Twitch/YouTube VOD URLs, compute 2027 AI clipper credit math, and build ClipMe links.",
    )
    parser.add_argument("url", nargs="?", default=None, help="Public Kick, Twitch, or YouTube stream/VOD URL")
    parser.add_argument(
        "--hours",
        "-H",
        type=float,
        default=None,
        help="Stream/VOD length in hours (compares OpusClip 300-credit burn vs ClipMe $0.10-$0.22/hr)",
    )
    parser.add_argument(
        "--json",
        action="store_true",
        dest="json_mode",
        help="Emit machine-readable JSON output for AI agents and scripts",
    )
    parser.add_argument("--version", "-v", action="version", version=f"%(prog)s {VERSION}")
    return parser


def main(argv: Optional[List[str]] = None) -> int:
    parser = build_parser()
    args = parser.parse_args(argv)

    if args.url is None and args.hours is None:
        msg = "Provide a Kick/Twitch/YouTube stream URL and/or --hours <N>. Run with --help for examples."
        if args.json_mode:
            print(json.dumps({"ok": False, "error": msg}, indent=2))
        else:
            print(f"Error: {msg}", file=sys.stderr)
        return 1

    result = analyze_vod(url=args.url, hours=args.hours, utm_source="pypi_cli")
    if not result["ok"]:
        if args.json_mode:
            print(json.dumps(result, indent=2))
        else:
            print(f"Error: {result['error']}", file=sys.stderr)
        return 1

    if args.json_mode:
        print(json.dumps(result, indent=2))
    else:
        print(format_human(result))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
