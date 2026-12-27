import type { Metadata } from "next";
import OrderStudio from "@/components/order-studio";

export const metadata: Metadata = {
  title: "استودیو تعاملی ثبت سفارش و مشاوره",
  description: "تعریف پروژه، پیکربندی مشخصات فنی، ارزیابی اولیه و ثبت درخواست در استودیو تعاملی نعمتی.",
};

export default function StudioPage() {
  return <OrderStudio />;
}
