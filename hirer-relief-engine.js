"use strict";
(function(root){
const fail=m=>{throw Error(m)};
function number(v,label,max=10000000,places=2){const s=String(v??"").trim();if(!new RegExp("^\\d+(?:\\.\\d{1,"+places+"})?$").test(s))fail(label+": enter a valid non-negative number");const n=Number(s);if(!Number.isFinite(n)||n>max)fail(label+": value out of range");return n}
const money=(v,l)=>Math.round(number(v,l,100000)*100);
const km=(v,l)=>Math.round(number(v,l,10000000,3)*1000);
const role=(v,l)=>{if(!["H","R"].includes(v))fail(l+": choose the payer/driver");return v};
function fuel(x){
 const first=km(x.first,"Previous pump odometer"),last=km(x.last,"Current pump odometer");if(last<=first)fail("Current pump odometer must exceed previous pump odometer.");
 if(x.confirmed!==true)fail("Confirm comparable fills, no intermediate refill and complete driver intervals.");
 if(!Array.isArray(x.intervals)||!x.intervals.length)fail("Enter every driving interval.");
 let cursor=first,relief=0;
 for(let i=0;i<x.intervals.length;i++){const t=x.intervals[i],p="Interval "+(i+1),a=km(t.start,p+" start"),b=km(t.end,p+" end");role(t.driver,p);if(a!==cursor)fail(p+": gap, overlap or incorrect sequence.");if(b<=a||b>last)fail(p+": invalid end reading.");if(t.driver==="R")relief+=b-a;cursor=b;}
 if(cursor!==last)fail("Intervals must end at the current pump odometer.");
 const original=money(x.cost,"Eligible fuel receipt");let total=original;
 if(x.currency==="MYR"){if(x.fxMode==="actual")total=money(x.actual,"Actual eligible SGD debit");else if(x.fxMode==="rate"){const rate=number(x.rate,"Agreed MYR per SGD",1000,6);if(rate<=0)fail("Exchange rate must be positive.");if(!String(x.rateSource||"").trim())fail("Record the exchange-rate source/date.");total=Math.round(original/rate);}else fail("Choose the SGD conversion method.");if(original>0&&total===0)fail("Converted amount must be positive.");if(original===0&&total!==0)fail("A zero receipt cannot have a positive converted amount.");}
 else if(x.currency!=="SGD")fail("Choose receipt currency.");
 const payer=role(x.payer,"Fuel payer"),r=Math.round(total*relief/(last-first)),h=total-r;
 const exact=payer==="H"?r:-h;const payable=x.roundUp===true?(exact>=0?Math.ceil(exact/100)*100:-Math.ceil(-exact/100)*100):exact;
 return {distance:(last-first)/1000,reliefKm:relief/1000,hirerKm:(last-first-relief)/1000,total,relief:r,hirer:h,exact,payable,rounding:payable-exact,original,currency:x.currency,payer};
}
function settlement(x,f){
 const rental=money(x.rental,"Rental"),parking=money(x.parking,"Agreed parking charge");let extras=0;
 const costs=(x.expenses||[]).map((t,i)=>{const p="Expense "+(i+1),a=money(t.amount,p+" amount"),pct=number(t.percent,p+" relief share %",100),who=role(t.payer,p);if(!["Toll","ERP","Parking","Car wash","Other agreed cost"].includes(t.category))fail(p+": select category");const r=Math.round(a*pct/100),net=who==="H"?r:-(a-r);extras+=net;return {category:t.category,amount:a,relief:r,net};});
 if(x.includeFuel&&!f)fail("Calculate a complete fuel cycle before including it.");
 const fuelNet=x.includeFuel?f.payable:0,net=rental+parking+extras+fuelNet;
 const agreed=String(x.agreed??"").trim()===""?null:(role(x.agreedDirection,"Agreed payment direction")==="R"?1:-1)*money(x.agreed,"Agreed payment amount");
 const paid=String(x.paid??"").trim()===""?null:(role(x.paidDirection,"Actual payment direction")==="R"?1:-1)*money(x.paid,"Actual payment amount");
 return {rental,parking,costs,extras,fuelNet,net,agreed,paid,balance:agreed===null||paid===null?null:agreed-paid};
}
function shift(x){const a=km(x.start,"Collection odometer"),b=km(x.end,"Return odometer");if(b<a)fail("Return odometer cannot be lower than collection.");if(!x.date||!x.from||!x.to)fail("Enter shift date and actual collection/return times.");const from=Date.parse(x.from),to=Date.parse(x.to);if(!Number.isFinite(from)||!Number.isFinite(to)||to<from)fail("Check collection and return date/time.");if(x.from.slice(0,10)!==x.date)fail("Shift date must match collection date.");const cashOpen=String(x.cashOpen??"").trim()===""?null:money(x.cashOpen,"Opening CashCard balance");const cashClose=String(x.cashClose??"").trim()===""?null:money(x.cashClose,"Closing CashCard balance");return {distance:(b-a)/1000,minutes:Math.round((to-from)/60000),cashOpen,cashClose}}
const api={fuel,settlement,shift};if(typeof module!=="undefined"&&module.exports)module.exports=api;else root.HirerRelief=api;
})(typeof globalThis!=="undefined"?globalThis:this);
