const assert=require("node:assert/strict"),e=require("./hirer-relief-engine.js");
const x={first:"100000",last:"100400",cost:"80",currency:"SGD",payer:"H",confirmed:true,roundUp:false,intervals:[{driver:"H",start:"100000",end:"100050"},{driver:"R",start:"100050",end:"100250"},{driver:"H",start:"100250",end:"100400"}]};
let f=e.fuel(x);assert.equal(f.relief,4000);assert.equal(f.hirer,4000);assert.equal(f.distance,400);assert.equal(f.payable,4000);
assert.equal(e.fuel({...x,payer:"R"}).payable,-4000);
assert.equal(e.fuel({...x,currency:"MYR",cost:"240",fxMode:"rate",rate:"3",rateSource:"fictional agreed rate"}).total,8000);
assert.equal(e.fuel({...x,currency:"MYR",cost:"240",fxMode:"actual",actual:"72.12"}).total,7212);
assert.throws(()=>e.fuel({...x,confirmed:false}));assert.throws(()=>e.fuel({...x,last:"99999"}));assert.throws(()=>e.fuel({...x,intervals:x.intervals.slice(1)}));assert.throws(()=>e.fuel({...x,intervals:x.intervals.slice(0,2)}));assert.throws(()=>e.fuel({...x,intervals:[x.intervals[0],{...x.intervals[1],start:"100040"},x.intervals[2]]}));assert.throws(()=>e.fuel({...x,currency:"MYR",fxMode:"rate",rate:"0",rateSource:"sample"}));assert.throws(()=>e.fuel({...x,currency:"MYR",fxMode:"rate",rate:"3"}));
const y=e.fuel({...x,cost:"79.01",roundUp:true});assert.equal(y.relief,3951);assert.equal(y.hirer+y.relief,7901);assert.equal(y.payable,4000);
const s=e.settlement({rental:"45",parking:"3",includeFuel:true,expenses:[{category:"Car wash",amount:"12",percent:"50",payer:"R"}],agreed:"82",agreedDirection:"R",paid:"80",paidDirection:"R"},f);assert.equal(s.net,8200);assert.equal(s.balance,200);
assert.throws(()=>e.settlement({rental:"",parking:"0"}));assert.throws(()=>e.settlement({rental:"0",parking:"0",includeFuel:true},null));assert.throws(()=>e.settlement({rental:"0",parking:"0",expenses:[{category:"Toll",amount:"10",percent:"101",payer:"H"}]}));
assert.equal(e.shift({date:"2026-12-14",from:"2026-12-14T07:00",to:"2026-12-14T19:00",start:"120000",end:"120180"}).distance,180);
assert.throws(()=>e.shift({date:"2026-12-14",from:"2026-12-14T07:00",to:"2026-12-14T06:00",start:"120000",end:"120180"}));console.log("PASS: fuel allocation, gaps/overlaps, FX, rounding, both payers, settlement and shift validation.");

assert.throws(()=>e.shift({date:"2026-01-15",from:"2026-01-15T07:00",to:"2026-01-15T19:00",start:"100050",end:"100250",cashOpen:"-1"}));assert.throws(()=>e.fuel({...x,cost:"0",currency:"MYR",fxMode:"actual",actual:"80"}));
