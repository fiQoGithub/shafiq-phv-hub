"use strict";
(function(){
let entries=[];
const maxEntries=366;
const status=m=>$("ledger-status").textContent=m;
function calc(d){
 const p=parseDraft(d),v=p.values,c=p.choices;
 const shift=HirerRelief.shift({date:v["shift-date"],from:v["shift-from"],to:v["shift-to"],start:v["shift-start"],end:v["shift-end"],cashOpen:v["cash-open"],cashClose:v["cash-close"]});
 if(shift.minutes<=0)throw Error("Shift duration must be positive.");
 let fuel=null;
 if(c["include-fuel"])fuel=HirerRelief.fuel({first:v["fuel-first"],last:v["fuel-last"],cost:v["fuel-cost"],currency:v["fuel-currency"],payer:v["fuel-payer"],fxMode:v["fx-mode"],actual:v["fx-actual"],rate:v["fx-rate"],rateSource:v["fx-source"],confirmed:true,roundUp:c["fuel-round"],intervals:p.intervals});
 const s=HirerRelief.settlement({rental:v.rent,parking:v.parking,expenses:p.expenses,includeFuel:c["include-fuel"],agreed:v.agreed,agreedDirection:v["agreed-dir"],paid:v.paid,paidDirection:v["paid-dir"]},fuel);
 return {draft:{schema:"shafiq-hirer-relief-draft-v1",...p},date:v["shift-date"],from:v["shift-from"],to:v["shift-to"],start:Number(v["shift-start"]),end:Number(v["shift-end"]),shift,fuel,s,fuelFirst:fuel?Number(v["fuel-first"]):null,fuelLast:fuel?Number(v["fuel-last"]):null};
}
const overlap=(a,b,c,d)=>a<d&&c<b;
function addChecked(list,e){
 if(list.length>=maxEntries)throw Error("Ledger limit reached (366 shifts). Start a new ledger.");
 if(list.length&&list[0].draft.fictional!==e.draft.fictional)throw Error("Do not mix fictional and actual records.");
 for(const x of list){
  if(x.from===e.from||overlap(x.from,x.to,e.from,e.to))throw Error("Duplicate or overlapping shift time. Remove the old record before replacing it.");
  if(overlap(x.start,x.end,e.start,e.end))throw Error("Overlapping shift odometers. Review the vehicle and readings.");
  if(x.fuel&&e.fuel&&overlap(x.fuelFirst,x.fuelLast,e.fuelFirst,e.fuelLast))throw Error("Duplicate or overlapping fuel cycle. Settle each cycle once.");
 }
 return [...list,e].sort((a,b)=>a.from.localeCompare(b.from));
}
function filtered(){const m=val("ledger-month");return entries.filter(e=>!m||e.date.startsWith(m))}
function sums(list){
 const t={km:0,net:0,rental:0,parking:0,fuel:0,extras:0,agreedR:0,agreedH:0,paidR:0,paidH:0,dueR:0,dueH:0,unknown:0,unagreed:0,cycles:0};
 for(const e of list){const s=e.s;t.km+=e.shift.distance;t.net+=s.net;t.rental+=s.rental;t.parking+=s.parking;t.fuel+=s.fuelNet;t.extras+=s.extras;if(e.fuel)t.cycles++;
 if(s.agreed===null)t.unagreed++;else if(s.agreed>=0)t.agreedR+=s.agreed;else t.agreedH-=s.agreed;
 if(s.paid===null)t.unknown++;else if(s.paid>=0)t.paidR+=s.paid;else t.paidH-=s.paid;
 if(s.balance!==null){if(s.balance>=0)t.dueR+=s.balance;else t.dueH-=s.balance;}
 }return t;
}
function summary(list){const t=sums(list);return [entries[0]?.draft.fictional?"FICTIONAL LEDGER — NOT REAL SETTLEMENTS":"PRIVATE WORKING LEDGER — SELF-REPORTED", "Period (shift date): "+(val("ledger-month")||"all recorded shifts"),"Shifts: "+list.length+" | Distance: "+Number(t.km.toFixed(3))+" km | Fuel cycles included: "+t.cycles,"Rental: "+fmt(t.rental)+" | Parking: "+fmt(t.parking),"Fuel reimbursement net: "+dir(t.fuel),"Other costs net: "+dir(t.extras),"Calculated net: "+dir(t.net),"Recorded agreed: Relief → Hirer "+fmt(t.agreedR)+" | Hirer → Relief "+fmt(t.agreedH),"Recorded paid: Relief → Hirer "+fmt(t.paidR)+" | Hirer → Relief "+fmt(t.paidH),"Known balances only: Relief → Hirer "+fmt(t.dueR)+" | Hirer → Relief "+fmt(t.dueH),"Missing agreed amount: "+t.unagreed+" | Missing actual paid: "+t.unknown,"Totals are by shift date, not payment or refill date. Missing amounts excluded from totals."].join("\n")}
function rowText(e){return [e.date+" | "+e.from.slice(11)+" → "+e.to.slice(11),"Distance: "+e.shift.distance+" km","Calculated: "+dir(e.s.net),"Agreed: "+(e.s.agreed===null?"pending":dir(e.s.agreed)),"Paid (self-reported): "+(e.s.paid===null?"unknown":dir(e.s.paid)),"Difference: "+(e.s.balance===null?"pending":dir(e.s.balance)),e.fuel?"Fuel cycle included: "+e.fuelFirst+"–"+e.fuelLast+" km":"No fuel cycle included"].join("\n")}
function renderLedger(){const list=filtered();$("ledger-total").textContent=entries.length?summary(list):"No shifts in ledger. Add the current shift or reopen a saved ledger.";const box=$("ledger-list");box.replaceChildren();for(const e of list){const item=document.createElement("article");item.className="ledger-item";const text=document.createElement("p");text.textContent=rowText(e);item.append(text);const actions=document.createElement("div");actions.className="actions";const open=document.createElement("button");open.type="button";open.className="secondary";open.textContent="Open shift as draft";open.addEventListener("click",()=>{if(!window.confirm("Replace current shift entries with this snapshot? Ledger remains unchanged."))return;clearEntries();const p=e.draft;for(const [id,v] of Object.entries(p.values))setValue(id,v);for(const [id,v] of Object.entries(p.choices))$(id).checked=v;fillRows("intervals",p.intervals,interval);fillRows("expenses",p.expenses,expense);if(!p.intervals.length)interval();for(const id of reviewIds)$(id).checked=false;$("fx").hidden=val("fuel-currency")!=="MYR";if(p.fictional)markDemo();status("Shift reopened as a draft. Review confirmations again; existing ledger snapshot is unchanged.");});const remove=document.createElement("button");remove.type="button";remove.className="secondary";remove.textContent="Remove snapshot";remove.addEventListener("click",()=>{if(!window.confirm("Remove this snapshot from the ledger? Download a backup first."))return;entries=entries.filter(x=>x!==e);renderLedger();status("Snapshot removed. Download the updated ledger.");});actions.append(open,remove);item.append(actions);box.append(item)}$("ledger-save").disabled=!entries.length;$("ledger-clear").disabled=!entries.length;$("ledger-report").disabled=!list.length;}
$("ledger-add").addEventListener("click",()=>{try{getShift();getSettlement();const e=calc(draft());entries=addChecked(entries,e);$("ledger-month").value="";renderLedger();status("Shift added. Download your ledger to keep this record.")}catch(e){status("Not added: "+e.message)}});
$("ledger-month").addEventListener("change",renderLedger);
$("ledger-save").addEventListener("click",()=>{downloadLocal(JSON.stringify({schema:"shafiq-hirer-relief-ledger-v1",entries:entries.map(e=>e.draft)},null,2),"application/json",entries[0].draft.fictional?"hirer-relief-FICTIONAL-ledger.json":"hirer-relief-ledger.json");status("Ledger download requested. Keep the file private.")});
$("ledger-report").addEventListener("click",()=>{const list=filtered();downloadLocal(summary(list)+"\n\n"+list.map(rowText).join("\n\n"),"text/plain;charset=utf-8",entries[0].draft.fictional?"hirer-relief-FICTIONAL-period.txt":"hirer-relief-period-summary.txt");status("Period summary download requested.")});
$("ledger-clear").addEventListener("click",()=>{if(!window.confirm("Clear all ledger snapshots? Download a backup first."))return;entries=[];renderLedger();status("Ledger cleared.")});
$("ledger-open").addEventListener("change",async()=>{const input=$("ledger-open"),file=input.files[0];if(!file)return;try{if(file.size>10000000)throw Error("Ledger exceeds 10 MB.");const raw=JSON.parse(await file.text());if(!object(raw)||raw.schema!=="shafiq-hirer-relief-ledger-v1"||!Array.isArray(raw.entries)||raw.entries.length>maxEntries)throw Error("Unsupported ledger format.");let next=[];for(const d of raw.entries)next=addChecked(next,calc(d));if(!window.confirm("Replace this ledger with the selected file? Download a backup first."))return;entries=next;$("ledger-month").value="";renderLedger();status("Ledger reopened. Calculations reconstructed; entries remain self-reported and unverified.")}catch(e){status("Ledger not opened: "+e.message)}finally{input.value=""}});
renderLedger();
})();
