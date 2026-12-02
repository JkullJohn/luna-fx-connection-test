"use strict";
const test=require("node:test");
const assert=require("node:assert/strict");
const {create,summarize,toCsv}=require("../comparison-history.js");
test("creates a valid manual MT5 comparison snapshot in pips",()=>{
 const x=create({publicPrice:1.08423,mt5Bid:1.08420,mt5Ask:1.08424,publicEpoch:100,capturedAt:200});
 assert.equal(Number(x.bidDiffPips.toFixed(1)),0.3);
 assert.equal(Number(x.askDiffPips.toFixed(1)),-0.1);
 assert.equal(Number(x.spreadPips.toFixed(1)),0.4);
 assert.equal(x.position,"Inside MT5 spread");
 assert.equal(x.publicEpoch,100);
});
test("rejects invalid prices and inverted spreads",()=>{
 assert.throws(()=>create({publicPrice:1.1,mt5Bid:1.2,mt5Ask:1.1}),TypeError);
 assert.throws(()=>create({publicPrice:0,mt5Bid:1.1,mt5Ask:1.2}),TypeError);
});
test("summarizes average absolute differences, signed differences and spread",()=>{
 const s=summarize([{bidDiffPips:1,askDiffPips:-1,spreadPips:0.4},{bidDiffPips:-3,askDiffPips:1,spreadPips:0.6}]);
 assert.equal(s.count,2);
 assert.equal(s.avgAbsBidDiffPips,2);
 assert.equal(s.avgAbsAskDiffPips,1);
 assert.equal(s.maxAbsDiffPips,3);
 assert.equal(s.avgSpreadPips,0.5);
 assert.equal(s.avgBidDiffPips,-1);
 assert.equal(s.avgAskDiffPips,0);
});
test("exports a CSV with headings and snapshot rows",()=>{
 const csv=toCsv([create({publicPrice:1.1,mt5Bid:1.0999,mt5Ask:1.1001,capturedAt:200,publicEpoch:100})]);
 assert.match(csv,/captured_at_wat/);
 assert.match(csv,/1\.1/);
});