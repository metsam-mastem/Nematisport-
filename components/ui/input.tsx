import { InputHTMLAttributes, TextareaHTMLAttributes, forwardRef, useId } from "react";
interface FieldProps{label?:string;error?:string;hint?:string}
export interface InputProps extends InputHTMLAttributes<HTMLInputElement>,FieldProps{}
export const Input=forwardRef<HTMLInputElement,InputProps>(({label,error,hint,className="",id,...props},ref)=>{
 const generatedId=useId(); const inputId=id||(label?`ns-input-${generatedId}`:undefined);
 return <div className="ns-field">
  {label?<label className="ns-label" htmlFor={inputId}>{label}</label>:null}
  <input ref={ref} id={inputId} className={`ns-input ${error?"ns-input-error":""} ${className}`.trim()} aria-invalid={error?true:undefined} aria-describedby={error?`${inputId}-error`:hint?`${inputId}-hint`:undefined} {...props}/>
  {error?<p id={`${inputId}-error`} className="ns-field-error" role="alert">{error}</p>:hint?<p id={`${inputId}-hint`} className="ns-field-hint">{hint}</p>:null}
 </div>;
});
Input.displayName="Input";
export interface TextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement>,FieldProps{}
export const Textarea=forwardRef<HTMLTextAreaElement,TextareaProps>(({label,error,hint,className="",id,...props},ref)=>{
 const generatedId=useId(); const inputId=id||(label?`ns-textarea-${generatedId}`:undefined);
 return <div className="ns-field">
  {label?<label className="ns-label" htmlFor={inputId}>{label}</label>:null}
  <textarea ref={ref} id={inputId} className={`ns-textarea ${error?"ns-input-error":""} ${className}`.trim()} aria-invalid={error?true:undefined} aria-describedby={error?`${inputId}-error`:hint?`${inputId}-hint`:undefined} {...props}/>
  {error?<p id={`${inputId}-error`} className="ns-field-error" role="alert">{error}</p>:hint?<p id={`${inputId}-hint`} className="ns-field-hint">{hint}</p>:null}
 </div>;
});
Textarea.displayName="Textarea";
