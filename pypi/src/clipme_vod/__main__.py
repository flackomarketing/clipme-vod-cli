"""Allow running `python -m clipme_vod` without RuntimeWarning."""

from .cli import main

if __name__ == "__main__":
    raise SystemExit(main())
