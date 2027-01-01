"use client";
import {useState} from "react";
import {PERMISSION_CATALOG} from "@/lib/permission-catalog.mjs";
type Role="customer"|"manager";
type CustomRole={id:string;key:string;name:string;description:string|null;status:string;permissions:string[]};
type Props={userId:string;self:boolean;customRoles:CustomRole[]};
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
 custom_role_not_found:"نقش سفارشی پیدا نشد.",
 custom_role_has_no_permissions:"ابتدا برای این نقش مجوز تعیین کنید.",
};
export default function AdminUserControls({userId,self,customRoles}:Props){
 const [role,setRole]=useState<Role>("manager"),[scope,setScope]=useState(""),[customRoleId,setCustomRoleId]=useState(""),[customScope,setCustomScope]=useState(""),[busy,setBusy]=useState(false),[message,setMessage]=useState("");
 const selectedRole=customRoles.find(item=>item.id===customRoleId);
 const customScopeRequired=selectedRole?.permissions.some(permission=>PERMISSION_CATALOG.find(item=>item.key===permission)?.scope==="scope")??false;
 async function mutate(action:"assign"|"revoke"|"suspend"){
  setBusy(true);setMessage("");
  try{
   const url=action==="suspend"?"/api/admin/users/"+userId+"/suspend":"/api/admin/users/"+userId+"/roles";
   const response=await fetch(url,{method:action==="revoke"?"DELETE":"POST",headers:{"Content-Type":"application/json"},body:action==="suspend"?undefined:JSON.stringify({role,scopeId:role==="manager"?scope.trim():null})});
   const data=await response.json();
   if(!response.ok){setMessage(messages[data.error]??"عملیات انجام نشد.");return;}
   setMessage(action==="assign"?"نقش پایه تخصیص یافت.":action==="revoke"?"نقش پایه لغو شد.":"حساب تعلیق شد.");
   window.location.reload();
  }catch{setMessage("ارتباط با سامانه برقرار نشد.");}
  finally{setBusy(false);}
 }
 async function mutateCustom(action:"assign"|"revoke"){
  if(!customRoleId)return;
  setBusy(true);setMessage("");
  try{
   const response=await fetch("/api/admin/users/"+userId+"/custom-roles/"+customRoleId,{method:action==="assign"?"POST":"DELETE",headers:{"Content-Type":"application/json"},body:JSON.stringify({scopeId:customScopeRequired?customScope.trim():null})});
   const data=await response.json();
   if(!response.ok){setMessage(messages[data.error]??"عملیات نقش سفارشی انجام نشد.");return;}
   setMessage(action==="assign"?"نقش سفارشی تخصیص یافت.":"نقش سفارشی لغو شد.");
   window.location.reload();
  }catch{setMessage("ارتباط با سامانه برقرار نشد.");}
  finally{setBusy(false);}
 }
 return <div className="flex min-w-56 flex-col gap-2">
  <select value={role} onChange={e=>setRole(e.target.value as Role)} className="rounded-lg border border-white/15 bg-neutral-900 px-2 py-2 text-xs text-white" aria-label="نقش پایه">
   <option value="manager">مدیر</option><option value="customer">کاربر</option>
  </select>
  {role==="manager"&&<input value={scope} onChange={e=>setScope(e.target.value)} placeholder="قلمرو، مانند sportswear" className="rounded-lg border border-white/15 bg-neutral-900 px-2 py-2 text-xs text-white" maxLength={120}/>}
  <div className="flex flex-wrap gap-2">
   <button disabled={busy||self||(role==="manager"&&!scope.trim())} onClick={()=>mutate("assign")} className="rounded-lg bg-cyan-300 px-3 py-2 text-xs font-semibold text-neutral-950 disabled:opacity-40">تخصیص پایه</button>
   <button disabled={busy||self||(role==="manager"&&!scope.trim())} onClick={()=>mutate("revoke")} className="rounded-lg border border-white/20 px-3 py-2 text-xs disabled:opacity-40">لغو پایه</button>
   <button disabled={busy||self} onClick={()=>mutate("suspend")} className="rounded-lg border border-rose-400/40 px-3 py-2 text-xs text-rose-200 disabled:opacity-40">تعلیق</button>
  </div>
  <div className="mt-2 border-t border-white/10 pt-3">
   <p className="mb-2 text-xs font-semibold text-cyan-200">نقش سفارشی</p>
   <select value={customRoleId} onChange={e=>setCustomRoleId(e.target.value)} className="w-full rounded-lg border border-white/15 bg-neutral-900 px-2 py-2 text-xs text-white" aria-label="نقش سفارشی">
    <option value="">انتخاب نقش</option>{customRoles.filter(item=>item.status==="active").map(item=><option key={item.id} value={item.id}>{item.name}</option>)}
   </select>
   {customScopeRequired&&<input value={customScope} onChange={e=>setCustomScope(e.target.value)} placeholder="قلمرو نقش سفارشی" className="mt-2 w-full rounded-lg border border-white/15 bg-neutral-900 px-2 py-2 text-xs text-white" maxLength={120}/>}
   <div className="mt-2 flex flex-wrap gap-2">
    <button disabled={busy||self||!selectedRole||!selectedRole.permissions.length||(customScopeRequired&&!customScope.trim())} onClick={()=>mutateCustom("assign")} className="rounded-lg bg-cyan-300 px-3 py-2 text-xs font-semibold text-neutral-950 disabled:opacity-40">تخصیص سفارشی</button>
    <button disabled={busy||self||!selectedRole} onClick={()=>mutateCustom("revoke")} className="rounded-lg border border-white/20 px-3 py-2 text-xs disabled:opacity-40">لغو سفارشی</button>
   </div>
  </div>
  {message&&<p role="status" className="text-xs text-neutral-300">{message}</p>}
 </div>;
}
