const TYPES = new Set(["apparel_custom", "print_job", "wholesale"]);

export function validateOrderInquiry(input) {
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    return { ok: false, error: "invalid_payload" };
  }

  const name = typeof input.name === "string" ? input.name.trim() : "";
  const phone = typeof input.phone === "string" ? input.phone.trim() : "";
  const email = typeof input.email === "string" ? input.email.trim() : "";
  const details = typeof input.details === "string" ? input.details.trim() : "";
  const type = typeof input.type === "string" ? input.type : "";
  const quantity = Number(input.quantity);

  if (name.length < 2 || name.length > 120) return { ok: false, error: "invalid_name" };
  if (!/^[+\d\s()\-]{8,24}$/.test(phone)) return { ok: false, error: "invalid_phone" };
  if (email && (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))) {
    return { ok: false, error: "invalid_email" };
  }
  if (!TYPES.has(type)) return { ok: false, error: "invalid_type" };
  if (!Number.isInteger(quantity) || quantity < 1 || quantity > 100000) {
    return { ok: false, error: "invalid_quantity" };
  }
  if (details.length < 10 || details.length > 5000) return { ok: false, error: "invalid_details" };

  return {
    ok: true,
    value: {
      customer_name: name,
      phone,
      email: email || null,
      inquiry_type: type,
      quantity,
      details,
    },
  };
}
