"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { validateQuote } = require("../mt5-bridge-validation.js");

test("accepts a valid EURUSD Bid/Ask quote", () => {
  const result = validateQuote({symbol:"EURUSD",bid:1.0832,ask:1.0833,time_msc:1796300000123});
  assert.equal(result.ok,true);
  assert.deepEqual(result.value,{symbol:"EURUSD",bid:1.0832,ask:1.0833,time_msc:1796300000123});
});
test("rejects symbols other than EURUSD", () => {
  assert.equal(validateQuote({symbol:"GBPUSD",bid:1.2,ask:1.2001,time_msc:1796300000123}).ok,false);
});
test("rejects invalid prices and inverted spreads", () => {
  assert.equal(validateQuote({symbol:"EURUSD",bid:0,ask:1,time_msc:1796300000123}).ok,false);
  assert.equal(validateQuote({symbol:"EURUSD",bid:1.1,ask:1.09,time_msc:1796300000123}).ok,false);
  assert.equal(validateQuote({symbol:"EURUSD",bid:"bad",ask:1.09,time_msc:1796300000123}).ok,false);
});
test("rejects missing or unsafe MT5 timestamps", () => {
  assert.equal(validateQuote({symbol:"EURUSD",bid:1.1,ask:1.1001,time_msc:0}).ok,false);
  assert.equal(validateQuote({symbol:"EURUSD",bid:1.1,ask:1.1001,time_msc:1.5}).ok,false);
});
