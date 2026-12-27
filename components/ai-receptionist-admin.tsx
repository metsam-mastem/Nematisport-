"use client";
import {FormEvent,useCallback,useEffect,useState} from "react";
import {Database,FilePlus2,MessageCircle,RefreshCw,TicketCheck} from "lucide-react";
type Source={id:string;title:string;category:string;status:string;sha256:string};
type TicketItem={id:string;ticket_number:string;customer_name:string;contact:string;subject:string;description:string;category:string;priority:string;status:string};\ntype Conversation={id:string;language:string;status:string;intent:string;created_at:string;updated_at:string;last_message:string|null;enquiry_count:number;ticket_count:number};
type Metrics={conversations:number;messages:number;tickets:number;enquiries:number;openTickets:number;knowledgeSources:number;approvedKnowledgeSources:number};
export default function AiReceptionistAdmin(){
 const [sources,setSources]=useState<Source[]>([]),[tickets,setTickets]=useState<TicketItem[]>([]),[conversations,setConversations]=useState<Conversation[]>([]);
 const [metrics,setMetrics]=useState<Metrics>({conversations:0,messages:0,tickets:0,enquiries:0,openTickets:0,knowledgeSources:0,approvedKnowledgeSources:0});
 const [title,setTitle]=useState(""),[category,setCategory]=useState("services"),[content,setContent]=useState("");
 const [busy,setBusy]=useState(false),[error,setError]=useState(""),[status,setStatus]=useState("");
 const refresh=useCallback(async()=>{
  setBusy(true);setError("");
  try{
   const responses=await Promise.all(["/api/admin/ai-receptionist/knowledge","/api/admin/ai-receptionist/tickets","/api/admin/ai-receptionist/metrics","/api/admin/ai-receptionist/conversations"].map(url=>fetch(url,{cache:"no-store"})));
   if(responses.some(r=>!r.ok))throw new Error("دریافت اطلاعات مدیریتی ناموفق بود.");
   const [k,t,m,c]=await Promise.all(responses.map(r=>r.json()));setSources(k.sources??[]);setTickets(t.tickets??[]);setMetrics(m);setConversations(c.conversations??[]);
  }catch(e){setError(e instanceof Error?e.message:"خطا در دریافت اطلاعات");}finally{setBusy(false);}
 },[]);
 useEffect(()=>{void refresh();},[refresh]);
 async function importKnowledge(event:FormEvent){
  event.preventDefault();setBusy(true);setError("");setStatus("");
  try{
   const response=await fetch("/api/admin/ai-receptionist/knowledge",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({title,category,content})});
   const data=await response.json();if(!response.ok)throw new Error(data.error??"ورود اطلاعات ناموفق بود.");
   setTitle("");setContent("");setStatus("منبع دانش ثبت شد و تا زمان بررسی مدیر منتشر نمی‌شود.");await refresh();
  }catch(e){setError(e instanceof Error?e.message:"خطا در ورود اطلاعات");}finally{setBusy(false);}
 }
 async function loadFile(file?:File){
  if(!file)return;const allowed=/\.(txt|md|csv|json|html)$/i;
  if(!allowed.test(file.name)){setError("نسخه فعلی فقط فایل‌های متنی TXT، MD، CSV، JSON و HTML را می‌پذیرد.");return;}
  if(file.size>200000){setError("حجم فایل از سقف ۲۰۰ کیلوبایت بیشتر است.");return;}
  setTitle(file.name.replace(/\.[^.]+$/,""));setContent(await file.text());setError("");
 }
 async function review(id:string,decision:"approved"|"rejected"){
  setBusy(true);setError("");
  try{const r=await fetch("/api/admin/ai-receptionist/knowledge/"+id+"/review",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({decision})});if(!r.ok)throw new Error("بررسی منبع دانش ناموفق بود.");await refresh();}
  catch(e){setError(e instanceof Error?e.message:"خطا در بررسی منبع");}finally{setBusy(false);}
 }
 async function updateTicket(id:string,nextStatus:string){
  setBusy(true);setError("");
  try{const r=await fetch("/api/admin/ai-receptionist/tickets/"+id+"/status",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({status:nextStatus})});const data=await r.json();if(!r.ok)throw new Error(data.error??"تغییر وضعیت تیکت ناموفق بود.");await refresh();}
  catch(e){setError(e instanceof Error?e.message:"خطا در تغییر وضعیت تیکت");}finally{setBusy(false);}
 }
 return <div className="space-y-6 text-white">
  <div className="flex flex-wrap items-center justify-between gap-3"><div><h2 className="text-xl font-bold">مدیریت دستیار هوشمند</h2><p className="mt-1 text-sm text-neutral-400">پایگاه دانش، کنترل منابع و درخواست‌های پشتیبانی نعمتی</p></div><button onClick={()=>void refresh()} disabled={busy} className="flex items-center gap-2 rounded-lg border border-white/10 px-3 py-2 text-sm"><RefreshCw size={15}/> به‌روزرسانی</button></div>
  {error&&<p className="rounded-xl border border-red-400/20 bg-red-400/10 p-3 text-sm text-red-200">{error}</p>}{status&&<p className="rounded-xl border border-emerald-400/20 bg-emerald-400/10 p-3 text-sm text-emerald-100">{status}</p>}
  <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
   <div className="rounded-xl border border-white/10 bg-white/[.035] p-4"><MessageCircle className="mb-3 text-sky-300"/><span className="block text-xs text-neutral-400">مکالمات</span><strong className="text-2xl">{metrics.conversations}</strong></div>
   <div className="rounded-xl border border-white/10 bg-white/[.035] p-4"><Database className="mb-3 text-cyan-300"/><span className="block text-xs text-neutral-400">منابع دانش تأییدشده</span><strong className="text-2xl">{metrics.approvedKnowledgeSources}</strong></div>
   <div className="rounded-xl border border-white/10 bg-white/[.035] p-4"><FilePlus2 className="mb-3 text-amber-300"/><span className="block text-xs text-neutral-400">در انتظار بررسی</span><strong className="text-2xl">{sources.filter(x=>x.status==="pending_review").length}</strong></div>
   <div className="rounded-xl border border-white/10 bg-white/[.035] p-4"><FilePlus2 className="mb-3 text-violet-300"/><span className="block text-xs text-neutral-400">درخواست‌های ثبت‌شده</span><strong className="text-2xl">{metrics.enquiries}</strong></div><div className="rounded-xl border border-white/10 bg-white/[.035] p-4"><TicketCheck className="mb-3 text-emerald-300"/><span className="block text-xs text-neutral-400">تیکت‌های باز</span><strong className="text-2xl">{metrics.openTickets}</strong></div>
  </div>
  <section className="rounded-2xl border border-white/10 bg-white/[.025] p-4 sm:p-5"><h3 className="font-bold">مکالمات اخیر بازدیدکنندگان</h3><div className="mt-3 space-y-2">{conversations.map(c=><article key={c.id} className="rounded-xl border border-white/10 p-3"><div className="flex flex-wrap justify-between gap-2"><strong className="text-xs">{c.intent} · {c.status}</strong><span className="text-xs text-neutral-500">{c.language==="fa"?"فارسی":"English"} · {new Date(c.updated_at).toLocaleString("fa-IR")}</span></div><p className="mt-2 text-sm leading-6 text-neutral-300">{c.last_message??"بدون پیام"}</p><p className="mt-2 text-xs text-neutral-500">درخواست سفارش: {c.enquiry_count} · تیکت: {c.ticket_count}</p></article>)}{!conversations.length&&<p className="text-sm text-neutral-500">مکالمه‌ای ثبت نشده است.</p>}</div></section>
  <section className="rounded-2xl border border-white/10 bg-white/[.025] p-4 sm:p-5"><h3 className="font-bold">ورود منبع دانش</h3><p className="mt-1 text-xs leading-6 text-neutral-400">فایل متنی یا محتوای استخراج‌شده را وارد کن. هر منبع ابتدا در صف بررسی قرار می‌گیرد و تا تأیید مدیر در پاسخ‌های ایجنت استفاده نمی‌شود.</p>
   <form onSubmit={importKnowledge} className="mt-4 grid gap-3">
    <input required minLength={2} maxLength={180} value={title} onChange={e=>setTitle(e.target.value)} placeholder="عنوان منبع دانش" className="rounded-lg border border-white/10 bg-black/20 px-3 py-2.5 text-sm"/>
    <select value={category} onChange={e=>setCategory(e.target.value)} className="rounded-lg border border-white/10 bg-[#151d27] px-3 py-2.5 text-sm"><option value="services">خدمات</option><option value="products">محصولات</option><option value="pricing">قیمت‌گذاری</option><option value="production">تولید</option><option value="printing">چاپ</option><option value="policies">قوانین</option><option value="faq">سؤالات پرتکرار</option></select>
    <input type="file" accept=".txt,.md,.csv,.json,.html,text/plain,text/markdown,text/csv,application/json,text/html" onChange={e=>void loadFile(e.target.files?.[0])} className="block w-full text-xs text-neutral-400 file:mr-3 file:rounded-lg file:border-0 file:bg-white/10 file:px-3 file:py-2 file:text-white"/>
    <textarea required minLength={20} maxLength={200000} rows={7} value={content} onChange={e=>setContent(e.target.value)} placeholder="متن دانش را وارد یا اینجا جای‌گذاری کن…" className="rounded-lg border border-white/10 bg-black/20 px-3 py-2.5 text-sm leading-6"/>
    <button disabled={busy} className="rounded-lg bg-[#d6f36a] px-4 py-2.5 text-sm font-bold text-slate-900 disabled:opacity-50">ثبت برای بررسی و فهرست‌سازی</button>
   </form>
  </section>
  <section className="rounded-2xl border border-white/10 bg-white/[.025] p-4 sm:p-5"><h3 className="font-bold">منابع پایگاه دانش</h3><div className="mt-3 space-y-2">{sources.map(source=><div key={source.id} className="flex flex-wrap items-center gap-3 rounded-xl border border-white/10 p-3"><div className="min-w-0 flex-1"><strong className="block text-sm">{source.title}</strong><span className="text-xs text-neutral-500">{source.category} · {source.status} · SHA-256 {source.sha256.slice(0,12)}…</span></div>{source.status==="pending_review"&&<div className="flex gap-2"><button disabled={busy} onClick={()=>void review(source.id,"approved")} className="rounded-lg bg-emerald-500/15 px-3 py-2 text-xs text-emerald-200">تأیید و انتشار</button><button disabled={busy} onClick={()=>void review(source.id,"rejected")} className="rounded-lg bg-red-500/15 px-3 py-2 text-xs text-red-200">رد</button></div>}</div>)}{!sources.length&&<p className="text-sm text-neutral-500">منبعی ثبت نشده است.</p>}</div></section>
  <section className="rounded-2xl border border-white/10 bg-white/[.025] p-4 sm:p-5"><h3 className="font-bold">صف تیکت‌های پشتیبانی</h3><div className="mt-3 space-y-2">{tickets.map(ticket=><article key={ticket.id} className="rounded-xl border border-white/10 p-3"><div className="flex flex-wrap justify-between gap-2"><strong className="text-sm">{ticket.ticket_number} · {ticket.subject}</strong><span className="text-xs text-neutral-400">{ticket.status} / {ticket.priority}</span></div><p className="mt-2 text-xs text-neutral-400">{ticket.customer_name} · {ticket.contact} · {ticket.category}</p><p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-neutral-300">{ticket.description}</p><div className="mt-3 flex flex-wrap gap-2">{ticket.status==="new"&&<button disabled={busy} onClick={()=>void updateTicket(ticket.id,"triaged")} className="rounded-lg border border-white/10 px-2.5 py-1.5 text-xs">شروع بررسی</button>}{["triaged","assigned","waiting_customer"].includes(ticket.status)&&<button disabled={busy} onClick={()=>void updateTicket(ticket.id,"in_progress")} className="rounded-lg border border-white/10 px-2.5 py-1.5 text-xs">در حال رسیدگی</button>}{!["resolved","closed"].includes(ticket.status)&&<button disabled={busy} onClick={()=>void updateTicket(ticket.id,"resolved")} className="rounded-lg border border-emerald-400/20 px-2.5 py-1.5 text-xs text-emerald-200">حل‌شده</button>}{ticket.status==="resolved"&&<button disabled={busy} onClick={()=>void updateTicket(ticket.id,"closed")} className="rounded-lg border border-white/10 px-2.5 py-1.5 text-xs">بستن تیکت</button>}</div></article>)}{!tickets.length&&<p className="text-sm text-neutral-500">تیکتی ثبت نشده است.</p>}</div></section>
 </div>;
}
