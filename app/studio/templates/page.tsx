import type { Metadata } from "next";
import VisualTemplateGallery from "@/components/studio/template-gallery";

export const metadata: Metadata = {
  title: "قالب‌های بصری | استودیوی نعمتی اسپرت",
  description: "کتابخانه قالب‌های بصری برای پوشاک، چاپ، استیکر و نمایش سه‌بعدی محصول.",
};

export default function StudioTemplatesPage() {
  return <VisualTemplateGallery />;
}
