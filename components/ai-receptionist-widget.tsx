"use client";
import {FormEvent,useState} from "react";
import {Bot,MessageCircle,Send,Ticket,X} from "lucide-react";
type Message={role:"visitor"|"assistant";content:string};
export default function AiReceptionistWidget(){
 const [open,setOpen]=useState(false),[consent,setConsent]=useState(false),[conversationId,setConversationId]=useState<string|null>(null);
 const [messages,setMessages]=useState<Message[]>([{role:"assistant",content:"سلام. من دستیار تخصصی نعمتی اسپرت هستم. برای پوشاک ورزشی و رزمی، تولید سفارشی، خدمات چاپ، سفارش عمده و پیگیری درخواست‌ها راهنمایی‌ات می‌کنم. چه نیازی داری؟"}]);
 const [draft,setDraft]=useState(""),[busy,setBusy]=useState(false),[error,setError]=useState(""),[ticketOpen,setTicketOpen]=useState(false),[ticketResult,setTicketResult]=useState("");
 const [ticket,setTicket]=useState({customerName:"",contact:"",subject:"",description:"",category:"general"});\n const [enquiryOpen,setEnquiryOpen]=useState(false);\n const [enquiry,setEnquiry]=useState({name:"",phone:"",email:"",type:"apparel_custom",quantity:"1",details:""});
 async function sendMessage(event:FormEvent){
  event.preventDefault();const message=draft.trim();if(!message||busy)return;
  if(!consent){setError("برای ذخیره مکالمه و ادامه گفت‌وگو، ابتدا رضایت خود را تأیید کن.");return;}
  setBusy(true);setError("");setDraft("");setMessages(items=>[...items,{role:"visitor",content:message}]);
  try{
   const response=await fetch("/api/ai-receptionist/chat",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({message,conversationId,consent:!conversationId,language:"fa"})});
   const data=await response.json();if(data.conversationId)setConversationId(data.conversationId);
   if(!response.ok)throw new Error(data.error??"service_unavailable");
   setMessages(items=>[...items,{role:"assistant",content:data.reply}]);
  }catch(error){
   const code=error instanceof Error?error.message:"error";
   setError(code==="ai_provider_not_configured"||code==="ai_receptionist_not_configured"?"سرویس مدل هوشمند هنوز پیکربندی نشده است. می‌توانی درخواستت را به‌صورت تیکت برای مدیریت ارسال کنی.":"ارتباط با دستیار برقرار نشد. می‌توانی درخواستت را به‌صورت تیکت ارسال کنی.");
  }finally{setBusy(false);}
 }
 async function submitTicket(event:FormEvent){
  event.preventDefault();if(!consent){setError("برای ثبت تیکت باید رضایت خود را تأیید کنی.");return;}
  setBusy(true);setError("");setTicketResult("");
  try{
   const response=await fetch("/api/ai-receptionist/tickets",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({...ticket,conversationId,consent:true,priority:"normal"})});
   const data=await response.json();if(!response.ok)throw new Error(data.error??"ticket_failed");
   setTicketResult("تیکت "+data.ticketNumber+" ثبت شد. مدیریت درخواست را بررسی می‌کند.");
   setTicket({customerName:"",contact:"",subject:"",description:"",category:"general"});
  }catch{setError("ثبت تیکت انجام نشد. اطلاعات را بررسی و دوباره تلاش کن.");}finally{setBusy(false);}
 }
 async function submitEnquiry(event:FormEvent){
  event.preventDefault();if(!consent){setError("برای ثبت درخواست باید رضایت خود را تأیید کنی.");return;}
  setBusy(true);setError("");setTicketResult("");
  try{
   const response=await fetch("/api/ai-receptionist/enquiries",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({customer_name:enquiry.name,phone:enquiry.phone,email:enquiry.email,inquiry_type:enquiry.type,quantity:Number(enquiry.quantity),details:enquiry.details,conversationId,consent:true})});
   const data=await response.json();if(!response.ok)throw new Error(data.error??"enquiry_failed");
   setTicketResult("درخواست مشاوره/سفارش با شناسه "+data.inquiryId+" ثبت شد و برای بررسی به واحد مربوط ارجاع شد.");
   setEnquiry({name:"",phone:"",email:"",type:"apparel_custom",quantity:"1",details:""});
  }catch{setError("ثبت درخواست انجام نشد. اطلاعات را بررسی و دوباره تلاش کن.");}finally{setBusy(false);}
 }
 return <div className="fixed bottom-5 left-5 z-[80] font-sans" dir="rtl">
  {open&&<section className="mb-3 flex h-[min(650px,80vh)] w-[min(390px,calc(100vw-2.5rem))] flex-col overflow-hidden rounded-2xl border border-white/15 bg-[#111820] text-white shadow-2xl">
   <header className="flex items-center gap-3 border-b border-white/10 bg-[#172B46] p-4"><span className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/10"><Bot size={22}/></span><div className="min-w-0 flex-1"><strong className="block text-sm">دستیار نعمتی اسپرت</strong><span className="text-xs text-slate-300">پوشاک · تولید سفارشی · چاپ · پشتیبانی</span></div><button onClick={()=>setOpen(false)} aria-label="بستن" className="rounded-lg p-2 hover:bg-white/10"><X size={18}/></button></header>
   <div className="flex-1 space-y-3 overflow-y-auto p-3">{messages.map((m,i)=><div key={i} className={"max-w-[88%] whitespace-pre-wrap rounded-2xl px-3 py-2.5 text-sm leading-7 "+(m.role==="visitor"?"mr-auto bg-[#24415f]":"ml-auto bg-white/[.08]")}>{m.content}</div>)}{busy&&<p className="text-xs text-slate-400">در حال بررسی درخواست…</p>}{error&&<p className="rounded-xl border border-amber-400/20 bg-amber-400/10 p-3 text-xs leading-6 text-amber-100">{error}</p>}{ticketResult&&<p className="rounded-xl border border-emerald-400/20 bg-emerald-400/10 p-3 text-xs leading-6 text-emerald-100">{ticketResult}</p>}
    {enquiryOpen&&<form onSubmit={submitEnquiry} className="space-y-2 rounded-xl border border-cyan-300/15 bg-cyan-300/[.04] p-3"><strong className="block text-sm">ثبت درخواست سفارش یا مشاوره</strong>
     <input required minLength={2} maxLength={120} placeholder="نام و نام خانوادگی" value={enquiry.name} onChange={e=>setEnquiry({...enquiry,name:e.target.value})} className="w-full rounded-lg border border-white/10 bg-black/20 px-3 py-2 text-sm"/>
     <input required pattern="[+0-9 ()-]{8,24}" placeholder="شماره تماس" value={enquiry.phone} onChange={e=>setEnquiry({...enquiry,phone:e.target.value})} className="w-full rounded-lg border border-white/10 bg-black/20 px-3 py-2 text-sm"/>
     <input type="email" placeholder="ایمیل (اختیاری)" value={enquiry.email} onChange={e=>setEnquiry({...enquiry,email:e.target.value})} className="w-full rounded-lg border border-white/10 bg-black/20 px-3 py-2 text-sm"/>
     <select value={enquiry.type} onChange={e=>setEnquiry({...enquiry,type:e.target.value})} className="w-full rounded-lg border border-white/10 bg-[#1a2734] px-3 py-2 text-sm"><option value="apparel_custom">تولید پوشاک ورزشی و رزمی</option><option value="print_job">خدمات چاپ</option><option value="wholesale">درخواست فروش عمده</option></select>
     <input required type="number" min={1} max={100000} value={enquiry.quantity} onChange={e=>setEnquiry({...enquiry,quantity:e.target.value})} placeholder="تعداد تقریبی" className="w-full rounded-lg border border-white/10 bg-black/20 px-3 py-2 text-sm"/>
     <textarea required minLength={10} maxLength={5000} rows={4} value={enquiry.details} onChange={e=>setEnquiry({...enquiry,details:e.target.value})} placeholder="مشخصات، نیازها، اندازه‌ها، نوع چاپ یا توضیحات درخواست…" className="w-full rounded-lg border border-white/10 bg-black/20 px-3 py-2 text-sm"/>
     <button disabled={busy} className="w-full rounded-lg bg-[#d6f36a] px-3 py-2 text-sm font-bold text-slate-900 disabled:opacity-50">ثبت درخواست در سیستم نعمتی</button>
    </form>}
    {ticketOpen&&<form onSubmit={submitTicket} className="space-y-2 rounded-xl border border-white/10 bg-white/[.04] p-3"><strong className="block text-sm">ثبت تیکت پشتیبانی</strong>
     <input required minLength={2} maxLength={120} placeholder="نام و نام خانوادگی" value={ticket.customerName} onChange={e=>setTicket({...ticket,customerName:e.target.value})} className="w-full rounded-lg border border-white/10 bg-black/20 px-3 py-2 text-sm"/>
     <input required minLength={5} maxLength={180} placeholder="شماره تماس یا ایمیل" value={ticket.contact} onChange={e=>setTicket({...ticket,contact:e.target.value})} className="w-full rounded-lg border border-white/10 bg-black/20 px-3 py-2 text-sm"/>
     <input required minLength={3} maxLength={180} placeholder="موضوع تیکت" value={ticket.subject} onChange={e=>setTicket({...ticket,subject:e.target.value})} className="w-full rounded-lg border border-white/10 bg-black/20 px-3 py-2 text-sm"/>
     <select value={ticket.category} onChange={e=>setTicket({...ticket,category:e.target.value})} className="w-full rounded-lg border border-white/10 bg-[#1a2734] px-3 py-2 text-sm"><option value="general">سایر درخواست‌ها</option><option value="custom_manufacturing">تولید سفارشی</option><option value="commercial_printing">خدمات چاپ</option><option value="wholesale">فروش عمده</option><option value="order_support">پیگیری سفارش</option></select>
     <textarea required minLength={10} maxLength={5000} rows={3} placeholder="شرح درخواست" value={ticket.description} onChange={e=>setTicket({...ticket,description:e.target.value})} className="w-full rounded-lg border border-white/10 bg-black/20 px-3 py-2 text-sm"/>
     <button disabled={busy} className="w-full rounded-lg bg-[#d6f36a] px-3 py-2 text-sm font-bold text-slate-900 disabled:opacity-50">ارسال تیکت</button>
    </form>}
   </div>
   <div className="border-t border-white/10 p-3"><label className="mb-2 flex items-start gap-2 text-[11px] leading-5 text-slate-300"><input type="checkbox" checked={consent} onChange={e=>setConsent(e.target.checked)} className="mt-1"/> با ذخیره مکالمه و استفاده از اطلاعات تماس فقط برای پیگیری همین درخواست موافقم.</label>
    <form onSubmit={sendMessage} className="flex gap-2"><input value={draft} onChange={e=>setDraft(e.target.value)} placeholder="درخواستت را بنویس…" maxLength={4000} className="min-w-0 flex-1 rounded-xl border border-white/10 bg-white/[.06] px-3 py-2.5 text-sm outline-none placeholder:text-slate-500"/><button disabled={busy||!draft.trim()} aria-label="ارسال پیام" className="rounded-xl bg-[#d6f36a] px-3 text-slate-900 disabled:opacity-40"><Send size={18}/></button></form>
    <button type="button" onClick={()=>setEnquiryOpen(v=>!v)} className="mt-2 flex items-center gap-2 text-xs text-slate-300 hover:text-white">ثبت سفارش / درخواست مشاوره</button>
    <button type="button" onClick={()=>setTicketOpen(v=>!v)} className="mt-2 flex items-center gap-2 text-xs text-slate-300 hover:text-white"><Ticket size={14}/> ثبت درخواست پشتیبانی / تیکت</button>
   </div>
  </section>}
  <button type="button" onClick={()=>setOpen(v=>!v)} aria-label="باز کردن دستیار نعمتی" className="flex h-14 w-14 items-center justify-center rounded-full bg-[#d6f36a] text-slate-900 shadow-xl transition hover:scale-105"><MessageCircle size={25}/></button>
 </div>;
}
