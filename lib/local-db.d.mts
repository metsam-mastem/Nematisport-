import type {DatabaseSync} from "node:sqlite";
export type InquiryType = "apparel_custom" | "print_job" | "wholesale";
export interface InquiryInput {
  customer_name: string; phone: string; email?: string | null;
  inquiry_type: InquiryType; quantity: number; details: string;
}
export interface ProductVariant {
  id: string; sku: string; size: string | null; color: string | null;
  price_toman: number; stock_quantity: number; is_active?: number;
}
export interface CheckoutItemInput { variantId: string; quantity: number }
export interface CheckoutInput {
  customerName: string; phone: string; email?: string; address?: string; notes?: string;
  idempotencyKey: string; items: CheckoutItemInput[];
}
export interface CustomerRequestItem {
  id?: string;
  review_status?: "pending" | "accepted" | "rejected";
  review_note?: string | null;
  production_status?: "pending" | "queued" | "in_production" | "quality_check" | "ready" | "dispatched";
  production_note?: string | null;
  product_name_snapshot: string; sku_snapshot: string | null; size_snapshot: string | null;
  color_snapshot: string | null; scope_id_snapshot: string | null; unit_price_toman: number;
  quantity: number; line_total_toman: number;
}
export interface CustomerCheckoutRequest {
  id: string; request_number: string; subtotal_toman: number; status: string;
  created_at: string; items: CustomerRequestItem[];
}
export interface CustomerOrder {
  id: string; order_number: string; total_toman: number; status: string;
  created_at: string; items: CustomerRequestItem[];
}
export interface CustomerInquiry {
  id: string; inquiry_type: InquiryType; quantity: number; details: string;
  status: string; created_at: string;
}
export interface ManagerCheckoutRequest {
  id: string; request_number: string; customer_name: string; phone: string;
  email?: string | null; address?: string | null; notes?: string | null;
  created_at: string; scope_status: string; scoped_subtotal_toman: number; items: CustomerRequestItem[];
}
export interface ManagerOrder {
  id: string; order_number: string; customer_name: string; phone: string;
  email: string | null; address: string | null; status: string;
  created_at: string; scoped_total_toman: number; items: CustomerRequestItem[];
}
export interface ManagerInquiry {
  id: string; customer_name: string; phone: string; email: string | null;
  inquiry_type: InquiryType; quantity: number; details: string; status: string;
  scope_id: string; manager_note: string | null; updated_by: string | null; updated_at: string | null; created_at: string;
}
export function getDatabasePath(): string;
export function openLocalDatabase(filename?: string): DatabaseSync;
export function closeLocalDatabase(filename?: string): void;
export function saveOrderInquiry(value: InquiryInput, filename?: string, customerUserId?: string | null, aiConversationId?: string | null, aiConsent?: boolean): {id:string;created_at:string};
export function listActiveProducts(filename?: string): Array<Record<string, unknown>>;
export function consumeRateLimit(scope:string,key:string,limit:number,windowMs:number,filename?:string):boolean;
export function createCommerceOrder(input:CheckoutInput,filename?:string,customerUserId?:string|null):{id:string;order_number:string;total_toman:number;status:string;reused:boolean};
export function createCartCheckoutRequest(input:CheckoutInput,filename?:string,customerUserId?:string|null):{id:string;request_number:string;total_toman:number;status:string;reused:boolean};
export function listCustomerCheckoutRequests(userId:string,filename?:string):CustomerCheckoutRequest[];
export function listCustomerOrders(userId:string,filename?:string):CustomerOrder[];
export function listCustomerInquiries(userId:string,filename?:string):CustomerInquiry[];
export function listManagerCheckoutRequests(scopeIds:string[],filename?:string):ManagerCheckoutRequest[];
export function listManagerOrders(scopeIds:string[],filename?:string):ManagerOrder[];
export function listManagerInquiries(scopeIds:string[],filename?:string):ManagerInquiry[];

export function updateManagerRequestItemReview(requestId:string,itemId:string,status:"accepted"|"rejected",note:string|null|undefined,scopeIds:string[],actorId:string,filename?:string):{itemId:string;reviewStatus:string;scopeStatus:string};
export function updateManagerInquiryStatus(inquiryId:string,status:"in_review"|"quoted"|"accepted"|"rejected"|"completed",note:string|null|undefined,scopeIds:string[],actorId:string,filename?:string):{inquiryId:string;status:string};
export function updateManagerProductionStatus(orderId:string,itemId:string,status:"queued"|"in_production"|"quality_check"|"ready"|"dispatched",note:string|null|undefined,scopeIds:string[],actorId:string,filename?:string):{itemId:string;productionStatus:string};
