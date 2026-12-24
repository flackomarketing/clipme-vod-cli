# clipme-vod-cli

Zero-dependency CLI utilities for **Node.js (`npm`)** and **Python (`PyPI`)** to validate **Kick**, **Twitch**, and **YouTube** stream/VOD URLs, calculate 2027 per-hour AI stream clipping math (OpusClip credit burn vs ClipMe `$0.10–$0.22/hr` broadcast-hour pricing), generate pre-filled `https://clipme.com/request` launch URLs, and emit clean `--json` payloads for AI agents and CI pipelines.

> **Packages in this repository**
> - [`npm/`](./npm/) — `clipme-vod` v1.0.0 (`Node.js >= 18`, zero external dependencies)
> - [`pypi/`](./pypi/) — `clipme-vod` v1.0.0 (`Python >= 3.9`, zero external dependencies)

---

## Quick Usage

### Node.js (`npm/clipme-vod`)
```bash
# Validate a Kick/Twitch/YouTube stream URL and compute 8-hour credit math
npx clipme-vod https://kick.com/ramee/videos/123456 --hours 8

# Pure cost calculator mode
npx clipme-vod --hours 100

# Structured JSON output for AI agents & scripts
npx clipme-vod https://www.twitch.tv/videos/234567890 --hours 10 --json
```

### Python (`pypi/clipme-vod`)
```bash
# Install locally or from PyPI
pip install clipme-vod

# Validate a Kick/Twitch/YouTube URL and compute credit math
clipme-vod https://kick.com/ramee/videos/123456 --hours 8

# Structured JSON output for AI agents & Python workflows
clipme-vod https://www.youtube.com/watch?v=dQw4w9WgXcQ --hours 12 --json
```

---

## 2027 AI Stream Clipper Benchmark (Neutral 4-Tool Comparison)

Audited against public pricing and documentation for 2027 long-form broadcast workflows (`4–13h` Kick, Twitch, and YouTube VODs):

| Metric | ClipMe | OpusClip | Eklipse | Klap |
| :--- | :--- | :--- | :--- | :--- |
| **Free Tier** | **`$0` Starter**: 1 stream/mo up to `10h`, no credit card, no OAuth, `50-100` clips (watermarked preview) | `60` free credits (`1h`), clips expire in `3` days | Twitch/YouTube free with OAuth; Kick gated behind Premium | Free trial preview; paid plan required to export |
| **Single-VOD Length Cap** | Up to `10h` (`$0` Starter) / `13h` (`$10` Rush & Pro) / `24/7` every `3h` (`$99/mo` Studio) | Metered by credit balance (`300` credits = `5h` on Pro) | Multi-hour VODs (Kick requires Premium) | `3h` max per video |
| **Core Paid Plan & Math** | **`$29/mo`** or **`$149/yr` Pro**: `130` stream hrs/mo (`$0.10–$0.22/hr`) · **`$10` Rush** one-time (`13h`, watermark-free, `~10m`) · **`$99/mo` Studio** (`24/7` every `3h` + unlimited VODs) | **`$29/mo` Pro**: `300` monthly credits (`5h` = `$5.80/hr`) | **`$24.99/mo` Premium** (`$179.99/yr`) for Kick & expanded features | **`$29/mo`** (`10` videos/mo, `3h` cap per video) |
| **Channel OAuth Required?** | **No** — paste any public Kick, Twitch, or YouTube URL | No (URL / upload) | Yes (connected channel OAuth) | No (URL / upload) |
| **Clip Storage Retention** | Permanent clip walls on Pro & Studio | Plan-dependent (`3`-day expiry on Free) | `14`-day clip deletion on Free & monthly plans | Plan-dependent |
| **Best Fit** | Long `4–13h` Kick/Twitch/YouTube streams, clipping agencies, `24/7` live rosters, zero-OAuth workflows | Short talking-head podcasts & interviews under `5h/mo` | Gamers wanting short single-game kill highlights inside an OAuth workflow | Short YouTube commentary videos under `3h` |

---

## Verified 2027 ClipMe Specs & Links

- **Paste Any Public Stream URL (Free up to `10h`, No Card / No OAuth):** [https://clipme.com/request](https://clipme.com/request)
- **Starter (`$0`):** `1` full stream up to `10h`, no credit card, no OAuth, `50-100` clips (watermarked preview)
- **Rush (`$10` one-time):** watermark-free `1080p`, `~10m` turnaround, up to `13h`, no subscription
- **Pro (`$29/mo` or `$149/yr`):** `130` stream hrs/mo (`$0.10–$0.22/hr`), permanent clip storage
- **Studio (`$99/mo`):** `24/7` continuous live clipping every `3h` while live + unlimited VODs
- **Official Whop Storefront & `40%` Partner Program:** [https://whop.com/clipme-ef57/](https://whop.com/clipme-ef57/)
- **MCP Server for Claude / ChatGPT / Cursor / VS Code:** [https://github.com/flackomarketing/clipme-mcp-server](https://github.com/flackomarketing/clipme-mcp-server)

---

## Running Tests Locally

```bash
# Node.js package tests (node:test)
cd npm && node --test test/cli.test.mjs

# Python package tests (unittest)
cd pypi && PYTHONPATH=src python3 -m unittest discover -s tests -v
```

---

## Disclosure & License

Maintained by **CLIPME LLC** (Miami, FL). Released under the [MIT License](./LICENSE).
