# LUNA FX local MT5 bridge (read-only)

This Windows-side helper lets the LUNA FX dashboard read the current EURUSD quote
from the already-running MetaTrader 5 desktop terminal. It is intentionally a
local quote bridge, not a trading robot.

## Safety properties

- Binds only to `127.0.0.1:8765`; it is not exposed to the LAN or internet.
- Reads only `symbol_info` and `symbol_info_tick` for `EURUSD`.
- Does not call `account_info`, read account balances, or access credentials.
- Contains no order, position, deal, or trade-execution calls.
- Rejects browser origins other than the LUNA FX production site and local
  development origins listed in `bridge.py`.
- Rejects POST, PUT and DELETE requests.

## Windows setup

1. Keep the Deriv MT5 desktop terminal open and signed in locally. Confirm
   EURUSD appears in Market Watch and its Bid/Ask values are moving.
2. Install Python 3.10 or later for Windows if it is not already installed.
3. Open Command Prompt in this folder and run:

   ```powershell
   py -m pip install -r requirements.txt
   py bridge.py
   ```

4. Leave that Command Prompt window open while using the dashboard. The bridge
   listens only on this computer at `http://127.0.0.1:8765`.
5. Check its status at `http://127.0.0.1:8765/health` from the same computer.
   The dashboard will use `/quote` to read Bid, Ask and the MT5 tick timestamp.

No MT5 password, investor password, API token, or account number should be
entered into this helper or sent to anyone. The helper attaches to the terminal
session already open on the computer.

## Important limitations

- The dashboard and this bridge must run on the same Windows computer. A
  dashboard opened on a phone cannot read a bridge running on the PC.
- The dashboard includes a local-bridge panel and automatic comparison sampler,
  but they remain unverified until tested on the user's Windows computer.
- The browser must permit the production site's secure page to reach loopback
  HTTP. Browser private-network preflight is handled, but browser policy and
  local firewall behavior still need an end-to-end test.
- If the terminal is closed, disconnected, or EURUSD has no fresh tick, the
  bridge reports that state rather than inventing a quote.

## API

- `GET /health` — terminal connection state only.
- `GET /quote` — EURUSD Bid, Ask, digits, tick timestamp in milliseconds,
  and spread points.
- All other paths return 404. Mutating HTTP methods return 405.

This is informational market-data access only. It does not place trades or
recommend trades.
