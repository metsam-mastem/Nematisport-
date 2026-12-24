import { HTMLAttributes, forwardRef } from "react";
export interface CardProps extends HTMLAttributes<HTMLDivElement>{elevated?:boolean;interactive?:boolean}
export const Card=forwardRef<HTMLDivElement,CardProps>(({elevated=false,interactive=false,className="",children,...props},ref)=><div ref={ref} className={["ns-card",elevated?"ns-card-elevated":"",interactive?"ns-card-interactive":"",className].filter(Boolean).join(" ")} {...props}>{children}</div>);
Card.displayName="Card";
type PartProps=HTMLAttributes<HTMLDivElement>;
export function CardHeader({className="",children,...props}:PartProps){return <div className={`ns-card-header ${className}`.trim()} {...props}>{children}</div>}
export function CardBody({className="",children,...props}:PartProps){return <div className={`ns-card-body ${className}`.trim()} {...props}>{children}</div>}
export function CardFooter({className="",children,...props}:PartProps){return <div className={`ns-card-footer ${className}`.trim()} {...props}>{children}</div>}
