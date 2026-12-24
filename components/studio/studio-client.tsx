"use client";
import { FormEvent,useEffect,useMemo,useState } from "react";
type Role="general"|"sales"|"product"|"production"|"marketing"|"operations";
type Format="conversation"|"product_copy"|"quotation_draft"|"technical_brief"|"social_post"|"production_checklist";
type Message={role:"user"|"model";text:string};
const roles:{id:Role;fa:string;en:string;detail:string}[]=[
{id:"general",fa:"مشاور عمومی",en:"Business advisor",detail:"پاسخ‌گویی و تحلیل"},
{id:"sales",fa:"فروش و مشتری",en:"Sales",detail:"سرنخ، استعلام و پیش‌فاکتور"},
{id:"product",fa:"مدیریت محصول",en:"Product",detail:"کاتالوگ و مشخصات محصول"},
{id:"production",fa:"تولید و چاپ",en:"Production",detail:"فرآیند، مواد و کنترل کیفیت"},
{id:"marketing",fa:"بازاریابی",en:"Marketing",detail:"محتوا و کمپین"},
{id:"operations",fa:"عملیات",en:"Operations",detail:"گردش کار و بهره‌وری"}];
const formats:{id:Format;fa:string;en:string}[]=[
{id:"conversation",fa:"گفت‌وگو",en:"Conversation"},{id:"product_copy",fa:"محتوای محصول",en:"Product content"},
{id:"quotation_draft",fa:"پیش‌نویس پیش‌فاکتور",en:"Quotation draft"},{id:"technical_brief",fa:"شرح فنی",en:"Technical brief"},
{id:"social_post",fa:"پست شبکه اجتماعی",en:"Social post"},{id:"production_checklist",fa:"چک‌لیست تولید",en:"Production checklist"}];
const starters={fa:["برای سفارش عمده لباس رزمی، اطلاعات لازم برای پیش‌فاکتور را استخراج کن.","برای یک محصول ورزشی، محتوای کامل صفحه محصول بنویس.","برای سفارش چاپ DTF، چک‌لیست فنی و کنترل کیفیت بساز."],en:["Prepare an information checklist for a wholesale combatwear quotation.","Write a complete product page for a sportswear item.","Create a technical and quality checklist for a DTF print order."]};
export default function StudioClient({locale="fa"}:{locale?:"fa"|"en"}){
 const isFa=locale==="fa";
 const [role,setRole]=useState<Role>("general"),[format,setFormat]=useState<Format>("conversation"),[input,setInput]=useState(""),[accessCode,setAccessCode]=useState("");
 const [accessRequired,setAccessRequired]=useState(false),[messages,setMessages]=useState<Message[]>([]),[busy,setBusy]=useState(false);
 const [model,setModel]=useState("Qwen3-0.6B-Q4_K_M"),[providerReady,setProviderReady]=useState<boolean|null>(null),[error,setError]=useState("");
 const latestAnswer=useMemo(()=>[...messages].reverse().find(item=>item.role==="model")?.text||"",[messages]);
 useEffect(()=>{
  let active=true;
  const refresh=()=>fetch("/api/studio/chat",{cache:"no-store"}).then(r=>r.json()).then((status:{configured?:boolean;model?:string;accessRequired?:boolean})=>{
   if(!active)return;setProviderReady(Boolean(status.configured));if(status.model)setModel(status.model);setAccessRequired(Boolean(status.accessRequired));
  }).catch(()=>{if(active)setProviderReady(false);});
  void refresh();const timer=window.setInterval(()=>{if(active)void refresh();},15000);
  return()=>{active=false;window.clearInterval(timer);};
 },[]);
 async function submit(event?:FormEvent){
  event?.preventDefault();const message=input.trim();if(!message||busy)return;
  if(accessRequired&&!accessCode.trim()){setError(isFa?"کد دسترسی محلی را وارد کنید.":"Enter the local access code.");return;}
  const history=messages.slice(-8).map(item=>({role:item.role,text:item.text}));
  setMessages(current=>[...current,{role:"user",text:message}]);setInput("");setBusy(true);setError("");
  try{
   const response=await fetch("/api/studio/chat",{method:"POST",headers:{"Content-Type":"application/json","x-studio-access-code":accessCode},body:JSON.stringify({message,role,format,history})});
   const result=await response.json();
   if(!response.ok){
    const map:Record<string,string>={studio_access_denied:isFa?"کد دسترسی معتبر نیست.":"Invalid access code.",studio_access_not_configured:isFa?"دسترسی استودیو در محیط تولید پیکربندی نشده است؛ متغیر STUDIO_ACCESS_CODE را در محیط سرور تنظیم کنید.":"Studio access is not configured for production. Set STUDIO_ACCESS_CODE in the server environment.",invalid_origin:isFa?"مبدأ درخواست معتبر نیست.":"Request origin is not allowed.",request_too_large:isFa?"حجم درخواست بیش از حد مجاز است.":"Request body is too large.",local_storage_unavailable:isFa?"ذخیره‌ساز محلی در دسترس نیست.":"Local storage is unavailable.",local_model_unavailable:isFa?"مدل محلی اجرا نیست؛ سرور llama.cpp را در Termux روشن کنید.":"Local model is offline. Start llama.cpp in Termux.",rate_limit_exceeded:isFa?"تعداد درخواست‌ها زیاد است.":"Rate limit reached."};
    throw new Error(map[result.error]||(isFa?"اجرای مدل محلی ناموفق بود.":"Local inference failed."));
   }
   setMessages(current=>[...current,{role:"model",text:result.text}]);setModel(result.model||model);
  }catch(e){setError(e instanceof Error?e.message:(isFa?"خطای نامشخص":"Unknown error"));}
  finally{setBusy(false);}
 }
 function download(){if(!latestAnswer)return;const url=URL.createObjectURL(new Blob([latestAnswer],{type:"text/markdown;charset=utf-8"}));const a=document.createElement("a");a.href=url;a.download="nematisport-studio-output.md";a.click();URL.revokeObjectURL(url);}
 function reset(){setMessages([]);setInput("");setError("");}
 const t=isFa?{title:"استودیو هوش مصنوعی محلی",subtitle:"پردازش درخواست‌ها با مدل روی همین دستگاه؛ بدون ارسال متن به Gemini یا سرویس ابری.",role:"عامل تخصصی",format:"قالب خروجی",placeholder:"درخواست یا مشخصات کار را بنویسید...",send:"اجرای مدل",ready:"مدل محلی آماده",offline:"مدل محلی در دسترس نیست",empty:"شروع پردازش محلی",emptyText:"برای استنتاج، سرور llama.cpp باید فعال باشد.",access:"کد دسترسی",new:"گفت‌وگوی جدید",export:"دریافت Markdown",disclaimer:"مدل سبک ۰٫۶ میلیارد پارامتری است؛ برای وظایف پیچیده خروجی را بازبینی کنید. پس از نصب اولیه، استنتاج به اینترنت نیاز ندارد."}:{title:"Local AI Studio",subtitle:"Requests are processed by a model on this device, without Gemini or cloud AI.",role:"Specialist agent",format:"Output format",placeholder:"Describe the task or requirements...",send:"Run local model",ready:"Local model ready",offline:"Local model unavailable",empty:"Start local inference",emptyText:"The llama.cpp server must be running.",access:"Access code",new:"New conversation",export:"Download Markdown",disclaimer:"Compact 0.6B model. Review complex outputs. Inference works offline after initial setup."};
 return <main className={isFa?"studio-shell studio-fa":"studio-shell studio-en"} dir={isFa?"rtl":"ltr"} lang={isFa?"fa-IR":"en"}>
  <header className="studio-header"><a className="studio-brand" href={isFa?"/":"/en"}><span className="studio-mark">N<span>•</span></span><span>NEMATI<span>SPORT</span><small>LOCAL / AI</small></span></a><div className="studio-header-actions"><a href={isFa?"/en/studio":"/studio"}>{isFa?"EN":"FA"} ↗</a><a href={isFa?"/":"/en"}>{isFa?"وب‌سایت":"Website"} ↗</a></div></header>
  <section className="studio-intro"><div className="studio-eyebrow">NEMATISPORT / LOCAL INFERENCE / LLAMA.CPP</div><h1>{t.title}</h1><p>{t.subtitle}</p></section>
  <div className="studio-workspace"><aside className="studio-sidebar"><div className="studio-field-label">{t.role}</div>
   {accessRequired&&<><label className="studio-field-label" htmlFor="studio-access-code">{t.access}</label><input id="studio-access-code" className="studio-access-input" type="password" value={accessCode} onChange={e=>setAccessCode(e.target.value)} autoComplete="off"/></>}
   <div className="studio-role-list">{roles.map(item=><button key={item.id} className={role===item.id?"studio-role active":"studio-role"} onClick={()=>setRole(item.id)} type="button"><strong>{isFa?item.fa:item.en}</strong><small>{item.detail}</small></button>)}</div>
   <label className="studio-field-label" htmlFor="studio-format">{t.format}</label><select id="studio-format" value={format} onChange={e=>setFormat(e.target.value as Format)}>{formats.map(item=><option key={item.id} value={item.id}>{isFa?item.fa:item.en}</option>)}</select>
   <div className="studio-context-card"><span>RUNTIME / LOCAL</span><strong>{model}</strong><p>{isFa?"ذخیره‌سازی محلی · بدون API ابری":"Local storage · no cloud AI API"}</p></div><p className="studio-disclaimer">{t.disclaimer}</p>
  </aside><section className="studio-chat"><div className="studio-chat-top"><div><span className={providerReady?"studio-live-dot":"studio-live-dot studio-live-dot-off"}/> LOCAL MODEL <small>{providerReady===null?"…":providerReady?t.ready:t.offline}</small></div><div className="studio-chat-tools">{latestAnswer&&<button type="button" onClick={download}>{t.export}</button>}<button type="button" onClick={reset}>{t.new}</button></div></div>
   <div className="studio-messages" aria-live="polite">{messages.length===0?<div className="studio-empty"><div className="studio-empty-mark">N<span>•</span></div><h2>{t.empty}</h2><p>{t.emptyText}</p><div className="studio-starters">{starters[locale].map(s=><button key={s} type="button" onClick={()=>setInput(s)}>{s}</button>)}</div></div>:messages.map((item,index)=><article className={item.role==="user"?"studio-message user":"studio-message model"} key={index}><span>{item.role==="user"?(isFa?"درخواست شما":"Your request"):"NEMATISPORT LOCAL AI"}</span><div dir="auto">{item.text}</div></article>)}{busy&&<div className="studio-thinking"><i/><i/><i/> {isFa?"مدل در حال پردازش...":"Model is processing..."}</div>}</div>
   {error&&<div className="studio-error" role="alert">{error}</div>}<form className="studio-composer" onSubmit={submit}><textarea value={input} onChange={e=>setInput(e.target.value)} placeholder={t.placeholder} rows={3} maxLength={6000}/><button type="submit" disabled={busy||!input.trim()||!providerReady}>{busy?"…":t.send}</button></form>
  </section></div></main>;
}
