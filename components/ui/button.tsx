"use client";
import { ButtonHTMLAttributes, forwardRef } from "react";
type Variant="primary"|"secondary"|"outline"|"ghost"|"danger"|"lime";
type Size="sm"|"md"|"lg";
export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement>{variant?:Variant;size?:Size;fullWidth?:boolean;loading?:boolean}
const variants:Record<Variant,string>={primary:"ns-btn ns-btn-primary",secondary:"ns-btn ns-btn-secondary",outline:"ns-btn ns-btn-outline",ghost:"ns-btn ns-btn-ghost",danger:"ns-btn ns-btn-danger",lime:"ns-btn ns-btn-lime"};
const sizes:Record<Size,string>={sm:"ns-btn-sm",md:"ns-btn-md",lg:"ns-btn-lg"};
export const Button=forwardRef<HTMLButtonElement,ButtonProps>(({variant="primary",size="md",fullWidth=false,loading=false,disabled,className="",children,...props},ref)=>{
 const classes=[ "ns-btn",variants[variant],sizes[size],fullWidth?"ns-btn-full":"",loading?"ns-btn-loading":"",className].filter(Boolean).join(" ");
 return <button ref={ref} className={classes} disabled={disabled||loading} aria-busy={loading||undefined} {...props}>
  {loading?<span className="ns-btn-spinner" aria-hidden="true"/>:null}<span className={loading?"ns-btn-label-loading":undefined}>{children}</span>
 </button>;
});
Button.displayName="Button";
