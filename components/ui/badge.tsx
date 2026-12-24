import { HTMLAttributes, forwardRef } from "react";
type BadgeVariant="default"|"success"|"warning"|"error"|"info";
export interface BadgeProps extends HTMLAttributes<HTMLSpanElement>{variant?:BadgeVariant}
const classes:Record<BadgeVariant,string>={default:"ns-badge",success:"ns-badge ns-badge-success",warning:"ns-badge ns-badge-warning",error:"ns-badge ns-badge-error",info:"ns-badge ns-badge-info"};
export const Badge=forwardRef<HTMLSpanElement,BadgeProps>(({variant="default",className="",children,...props},ref)=><span ref={ref} className={[classes[variant],className].filter(Boolean).join(" ")} {...props}>{children}</span>);
Badge.displayName="Badge";
