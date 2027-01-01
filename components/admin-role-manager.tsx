"use client";
import {useEffect,useMemo,useState} from "react";
import {PERMISSION_CATALOG} from "@/lib/permission-catalog.mjs";
type Role={id:string;key:string;name:string;description:string|null;status:string;permissions:string[]};
export default function AdminRoleManager(){
 const [roles,setRoles]=useState<Role[]>([]);
 const [name,setName]=useState("");
 const [key,setKey]=useState("");
 const [description,setDescription]=useState("");
 const [selected,setSelected]=useState<string[]>([]);
 const [activeRole,setActiveRole]=useState("");
 const [busy,setBusy]=useState(false);
 const [message,setMessage]=useState("");
 const grouped=useMemo(()=>{const result:Record<string,Array<(typeof PERMISSION_CATALOG)[number]>>={};for(const item of PERMISSION_CATALOG){(result[item.area]??=[]).push(item);}return result;},[]);
 async function load(){
  const response=await fetch("/api/admin/roles",{cache:"no-store"});
  const data=await response.json();
  if(!response.ok)throw new Error(data.error||"دریافت نقش‌ها ناموفق بود");
  setRoles(data.roles);
 }
 useEffect(()=>{load().catch(error=>setMessage(error.message));},[]);
 async function createRole(){
  setBusy(true);setMessage("");
  try{
   const response=await fetch("/api/admin/roles",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({name,key,description})});
   const data=await response.json();if(!response.ok)throw new Error(data.error||"ایجاد نقش ناموفق بود");
   setName("");setKey("");setDescription("");setActiveRole(data.role.id);await load();setMessage("نقش ایجاد شد.");
  }catch(error){setMessage(error instanceof Error?error.message:"خطای نامشخص");}
  finally{setBusy(false);}
 }
 async function savePermissions(){
  if(!activeRole)return;
  setBusy(true);setMessage("");
  try{
   const response=await fetch("/api/admin/roles/"+activeRole+"/permissions",{method:"PUT",headers:{"Content-Type":"application/json"},body:JSON.stringify({permissions:selected})});
   const data=await response.json();if(!response.ok)throw new Error(data.error||"ذخیره مجوزها ناموفق بود");
   await load();setMessage("مجوزها ذخیره شدند؛ نشست کاربران دارای این نقش باطل شد.");
  }catch(error){setMessage(error instanceof Error?error.message:"خطای نامشخص");}
  finally{setBusy(false);}
 }
 function selectRole(role:Role){setActiveRole(role.id);setSelected(role.permissions);}
 return <div className="grid gap-6 xl:grid-cols-[minmax(280px,.8fr)_minmax(0,1.2fr)]">
  <section className="rounded-2xl border border-white/10 bg-white/[.03] p-4">
   <h2 className="text-lg font-semibold">ایجاد نقش سفارشی</h2>
   <div className="mt-4 grid gap-3">
    <label className="grid gap-1 text-sm">عنوان نقش<input value={name} onChange={event=>setName(event.target.value)} maxLength={80} className="rounded-lg border border-white/15 bg-black/20 p-3" placeholder="مثلاً کارشناس فروش"/></label>
    <label className="grid gap-1 text-sm">شناسه فنی<input value={key} onChange={event=>setKey(event.target.value)} maxLength={48} pattern="[a-z][a-z0-9-]{2,47}" className="rounded-lg border border-white/15 bg-black/20 p-3 text-left" dir="ltr" placeholder="sales-operator"/></label>
    <label className="grid gap-1 text-sm">توضیحات<textarea value={description} onChange={event=>setDescription(event.target.value)} maxLength={500} rows={3} className="rounded-lg border border-white/15 bg-black/20 p-3"/></label>
    <button disabled={busy||!name.trim()||!key.trim()} onClick={createRole} className="rounded-lg bg-cyan-400 px-4 py-3 font-semibold text-slate-950 disabled:opacity-40">ایجاد نقش</button>
   </div>
   <h2 className="mt-7 text-lg font-semibold">نقش‌های تعریف‌شده</h2>
   <div className="mt-3 grid gap-2">{roles.map(role=><button key={role.id} onClick={()=>selectRole(role)} className={"rounded-xl border p-3 text-right "+(activeRole===role.id?"border-cyan-300 bg-cyan-300/10":"border-white/10 bg-black/10")}>
    <span className="block font-medium">{role.name}</span><span className="mt-1 block text-xs text-neutral-400" dir="ltr">{role.key} · {role.permissions.length} مجوز</span>
   </button>)}{roles.length===0&&<p className="text-sm text-neutral-500">هنوز نقش سفارشی ایجاد نشده است.</p>}</div>
  </section>
  <section className="rounded-2xl border border-white/10 bg-white/[.03] p-4">
   <div className="flex flex-wrap items-center justify-between gap-3"><h2 className="text-lg font-semibold">پیکربندی مجوزها</h2><button disabled={busy||!activeRole} onClick={savePermissions} className="rounded-lg bg-cyan-400 px-4 py-2 font-semibold text-slate-950 disabled:opacity-40">ذخیره مجوزها</button></div>
   {!activeRole?<p className="mt-5 text-sm text-neutral-500">ابتدا یک نقش را انتخاب کنید.</p>:<div className="mt-4 grid gap-4">
    {Object.entries(grouped).map(([area,items])=><div key={area} className="rounded-xl border border-white/10 p-3">
     <h3 className="mb-2 text-sm font-semibold">{area}</h3>
     <div className="grid gap-2 sm:grid-cols-2">{items.map(permission=><label key={permission.key} className={"flex items-start gap-2 text-xs "+(permission.sensitivity==="critical"?"opacity-45":"")}>
      <input type="checkbox" checked={selected.includes(permission.key)} disabled={permission.sensitivity==="critical"} onChange={event=>setSelected(current=>event.target.checked?[...current,permission.key]:current.filter(item=>item!==permission.key))} className="mt-0.5"/>
      <span><span className="block" dir="ltr">{permission.key}</span><span className="text-neutral-500">{permission.scope} · {permission.sensitivity}</span>{permission.sensitivity==="critical"&&<span className="mr-1 text-amber-300">نیازمند تأیید مستقل</span>}</span>
     </label>)}</div>
    </div>)}
   </div>}
   {message&&<p role="status" className="mt-4 rounded-lg border border-white/10 p-3 text-sm text-neutral-200">{message}</p>}
   <p className="mt-4 text-xs leading-6 text-neutral-500">مجوزهای بحرانی از این مسیر قابل تخصیص نیستند. تغییر مجوزها نشست کاربران دارای نقش را باطل می‌کند تا دسترسی قبلی باقی نماند.</p>
  </section>
 </div>;
}
