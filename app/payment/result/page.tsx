import Link from "next/link";

type SearchParams = Promise<{ status?: string }>;

const messages: Record<string, { fa: string; en: string }> = {
  success: { fa: "پرداخت با موفقیت تأیید شد.", en: "Payment verified successfully." },
  cancelled: { fa: "پرداخت لغو شد و موجودی رزروشده آزاد شد.", en: "Payment was cancelled and reserved stock was released." },
  failed: { fa: "پرداخت تأیید نشد. سفارش تکمیل نشده است.", en: "Payment could not be verified. The order was not completed." },
  invalid: { fa: "اطلاعات بازگشت پرداخت معتبر نیست.", en: "The payment callback is invalid." },
  not_found: { fa: "تراکنش پرداخت پیدا نشد.", en: "Payment transaction was not found." },
  not_payable: { fa: "این سفارش در وضعیت قابل پرداخت نیست.", en: "This order is not payable in its current state." },
  error: { fa: "خطا در بررسی پرداخت. برای پیگیری با پشتیبانی تماس بگیرید.", en: "Payment verification error. Contact support for assistance." },
};

export default async function PaymentResultPage({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  const status = params.status || "error";
  const message = messages[status] || messages.error;
  return (
    <main className="section" style={{ maxWidth: 720, margin: "0 auto", padding: "96px 24px", textAlign: "center" }}>
      <p className="eyebrow">NEMATISPORT · PAYMENT</p>
      <h1 style={{ margin: "20px 0", fontSize: "clamp(28px, 5vw, 48px)" }}>{message.fa}</h1>
      <p dir="ltr" style={{ opacity: 0.75 }}>{message.en}</p>
      <Link className="button button-lime" href="/" style={{ display: "inline-flex", marginTop: 32 }}>بازگشت به فروشگاه</Link>
    </main>
  );
}
