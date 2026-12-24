const SERVICES = [
  { name: "DTF", use: "Detailed transfers and short-to-medium runs", availability: "in-house or outsourced status requires confirmation" },
  { name: "Sublimation", use: "Polyester garments and all-over prints where fabric/process are compatible", availability: "in-house or outsourced status requires confirmation" },
  { name: "Screen printing", use: "Repeated designs and suitable volume/color combinations", availability: "in-house or outsourced status requires confirmation" },
  { name: "Offset and digital printing", use: "Commercial print and paper-based collateral", availability: "in-house or outsourced status requires confirmation" },
  { name: "Packaging and labels", use: "Product packaging and identification", availability: "in-house or outsourced status requires confirmation" },
  { name: "Textile printing and banners", use: "Textile and large-format promotional output", availability: "in-house or outsourced status requires confirmation" },
  { name: "Design and prepress", use: "Artwork preparation and print-ready file review", availability: "capacity and scope require confirmation" },
];

const ORDER_STEPS = [
  "Lead intake and qualification",
  "Product, quantity, size mix, fabric and artwork specification",
  "Technical feasibility and in-house versus outsourced routing",
  "Cost breakdown and quotation draft",
  "Sample or proof approval",
  "Material procurement and production scheduling",
  "Production and in-process quality checks",
  "Final quality control, packaging and delivery",
  "Customer follow-up and repeat-order capture",
];

/** @param {string} name @param {Record<string, unknown>} [args] @param {Array<Record<string, any>>} [catalogItems] */
export function executeStudioTool(name, args = {}, catalogItems = []) {
  if (name === "lookup_catalog_item") {
    const code = typeof args.code === "string" ? args.code.trim() : "";
    if (!/^\d{2,4}$/.test(code)) return { found: false, error: "invalid_product_code" };
    const item = catalogItems.find((candidate) => String(candidate.code) === code);
    if (!item) return { found: false, code };
    return {
      found: true,
      item: {
        code: String(item.code),
        name: item.nameFa,
        brand: item.brand,
        sizes: Array.isArray(item.sizes) ? item.sizes : [],
        sourcePost: item.post,
        sourceDate: item.date,
        publishedStockStatus: item.stockStatus,
      },
      stockWarning: "This is historical source metadata, not current stock. Confirm availability with sales before making any promise.",
      priceWarning: "No verified current price is available in this catalogue record. Do not invent a price.",
    };
  }
  if (name === "list_service_catalog") {
    return {
      services: SERVICES,
      warning: "This list records published service categories only. Confirm actual in-house capacity, supplier availability, substrate compatibility and delivery time before quotation.",
    };
  }
  if (name === "get_order_workflow") {
    return {
      steps: ORDER_STEPS,
      approvalGates: ["technical feasibility", "quotation approval", "sample/proof approval", "final quality acceptance"],
      warning: "This is the recommended operating sequence, not evidence that a specific order has completed any stage.",
    };
  }
  return { error: "tool_not_allowed" };
}
