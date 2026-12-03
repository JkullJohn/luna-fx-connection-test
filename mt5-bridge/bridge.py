"""Local, read-only bridge from the running MetaTrader 5 terminal to LUNA FX.

This service binds only to 127.0.0.1. It reads public symbol metadata and the
current EURUSD tick; it never reads account information or sends trade requests.
"""
from __future__ import annotations

import json
import logging
from http.server import BaseHTTPRequestHandler, HTTPServer
from typing import Any
from urllib.parse import urlparse

import MetaTrader5 as mt5

HOST = "127.0.0.1"
PORT = 8765
SYMBOL = "EURUSD"
ALLOWED_ORIGINS = {
    "https://gilded-kelpie-ec57e5.netlify.app",
    "https://deploy-preview-9--gilded-kelpie-ec57e5.netlify.app",
    "http://localhost:8000",
    "http://127.0.0.1:8000",
}
LOG = logging.getLogger("luna-mt5-bridge")


def mt5_status() -> tuple[bool, str]:
    """Connect to the already-running terminal without supplying credentials."""
    if mt5.terminal_info() is not None:
        return True, "Connected to the running MT5 terminal"
    if mt5.initialize():
        return True, "Connected to the running MT5 terminal"
    return False, "MT5 terminal is unavailable; open MT5 and sign in locally"


def quote_payload() -> dict[str, Any]:
    connected, message = mt5_status()
    if not connected:
        return {"ok": False, "connected": False, "symbol": SYMBOL, "message": message}

    info = mt5.symbol_info(SYMBOL)
    if info is None:
        return {
            "ok": False,
            "connected": True,
            "symbol": SYMBOL,
            "message": "EURUSD is not available in this terminal",
        }
    if not info.visible and not mt5.symbol_select(SYMBOL, True):
        return {
            "ok": False,
            "connected": True,
            "symbol": SYMBOL,
            "message": "Could not make EURUSD visible in Market Watch",
        }

    tick = mt5.symbol_info_tick(SYMBOL)
    if tick is None or not tick.time_msc or tick.bid <= 0 or tick.ask <= 0:
        return {
            "ok": False,
            "connected": True,
            "symbol": SYMBOL,
            "message": "No valid EURUSD tick is available yet",
        }

    return {
        "ok": True,
        "connected": True,
        "symbol": SYMBOL,
        "bid": float(tick.bid),
        "ask": float(tick.ask),
        "digits": int(info.digits),
        "tick_time_msc": int(tick.time_msc),
        "spread_points": float(info.spread),
        "message": "Live read-only MT5 quote",
    }


class Handler(BaseHTTPRequestHandler):
    server_version = "LUNA-MT5-Bridge/1.0"

    def _send(self, status: int, payload: dict[str, Any]) -> None:
        body = json.dumps(payload, separators=(",", ":")).encode("utf-8")
        self.send_response(status)
        origin = self.headers.get("Origin", "")
        if origin in ALLOWED_ORIGINS:
            self.send_header("Access-Control-Allow-Origin", origin)
            self.send_header("Vary", "Origin")
            self.send_header("Access-Control-Allow-Private-Network", "true")
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Cache-Control", "no-store")
        self.send_header("X-Content-Type-Options", "nosniff")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self) -> None:  # noqa: N802
        host = self.headers.get("Host", "")
        if host not in {f"{HOST}:{PORT}", f"localhost:{PORT}"}:
            self._send(400, {"ok": False, "message": "Invalid local Host header"})
            return

        origin = self.headers.get("Origin", "")
        if origin not in ALLOWED_ORIGINS:
            self._send(403, {"ok": False, "message": "Origin is not allowed"})
            return

        path = urlparse(self.path).path
        if path == "/health":
            connected, message = mt5_status()
            self._send(200, {
                "ok": connected,
                "connected": connected,
                "symbol": SYMBOL,
                "message": message,
            })
            return
        if path == "/quote":
            payload = quote_payload()
            self._send(200 if payload.get("ok") else 503, payload)
            return
        self._send(404, {"ok": False, "message": "Not found"})

    def do_OPTIONS(self) -> None:  # noqa: N802
        host = self.headers.get("Host", "")
        origin = self.headers.get("Origin", "")
        if host not in {f"{HOST}:{PORT}", f"localhost:{PORT}"} or origin not in ALLOWED_ORIGINS:
            self._send(403, {"ok": False, "message": "Preflight request is not allowed"})
            return
        self.send_response(204)
        self.send_header("Access-Control-Allow-Origin", origin)
        self.send_header("Vary", "Origin")
        self.send_header("Access-Control-Allow-Methods", "GET, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Content-Type")
        self.send_header("Access-Control-Allow-Private-Network", "true")
        self.send_header("Content-Length", "0")
        self.end_headers()

    def do_POST(self) -> None:  # noqa: N802
        self._send(405, {"ok": False, "message": "Read-only bridge: POST is disabled"})

    def do_PUT(self) -> None:  # noqa: N802
        self._send(405, {"ok": False, "message": "Read-only bridge: PUT is disabled"})

    def do_DELETE(self) -> None:  # noqa: N802
        self._send(405, {"ok": False, "message": "Read-only bridge: DELETE is disabled"})

    def log_message(self, fmt: str, *args: Any) -> None:
        LOG.info("%s - %s", self.address_string(), fmt % args)


def main() -> None:
    logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(message)s")
    connected, message = mt5_status()
    LOG.info("%s. Listening only on http://%s:%s", message, HOST, PORT)
    if not connected:
        LOG.warning("Start MT5 and sign in locally; no credentials are accepted by this bridge.")
    server = HTTPServer((HOST, PORT), Handler)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        LOG.info("Stopping local bridge")
    finally:
        server.server_close()
        mt5.shutdown()


if __name__ == "__main__":
    main()
