import Link from "next/link";
import type { ReactNode } from "react";
import {getCurrentIdentitySession} from "@/lib/identity-server";
import {canEnterPortal,authorizeAccess} from "@/lib/identity-access.mjs";
type Props={title:string;subtitle:string;roleLabel:string;children:ReactNode};
export default async function PortalShell({title,subtitle,roleLabel,children}:Props){
 const session=await getCurrentIdentitySession();
 const links=[
  ...(session?[{href:"/account",label:"حساب کاربری"}]:[]),
  ...(canEnterPortal(session,"manager")?[{href:"/manager",label:"مدیریت"}]:[]),
  ...(canEnterPortal(session,"admin")?[{href:"/admin",label:"ادمین"}]:[]),
  ...(authorizeAccess(session,"catalog:read:any")?[{href:"/admin/catalog",label:"بازبینی کاتالوگ"}]:[]),
  ...(!session?[{href:"/login",label:"ورود امن"}]:[])
 ];
 return <main className="min-h-screen bg-neutral-950 px-4 py-8 text-white sm:px-8"><div className="mx-auto max-w-6xl">
 <header className="mb-8 flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-5">
 <Link href="/portal" className="font-semibold tracking-wide">NEMATI <span className="text-cyan-300">/ ACCESS</span></Link>
 <nav aria-label="ناوبری محیط‌ها" className="flex flex-wrap gap-4 text-sm text-neutral-300">{links.map(link=><Link key={link.href} href={link.href} className="transition hover:text-cyan-300">{link.label}</Link>)}</nav></header>
 <section className="mb-8"><p className="mb-2 text-xs uppercase tracking-[.25em] text-cyan-300">{roleLabel}</p><h1 className="text-3xl font-bold">{title}</h1><p className="mt-2 text-sm text-neutral-400">{subtitle}</p></section>{children}
 </div></main>;
}
