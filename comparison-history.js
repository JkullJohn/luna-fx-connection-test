"use strict";
(function(root,factory){
 const api=factory();
 if(typeof module!=="undefined"&&module.exports)module.exports=api;
 else root.LunaComparison=api;
})(typeof globalThis!=="undefined"?globalThis:this,function(){
 const PIP=0.0001;
 function create(input){
  const p=input&&Number(input.publicPrice),bid=input&&Number(input.mt5Bid),ask=input&&Number(input.mt5Ask);
  if(!Number.isFinite(p)||p<=0||!Number.isFinite(bid)||bid<=0||!Number.isFinite(ask)||ask<bid||ask<=0)throw new TypeError("Valid positive prices and Ask >= Bid are required");
  const bidDiffPips=(p-bid)/PIP,askDiffPips=(p-ask)/PIP;
  return {capturedAt:Number(input.capturedAt)||Date.now(),publicEpoch:Number(input.publicEpoch)||null,publicPrice:p,mt5Bid:bid,mt5Ask:ask,spreadPips:(ask-bid)/PIP,bidDiffPips:bidDiffPips,askDiffPips:askDiffPips,position:p<bid?"Below Bid":p>ask?"Above Ask":"Inside MT5 spread"};
 }
 function summarize(samples){
  const rows=Array.isArray(samples)?samples:[];
  if(!rows.length)return {count:0,avgAbsBidDiffPips:0,avgAbsAskDiffPips:0,maxAbsDiffPips:0,avgSpreadPips:0,avgBidDiffPips:0,avgAskDiffPips:0};
  const sum=key=>rows.reduce((n,x)=>n+Number(x[key]||0),0)/rows.length;
  return {count:rows.length,avgAbsBidDiffPips:rows.reduce((n,x)=>n+Math.abs(Number(x.bidDiffPips||0)),0)/rows.length,avgAbsAskDiffPips:rows.reduce((n,x)=>n+Math.abs(Number(x.askDiffPips||0)),0)/rows.length,maxAbsDiffPips:Math.max(...rows.map(x=>Math.max(Math.abs(Number(x.bidDiffPips||0)),Math.abs(Number(x.askDiffPips||0))))),avgSpreadPips:sum("spreadPips"),avgBidDiffPips:sum("bidDiffPips"),avgAskDiffPips:sum("askDiffPips")};
 }
 function toCsv(samples){
  const header=["captured_at_wat","captured_at_utc","public_tick_epoch","public_price","mt5_bid","mt5_ask","mt5_spread_pips","public_vs_bid_pips","public_vs_ask_pips","public_price_position","capture_mode","mt5_tick_epoch","timestamp_delta_ms"];
  const esc=v=>String(v==null?"":v).replace(/"/g,'""').replace(/^.*$/,s=>'"'+s+'"');
  const lines=[header.map(esc).join(",")];
  (Array.isArray(samples)?samples:[]).forEach(x=>{
   const d=new Date(Number(x.capturedAt));
   lines.push([d.toLocaleString("en-GB",{timeZone:"Africa/Lagos",hour12:false}),d.toISOString(),x.publicEpoch,x.publicPrice,x.mt5Bid,x.mt5Ask,x.spreadPips,x.bidDiffPips,x.askDiffPips,x.position,x.captureMode||"manual",x.mt5TickEpoch||"",x.timestampDeltaMs||""].map(esc).join(","));
  });
  return lines.join("\n");
 }
 return {create:create,summarize:summarize,toCsv:toCsv};
});