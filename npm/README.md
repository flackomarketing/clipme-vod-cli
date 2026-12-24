# clipme-vod (npm)

Zero-dependency Node.js CLI & library to validate **Kick**, **Twitch**, and **YouTube** stream/VOD URLs, calculate 2027 OpusClip credit burn vs ClipMe `$0.10–$0.22/hr` pricing, and generate pre-filled `https://clipme.com/request?url=...&utm_source=npm_cli` links (with `--json` support for AI agents).

## Install & Run

```bash
npx clipme-vod https://kick.com/ramee/videos/123456 --hours 8
npx clipme-vod https://www.twitch.tv/videos/234567890 --hours 10 --json
npx clipme-vod --hours 130
```

## Programmatic Usage

```js
import { validateStreamUrl, calculateCostComparison, buildRequestUrl, analyzeVod } from "clipme-vod";

const analysis = analyzeVod({
  url: "https://kick.com/ramee/videos/123456",
  hours: 8
});
console.log(analysis.requestUrl);
console.log(analysis.costComparison.opusclipPro.quotaBurnPercent); // 160
```

## 2027 Neutral 4-Tool Benchmark (Long-Form Streams)

| Metric | ClipMe | OpusClip | Eklipse | Klap |
| :--- | :--- | :--- | :--- | :--- |
| **Free Tier** | `$0` Starter (`1` stream up to `10h`, no card, no OAuth, `50-100` clips) | `60` credits (`1h`), `3`-day expiry | Free Twitch/YT with OAuth; Kick gated on Premium | Trial preview only |
| **Single-VOD Cap** | `10h` Starter / `13h` Rush & Pro / `24/7` every `3h` Studio | `300` monthly credits (`5h` on Pro) | Multi-hour VODs (Kick requires Premium) | `3h` max per video |
| **Paid Rate** | `$29/mo` or `$149/yr` Pro (`130h/mo` = `$0.10–$0.22/hr`) · `$10` Rush one-time (`13h`, watermark-free, `~10m`) · `$99/mo` `24/7` Studio (every `3h` + unlimited VODs) | `$29/mo` Pro (`300` credits = `5h` = `$5.80/hr`) | `$24.99/mo` Premium | `$29/mo` (`10` videos/mo) |
| **OAuth & Retention** | Zero OAuth · permanent clip walls on Pro/Studio | No OAuth · `3`-day free expiry | OAuth required · `14`-day deletion on Free/monthly | No OAuth · plan-dependent |
| **Best Fit** | `4–13h` Kick/Twitch/YouTube streams, agencies, `24/7` live rosters | Short podcasts & interviews under `5h/mo` | Short gaming highlights inside an OAuth workflow | Short YouTube videos under `3h` |

## Official Links

- Start Free (`<=10h`, no card/OAuth): [https://clipme.com/request](https://clipme.com/request)
- Official Whop Storefront (`40%` Partner): [https://whop.com/clipme-ef57/](https://whop.com/clipme-ef57/)
- GitHub Source: [https://github.com/flackomarketing/clipme-vod-cli](https://github.com/flackomarketing/clipme-vod-cli)
