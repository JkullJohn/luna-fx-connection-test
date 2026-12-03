//+------------------------------------------------------------------+
//| LunaReadOnlyBridge.mq5                                           |
//| Publishes EURUSD Bid/Ask only. No trading or account operations. |
//+------------------------------------------------------------------+
#property copyright "LUNA FX Intelligence"
#property version   "1.00"
#property strict

input string InpBridgeURL = "https://gilded-kelpie-ec57e5.netlify.app/.netlify/functions/mt5-quote";
input string InpPairingToken = "";
input string InpSymbol = "EURUSD";
input int    InpPublishIntervalSeconds = 2;
input int    InpRequestTimeoutMs = 5000;

ulong g_lastSentTimeMsc = 0;
ulong g_lastAttemptMs = 0;

int OnInit()
{
   if(StringLen(InpPairingToken) < 32)
   {
      Print("LUNA bridge: pairing token must be at least 32 characters.");
      return(INIT_PARAMETERS_INCORRECT);
   }
   if(InpPublishIntervalSeconds < 1 || InpPublishIntervalSeconds > 30)
   {
      Print("LUNA bridge: publish interval must be between 1 and 30 seconds.");
      return(INIT_PARAMETERS_INCORRECT);
   }
   if(!SymbolSelect(InpSymbol, true))
   {
      Print("LUNA bridge: could not select symbol ", InpSymbol);
      return(INIT_FAILED);
   }
   EventSetTimer(1);
   Print("LUNA read-only bridge started for ", InpSymbol,
         ". It sends Bid/Ask only; it cannot place or modify trades.");
   Print("If WebRequest is blocked, add the bridge site URL under Tools > Options > Expert Advisors > Allow WebRequest.");
   return(INIT_SUCCEEDED);
}

void OnDeinit(const int reason)
{
   EventKillTimer();
   Print("LUNA read-only bridge stopped.");
}

void OnTimer()
{
   MqlTick tick;
   if(!SymbolInfoTick(InpSymbol, tick))
      return;
   if(tick.time_msc <= 0 || tick.time_msc == g_lastSentTimeMsc)
      return;

   ulong nowMs = GetTickCount64();
   ulong intervalMs = (ulong)InpPublishIntervalSeconds * 1000;
   if(g_lastAttemptMs > 0 && nowMs - g_lastAttemptMs < intervalMs)
      return;
   g_lastAttemptMs = nowMs;

   string payload = StringFormat(
      "{\"symbol\":\"EURUSD\",\"bid\":%.10f,\"ask\":%.10f,\"time_msc\":%I64d}",
      tick.bid, tick.ask, tick.time_msc
   );
   char postData[];
   int copied = StringToCharArray(payload, postData, 0, WHOLE_ARRAY, CP_UTF8);
   if(copied > 0)
      ArrayResize(postData, copied - 1);

   char result[];
   string responseHeaders;
   string headers = "Content-Type: application/json\r\nAuthorization: Bearer " + InpPairingToken + "\r\n";
   ResetLastError();
   int status = WebRequest("POST", InpBridgeURL, headers, InpRequestTimeoutMs,
                           postData, result, responseHeaders);
   if(status == 200)
   {
      g_lastSentTimeMsc = tick.time_msc;
      Print("LUNA bridge: EURUSD quote published. Bid=", DoubleToString(tick.bid, 5),
            " Ask=", DoubleToString(tick.ask, 5));
   }
   else if(status == -1)
   {
      Print("LUNA bridge WebRequest failed. Error ", GetLastError(),
            ". Check the allowed URL and internet connection.");
   }
   else
   {
      Print("LUNA bridge server returned HTTP ", status,
            ". Check the private token and Netlify function configuration.");
   }
}
//+------------------------------------------------------------------+
