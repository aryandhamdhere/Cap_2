"""Resolved storage paths (cwd-independent — always relative to backend/)."""

from pathlib import Path

# backend/app/paths.py → parent = app/, parent.parent = backend/
BACKEND_ROOT = Path(__file__).resolve().parent.parent

UPLOAD_DIR = BACKEND_ROOT / "app" / "storage" / "uploads"
DASHBOARD_CACHE_DIR = BACKEND_ROOT / "app" / "storage" / "dashboard_cache"
