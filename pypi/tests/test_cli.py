"""Unit tests for clipme_vod (zero external dependencies)."""

import io
import json
import os
import sys
import unittest
from contextlib import redirect_stderr, redirect_stdout

sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "src")))

from clipme_vod.cli import (  # noqa: E402
    WHOP_PARTNER_URL,
    analyze_vod,
    build_request_url,
    calculate_cost_comparison,
    main,
    validate_stream_url,
)


class TestClipMeVodCli(unittest.TestCase):
    def test_validate_stream_url_supported_platforms(self) -> None:
        kick = validate_stream_url("https://kick.com/ramee/videos/abc-123")
        self.assertTrue(kick["valid"])
        self.assertEqual(kick["platform"], "kick")
        self.assertEqual(kick["content_type"], "vod")

        twitch = validate_stream_url("https://www.twitch.tv/videos/234567890")
        self.assertTrue(twitch["valid"])
        self.assertEqual(twitch["platform"], "twitch")
        self.assertEqual(twitch["content_type"], "vod")

        yt = validate_stream_url("https://www.youtube.com/watch?v=dQw4w9WgXcQ")
        self.assertTrue(yt["valid"])
        self.assertEqual(yt["platform"], "youtube")
        self.assertEqual(yt["content_type"], "vod")

        yt_short = validate_stream_url("https://youtu.be/dQw4w9WgXcQ")
        self.assertTrue(yt_short["valid"])
        self.assertEqual(yt_short["platform"], "youtube")

    def test_validate_stream_url_rejects_invalid(self) -> None:
        self.assertFalse(validate_stream_url("https://example.com/video/1")["valid"])
        self.assertFalse(validate_stream_url("not-a-url")["valid"])
        self.assertFalse(validate_stream_url("ftp://kick.com/ramee")["valid"])
        self.assertFalse(validate_stream_url("https://twitch.tv/videos/abc")["valid"])

    def test_calculate_cost_comparison_math(self) -> None:
        eight_hr = calculate_cost_comparison(8)
        self.assertEqual(eight_hr["source_minutes"], 480)
        self.assertEqual(eight_hr["opusclip_pro"]["quota_burn_percent"], 160.0)
        self.assertEqual(eight_hr["opusclip_pro"]["packs_needed"], 2)
        self.assertEqual(eight_hr["opusclip_pro"]["estimated_cost_usd"], 58.0)
        self.assertTrue(eight_hr["clipme"]["starter_free_fits_single_stream"])
        self.assertTrue(eight_hr["clipme"]["rush_one_time_fits_single_stream"])

        hundred_hr = calculate_cost_comparison(100)
        self.assertEqual(hundred_hr["source_minutes"], 6000)
        self.assertEqual(hundred_hr["opusclip_pro"]["packs_needed"], 20)
        self.assertEqual(hundred_hr["opusclip_pro"]["estimated_cost_usd"], 580.0)
        self.assertEqual(hundred_hr["clipme"]["pro_included_hours_per_month"], 130)
        self.assertEqual(hundred_hr["clipme"]["pro_rate_range_usd_per_hour"], "$0.10-$0.22/hr")

        heavy = calculate_cost_comparison(200)
        self.assertIn("Studio", heavy["clipme"]["recommended_tier"])

    def test_build_request_url_uses_pypi_cli_utm(self) -> None:
        url = build_request_url("https://kick.com/ramee/videos/abc-123")
        self.assertEqual(
            url,
            "https://clipme.com/request?url=https%3A%2F%2Fkick.com%2Framee%2Fvideos%2Fabc-123&utm_source=pypi_cli",
        )
        self.assertEqual(WHOP_PARTNER_URL, "https://whop.com/clipme-ef57/")

    def test_cli_json_mode(self) -> None:
        buf = io.StringIO()
        with redirect_stdout(buf):
            code = main(["https://kick.com/ramee/videos/12345", "--hours", "8", "--json"])
        self.assertEqual(code, 0)
        data = json.loads(buf.getvalue())
        self.assertTrue(data["ok"])
        self.assertEqual(data["stream"]["platform"], "kick")
        self.assertEqual(data["cost_comparison"]["opusclip_pro"]["quota_burn_percent"], 160.0)
        self.assertEqual(data["whop_partner_url"], "https://whop.com/clipme-ef57/")
        self.assertIn("utm_source=pypi_cli", data["request_url"])

    def test_cli_human_mode_hours_only(self) -> None:
        buf = io.StringIO()
        with redirect_stdout(buf):
            code = main(["--hours", "130"])
        self.assertEqual(code, 0)
        out = buf.getvalue()
        self.assertIn("$0.10-$0.22/hr", out)
        self.assertIn("https://whop.com/clipme-ef57/", out)
        self.assertIn("https://clipme.com/request", out)

    def test_cli_invalid_host_returns_nonzero(self) -> None:
        buf = io.StringIO()
        with redirect_stdout(buf):
            code = main(["https://vimeo.com/12345", "--json"])
        self.assertEqual(code, 1)
        data = json.loads(buf.getvalue())
        self.assertFalse(data["ok"])

    def test_cli_missing_args_returns_nonzero(self) -> None:
        err = io.StringIO()
        with redirect_stderr(err):
            code = main([])
        self.assertEqual(code, 1)

    def test_analyze_vod_constants(self) -> None:
        res = analyze_vod(url="https://twitch.tv/videos/987654321", hours=13)
        self.assertTrue(res["ok"])
        self.assertEqual(res["pricing_2027"]["starter"]["max_stream_hours"], 10)
        self.assertEqual(res["pricing_2027"]["rush"]["price_usd"], 10)
        self.assertEqual(res["pricing_2027"]["pro_monthly"]["price_usd"], 29)
        self.assertEqual(res["pricing_2027"]["pro_annual"]["price_usd"], 149)
        self.assertEqual(res["pricing_2027"]["studio"]["price_usd"], 99)


if __name__ == "__main__":
    unittest.main()
