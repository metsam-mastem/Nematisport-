"use client";
import { ReactNode, useState } from "react";
import { Menu, X } from "lucide-react";
type Locale="fa"|"en";
export interface StudioRailTab{id:string;label:string;content:ReactNode}
interface StudioShellProps{locale?:Locale;children:ReactNode;rail?:ReactNode;railTabs?:StudioRailTab[];inspector?:ReactNode;title?:string;subtitle?:string}
const labels={fa:{assets:"دارایی‌ها",open:"باز کردن منو",close:"بستن منو",inspector:"بازرس"},en:{assets:"Assets",open:"Open menu",close:"Close menu",inspector:"Inspector"}};
export default function StudioShell({locale="fa",children,rail,railTabs=[],inspector,title,subtitle}:StudioShellProps){
 const isFa=locale==="fa"; const t=labels[locale]; const [mobileRailOpen,setMobileRailOpen]=useState(false); const [activeTab,setActiveTab]=useState(railTabs[0]?.id||"");
 const active=railTabs.find(tab=>tab.id===activeTab);
 return <div className="studio-shell" data-inspector={inspector?"true":"false"} data-theme="studio" dir={isFa?"rtl":"ltr"} lang={isFa?"fa-IR":"en"}>
  <div className="studio-mobile-bar">
   <button type="button" className="ns-btn ns-btn-ghost ns-btn-sm" onClick={()=>setMobileRailOpen(v=>!v)} aria-label={mobileRailOpen?t.close:t.open}>{mobileRailOpen?<X size={18}/>:<Menu size={18}/> }</button>
   <div className="studio-mobile-title">{title?<strong>{title}</strong>:null}{subtitle?<span>{subtitle}</span>:null}</div>
  </div>
  <aside className={`studio-rail ${mobileRailOpen?"studio-rail-open":""}`} aria-label={t.assets}>
   {railTabs.length>0?<div className="studio-rail-header"><div className="studio-rail-tabs" role="tablist" aria-label={t.assets}>
    {railTabs.map(tab=><button key={tab.id} type="button" role="tab" aria-selected={activeTab===tab.id} className={`studio-rail-tab ${activeTab===tab.id?"is-active":""}`} onClick={()=>setActiveTab(tab.id)}>{tab.label}</button>)}
   </div></div>:null}
   <div className="studio-rail-body" role={railTabs.length?"tabpanel":undefined}>{active?active.content:rail}</div>
  </aside>
  <main className="studio-canvas" aria-label={title||"Studio"}>
   {(title||subtitle)?<header className="studio-canvas-header">{title?<h1 className="studio-canvas-title">{title}</h1>:null}{subtitle?<p className="studio-canvas-subtitle">{subtitle}</p>:null}</header>:null}
   <div className="studio-canvas-body">{children}</div>
  </main>
  {inspector?<aside className="studio-inspector" aria-label={t.inspector}>{inspector}</aside>:null}
  {mobileRailOpen?<button type="button" className="studio-overlay" aria-label={t.close} onClick={()=>setMobileRailOpen(false)}/>:null}
 </div>;
}
