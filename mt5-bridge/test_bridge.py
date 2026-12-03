"""Offline tests for the local MT5 bridge using a mocked terminal module."""
from __future__ import annotations

import importlib.util
import sys
import types
import unittest
from pathlib import Path
from types import SimpleNamespace

FAKE_MT5 = types.ModuleType("MetaTrader5")
FAKE_MT5.terminal_info = lambda: object()
FAKE_MT5.initialize = lambda: True
FAKE_MT5.symbol_info = lambda symbol: SimpleNamespace(visible=True, digits=5, spread=8)
FAKE_MT5.symbol_select = lambda symbol, visible: True
FAKE_MT5.symbol_info_tick = lambda symbol: SimpleNamespace(
    time_msc=1796300000123, bid=1.08320, ask=1.08328
)
FAKE_MT5.shutdown = lambda: None
sys.modules.setdefault("MetaTrader5", FAKE_MT5)

BRIDGE_PATH = Path(__file__).with_name("bridge.py")
SPEC = importlib.util.spec_from_file_location("luna_mt5_bridge", BRIDGE_PATH)
bridge = importlib.util.module_from_spec(SPEC)
assert SPEC and SPEC.loader
SPEC.loader.exec_module(bridge)


class BridgeTests(unittest.TestCase):
    def test_quote_contains_only_market_fields(self):
        payload = bridge.quote_payload()
        self.assertTrue(payload["ok"])
        self.assertEqual(payload["symbol"], "EURUSD")
        self.assertEqual(payload["bid"], 1.08320)
        self.assertEqual(payload["ask"], 1.08328)
        self.assertEqual(payload["digits"], 5)
        self.assertEqual(payload["tick_time_msc"], 1796300000123)
        self.assertNotIn("login", payload)
        self.assertNotIn("balance", payload)
        self.assertNotIn("equity", payload)

    def test_no_tick_is_reported_as_unavailable(self):
        original = bridge.mt5.symbol_info_tick
        bridge.mt5.symbol_info_tick = lambda symbol: None
        try:
            payload = bridge.quote_payload()
            self.assertFalse(payload["ok"])
            self.assertIn("No valid EURUSD tick", payload["message"])
        finally:
            bridge.mt5.symbol_info_tick = original

    def test_source_has_no_trade_or_account_calls(self):
        source = BRIDGE_PATH.read_text(encoding="utf-8").lower()
        for forbidden in ("order_send", "account_info", "positions_get", "history_deals_get"):
            self.assertNotIn(forbidden, source)


if __name__ == "__main__":
    unittest.main()
