"use strict";
(function(){
const out=$("collection-result");
function collection(){
 const date=val("shift-date"),from=val("shift-from"),odo=val("shift-start"),cash=val("cash-open");
 if(!date||!from||from.slice(0,10)!==date||!Number.isFinite(Date.parse(from)))throw Error("Enter the actual collection date and time; shift date must match.");
 if(!/^\d+(\.\d{1,3})?$/.test(odo)||Number(odo)>10000000)throw Error("Enter a valid collection odometer.");
 if(cash!=="")validMoney(cash,"Opening CashCard balance");
 return [demoMode?"FICTIONAL EXAMPLE — NOT A REAL HANDOVER":"SHAFIQ HIRER–RELIEF · COLLECTION NOTE","Shift date: "+date,"Collection: "+from.replace("T"," "),"Opening odometer: "+Number(odo)+" km","Opening CashCard: "+(cash===""?"not recorded":"S$"+Number(cash).toFixed(2)),"Collection evidence: "+(checked("opening")?"self-reported":"not confirmed"),"Any observed issues reported: "+(checked("issues")?"self-reported":"not confirmed"),"Return readings, fuel and settlement pending. Review with your counterpart."].join("\n");
}
function resetNote(){out.textContent="";$("collection-copy").disabled=true;$("collection-save").disabled=true}
$("collection-note").addEventListener("click",()=>{try{out.textContent=collection();$("collection-copy").disabled=false;$("collection-save").disabled=false}catch(e){resetNote();out.textContent="PENDING — "+e.message}});
$("collection-copy").addEventListener("click",async()=>{try{const text=collection();await navigator.clipboard.writeText(text);$("daily-status").textContent="Collection note copied."}catch(e){$("daily-status").textContent="Copy unavailable. Use Download collection note."}});
$("collection-save").addEventListener("click",()=>{try{downloadLocal(collection(),"text/plain;charset=utf-8",demoMode?"hirer-relief-FICTIONAL-collection.txt":"hirer-relief-collection.txt")}catch(e){resetNote();out.textContent="PENDING — "+e.message}});
document.addEventListener("input",e=>{if(e.target.closest("#handover"))resetNote()});
document.addEventListener("change",e=>{if(e.target.closest("#handover"))resetNote()});
for(const id of ["clear-all","full-demo","sample","open-draft","ledger-open","ledger-list"])$(id).addEventListener(id==="open-draft"||id==="ledger-open"?"change":"click",resetNote);
$("next-shift").addEventListener("click",()=>{
 if(!window.confirm("Start a new shift? Download any unfinished draft or ledger first. This clears current shift, fuel and settlement entries; your working arrangement and ledger snapshots are retained. Confirm?"))return;
 const previousDemo=demoMode,termsValues=Object.fromEntries(termIds.map(id=>[id,val(id)]));
 clearEntries();for(const [id,v] of Object.entries(termsValues))setValue(id,v);
 if(previousDemo)markDemo();
 resetNote();$("daily-status").textContent="New shift ready. Working arrangement retained; review it again before applying terms. Existing ledger snapshots are unchanged. No previous payment or fuel amount carried forward.";
});
})();
