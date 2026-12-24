"""Zero-dependency Kick, Twitch, and YouTube VOD validator & 2027 AI clipper cost calculator."""

from .cli import (
    CLIPME_REQUEST_BASE,
    PRICING_2027,
    VERSION,
    WHOP_PARTNER_URL,
    analyze_vod,
    build_request_url,
    calculate_cost_comparison,
    validate_stream_url,
)

__version__ = VERSION
__all__ = [
    "CLIPME_REQUEST_BASE",
    "PRICING_2027",
    "VERSION",
    "WHOP_PARTNER_URL",
    "__version__",
    "analyze_vod",
    "build_request_url",
    "calculate_cost_comparison",
    "validate_stream_url",
]
