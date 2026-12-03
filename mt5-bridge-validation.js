"use strict";
function validateQuote(input) {
  if (!input || typeof input !== "object" || Array.isArray(input)) return { ok:false, error:"A JSON quote object is required." };
  const symbol = String(input.symbol || "").trim().toUpperCase();
  const bid = Number(input.bid);
  const ask = Number(input.ask);
  const timeMsc = Number(input.time_msc);
  if (symbol !== "EURUSD") return { ok:false, error:"Only the EURUSD symbol is accepted." };
  if (!Number.isFinite(bid) || bid <= 0 || !Number.isFinite(ask) || ask <= 0 || ask < bid) return { ok:false, error:"Bid and Ask must be positive numbers, with Ask greater than or equal to Bid." };
  if (!Number.isSafeInteger(timeMsc) || timeMsc <= 0) return { ok:false, error:"A valid MT5 millisecond quote timestamp is required." };
  return { ok:true, value:{ symbol, bid, ask, time_msc:timeMsc } };
}
module.exports = { validateQuote };
