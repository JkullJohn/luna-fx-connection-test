# LUNA FX Intelligence

A read-only EURUSD market-analysis dashboard using Deriv's public market-data feed.

## Dashboard features

- Live EURUSD public tick and recent candlestick history
- EMA 20/50 and RSI 14 indicators
- Swing-confirmed support and resistance, higher highs/lows and lower highs/lows
- Close-confirmed Break of Structure (BOS) and Change of Character (CHoCH)
- Market-structure context across M1, M5, M15 and H1
- Manual MT5 Bid/Ask snapshot comparison
- Feed connection diagnostics

## Support and resistance interpretation

Support and resistance zones are grouped from confirmed swing highs and lows in recent candles. The dashboard reports how many historical touches contribute to each zone and how far the zone is from the latest close. The strength label is descriptive of those historical touches; it is not a probability, forecast, or trade signal.

## Timestamp conventions

Deriv tick timestamps are Unix epoch values and are treated as UTC. The dashboard displays each incoming tick in both:

- **Lagos local time (WAT, Africa/Lagos)**
- **UTC**

The feed diagnostics also show the browser's Lagos clock and the age of the latest tick relative to the device clock. A negative age is surfaced as a possible device-clock offset; check the device's automatic date, time and time-zone settings before interpreting that warning as a feed issue.

## Safety

This dashboard is informational and read-only. It does not request an MT5 login, password, API token or account access, and it cannot place trades or access trading funds. Public-feed quotes may differ from MT5 because of feed source, spread and timing.


## Optional live MT5 bridge (read-only)

The optional Windows Expert Advisor in `mt5/LunaReadOnlyBridge.mq5` publishes only the EURUSD Bid, Ask and MT5 quote timestamp to the site's authenticated Netlify Function. It contains no order, position, balance, deposit or account-login operations. It does not need your MT5 password or account number.

### Deployment prerequisite

1. Deploy the bridge feature to the Netlify site.
2. In Netlify, open **Project configuration → Environment variables** and create `LUNA_BRIDGE_TOKEN` with a private random value of at least 32 characters (64 hexadecimal characters is recommended). Do not commit this value or send it in chat.
3. Ensure the variable is available to **Functions** and trigger a new production deploy so the function receives it.
4. The dashboard's bridge panel and the MT5 EA must be configured with that same token. The browser keeps its token in session storage only; the EA token is entered privately in the local MT5 EA properties.

### MT5 setup

1. Open MetaEditor from the Deriv MT5 desktop terminal.
2. Create a new Expert Advisor named `LunaReadOnlyBridge`, paste the source from `mt5/LunaReadOnlyBridge.mq5`, and compile it.
3. In MT5, open **Tools → Options → Expert Advisors** and add the site origin `https://gilded-kelpie-ec57e5.netlify.app` to **Allow WebRequest for listed URL**.
4. Attach the EA to an EURUSD chart. Enter the pairing token in the EA's `InpPairingToken` input. Leave Algo Trading disabled; this EA does not require trade permissions.
5. Open the LUNA FX dashboard, enter the same token in the **Live MT5 bridge** panel, and connect.

The function accepts only authenticated EURUSD quotes, validates positive Bid/Ask values, and stores the latest quote in a site-wide Netlify Blobs store. The dashboard pairs fresh MT5 and public-feed updates only when both have arrived recently. If either feed is stale, it does not create a comparison sample.

### Important limitations

- The Windows computer and MT5 terminal must remain running for live collection.
- The MT5 EA sends no quote when the symbol has no new tick.
- Public Deriv API and Deriv MT5 prices can legitimately differ; simultaneous samples measure the difference but do not guarantee feed parity.
- Rotate the token in Netlify and both clients if it is exposed. Never put it in source control, screenshots, or chat.
- This bridge is read-only by design. Do not add trading functions to this EA.
