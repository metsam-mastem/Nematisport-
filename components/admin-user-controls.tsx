"use client";
import {useState} from "react";
type Props={userId:string;self:boolean};
type Role="customer"|"manager";
const messages:Record<string,string>={
 invalid_origin:"درخواست از مبدأ معتبر ارسال نشده است.",
 unauthorized:"نشست معتبر نیست.",
 forbidden:"مجوز کافی ندارید.",
 invalid_role_scope:"قلمرو نقش معتبر نیست.",
 identity_not_active:"حساب فعال نیست.",
 admin_bootstrap_required:"اعطای نقش ادمین فقط از مسیر راه‌اندازی امن انجام می‌شود.",
 self_role_assignment_forbidden:"تغییر نقش حساب خودتان مجاز نیست.",
 self_role_revocation_forbidden:"لغو نقش حساب خودتان مجاز نیست.",
 self_suspension_forbidden:"تعلیق حساب خودتان مجاز نیست.",
};
export default function AdminUserControls({userId,self}:Props){
 const [role,setRole]=useState<Role>("manager"),[scope,setScope]=useState(""),[busy,setBusy]=useState(false),[message,setMessage]=useState("");
 async function mutate(action:"assign"|"revoke"|"suspend"){
  setBusy(true);setMessage("");
  try{
   const url=action==="suspend"?"/api/admin/users/"+userId+"/suspend":"/api/admin/users/"+userId+"/roles";
   const response=await fetch(url,{method:action==="revoke"?"DELETE":"POST",headers:{"Content-Type":"application/json"},body:action==="suspend"?undefined:JSON.stringify({role,scopeId:role==="manager"?scope.trim():null})});
   const data=await response.json();
   if(!response.ok){setMessage(messages[data.error]??"عملیات انجام نشد.");return;}
   setMessage(action==="assign"?"نقش با موفقیت تخصیص یافت.":action==="revoke"?"نقش لغو شد.":"حساب تعلیق شد.");
   window.location.reload();
  }catch{setMessage("ارتباط با سامانه برقرار نشد.");}
  finally{setBusy(false);}
 }
 return <div className="flex min-w-56 flex-col gap-2">
  <select value={role} onChange={e=>setRole(e.target.value as Role)} className="rounded-lg border border-white/15 bg-neutral-900 px-2 py-2 text-xs text-white" aria-label="نقش">
   <option value="manager">مدیر</option><option value="customer">کاربر</option>
  </select>
  {role==="manager"&&<input value={scope} onChange={e=>setScope(e.target.value)} placeholder="قلمرو، مانند sportswear" className="rounded-lg border border-white/15 bg-neutral-900 px-2 py-2 text-xs text-white" maxLength={120}/>}
  <div className="flex flex-wrap gap-2">
   <button disabled={busy||self||(role==="manager"&&!scope.trim())} onClick={()=>mutate("assign")} className="rounded-lg bg-cyan-300 px-3 py-2 text-xs font-semibold text-neutral-950 disabled:opacity-40">تخصیص</button>
   <button disabled={busy||self||(role==="manager"&&!scope.trim())} onClick={()=>mutate("revoke")} className="rounded-lg border border-white/20 px-3 py-2 text-xs disabled:opacity-40">لغو نقش</button>
   <button disabled={busy||self} onClick={()=>mutate("suspend")} className="rounded-lg border border-rose-400/40 px-3 py-2 text-xs text-rose-200 disabled:opacity-40">تعلیق</button>
  </div>
  {message&&<p role="status" className="text-xs text-neutral-300">{message}</p>}
 </div>;
}
