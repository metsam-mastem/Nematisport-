"use client";
import {useState} from "react";
type Kind="request"|"inquiry"|"production";
type Props={kind:Kind;recordId:string;itemId?:string;currentStatus:string;options:string[];disabledReason?:string};
const labels:Record<string,string>={pending:"در انتظار بررسی",accepted:"پذیرفته‌شده",rejected:"ردشده",in_review:"در حال بررسی",quoted:"پیشنهاد قیمت ارسال شد",completed:"تکمیل‌شده",queued:"در صف تولید",in_production:"در حال تولید",quality_check:"کنترل کیفیت",ready:"آماده ارسال",dispatched:"ارسال‌شده"};
const errors:Record<string,string>={forbidden:"دسترسی به این قلمرو مجاز نیست.",forbidden_scope:"این ردیف خارج از قلمرو شماست.",invalid_review_transition:"این درخواست قبلاً تعیین تکلیف شده است.",invalid_inquiry_transition:"تغییر وضعیت استعلام مجاز نیست.",invalid_production_transition:"ترتیب مراحل تولید رعایت نشده است.",order_not_paid:"تا تأیید پرداخت، شروع تولید مجاز نیست.",invalid_origin:"مبدأ درخواست معتبر نیست.",order_not_paid:"تا تأیید پرداخت، شروع تولید مجاز نیست.",invalid_manager_note:"یادداشت مدیر معتبر نیست."};
export default function ManagerWorkflowControl({kind,recordId,itemId,currentStatus,options,disabledReason}:Props){
 const [status,setStatus]=useState(options[0]??""),[note,setNote]=useState(""),[busy,setBusy]=useState(false),[message,setMessage]=useState("");
 async function submit(){
  if(!status||!options.includes(status))return;
  setBusy(true);setMessage("");
  let endpoint="";
  if(kind==="request")endpoint="/api/manager/requests/"+recordId+"/items/"+itemId+"/review";
  else if(kind==="inquiry")endpoint="/api/manager/inquiries/"+recordId+"/status";
  else endpoint="/api/manager/orders/"+recordId+"/items/"+itemId+"/production";
  try{
   const response=await fetch(endpoint,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({status,note:note.trim()||undefined})});
   const data=await response.json();
   if(!response.ok){setMessage(errors[data.error]??"تغییر وضعیت انجام نشد.");return;}
   setMessage("وضعیت با موفقیت ثبت شد.");window.location.reload();
  }catch{setMessage("ارتباط با سامانه برقرار نشد.");}
  finally{setBusy(false);}
 }
 if(disabledReason)return <p className="mt-2 text-[11px] text-amber-200">{disabledReason}</p>;
 if(!options.length)return <p className="mt-2 text-[11px] text-neutral-500">وضعیت نهایی: {labels[currentStatus]??currentStatus}</p>;
 return <div className="mt-3 flex flex-wrap items-center gap-2">
  <select value={status} onChange={e=>setStatus(e.target.value)} aria-label="وضعیت بعدی" className="rounded-lg border border-white/15 bg-neutral-900 px-2 py-2 text-xs text-white">{options.map(x=><option key={x} value={x}>{labels[x]??x}</option>)}</select>
  <input value={note} onChange={e=>setNote(e.target.value)} maxLength={1000} placeholder="یادداشت داخلی (اختیاری)" className="min-w-36 rounded-lg border border-white/15 bg-neutral-900 px-2 py-2 text-xs text-white"/>
  <button type="button" onClick={submit} disabled={busy||!status} className="rounded-lg bg-cyan-300 px-3 py-2 text-xs font-semibold text-neutral-950 disabled:opacity-40">{busy?"در حال ثبت…":"ثبت تغییر"}</button>
  {message&&<span role="status" className="text-[11px] text-neutral-300">{message}</span>}
 </div>;
}
