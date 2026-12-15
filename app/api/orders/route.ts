import { products } from "@/lib/products";
import { MAX_QUANTITY, PHONE_ERROR, validPhone } from "@/lib/order-validation";
import { getDeliveryCents, getOrderTotalCents } from "@/lib/shipping";

export const runtime = "nodejs";

type OrderLineInput = {
  productSlug?: unknown;
  qty?: unknown;
};

type OrderInput = {
  customerName?: unknown;
  phone?: unknown;
  email?: unknown;
  emirate?: unknown;
  city?: unknown;
  area?: unknown;
  address?: unknown;
  notes?: unknown;
  items?: unknown;
};

const MAX_ORDER_LINES = 20;

function asTrimmedString(value: unknown, maxLength: number): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  return trimmed.length > 0 && trimmed.length <= maxLength ? trimmed : null;
}

function responseError(message: string, status: number) {
  return Response.json({ error: message }, { status });
}

/**
 * Receives a COD order and stores it through the private Google Sheets web
 * app. Prices are calculated from the server-side catalogue, never from
 * client-provided data.
 */
export async function POST(request: Request) {
  const webhookUrl = process.env.GOOGLE_SHEETS_ORDER_WEBHOOK_URL;
  const webhookSecret = process.env.GOOGLE_SHEETS_ORDER_SECRET;

  if (!webhookUrl || !webhookSecret) {
    return responseError("COD ordering is not configured yet.", 503);
  }

  let body: OrderInput;
  try {
    body = (await request.json()) as OrderInput;
  } catch {
    return responseError("Please check the order form and try again.", 400);
  }

  const customerName = asTrimmedString(body.customerName, 100);
  const phone = asTrimmedString(body.phone, 30);
  const emirate = asTrimmedString(body.emirate, 40);
  const city = asTrimmedString(body.city, 80);
  const area = asTrimmedString(body.area, 100);
  const address = asTrimmedString(body.address, 500);
  const email = body.email === "" || body.email === undefined
    ? ""
    : asTrimmedString(body.email, 254);
  const notes = body.notes === "" || body.notes === undefined
    ? ""
    : asTrimmedString(body.notes, 500);

  if (!phone || !validPhone(phone)) return responseError(PHONE_ERROR, 400);
  if (!customerName || !emirate || !city || !area || !address || email === null || notes === null) {
    return responseError("Please complete your name, phone, emirate, city, area, and delivery address.", 400);
  }

  if (!Array.isArray(body.items) || body.items.length === 0 || body.items.length > MAX_ORDER_LINES) {
    return responseError("Your cart is invalid. Please review it and try again.", 400);
  }

  const lineQuantities = new Map<string, number>();
  for (const rawLine of body.items as OrderLineInput[]) {
    if (
      typeof rawLine?.productSlug !== "string" ||
      typeof rawLine.qty !== "number" ||
      !Number.isInteger(rawLine.qty)
    ) {
      return responseError("Your cart is invalid. Please review it and try again.", 400);
    }
    const quantity = (lineQuantities.get(rawLine.productSlug) ?? 0) + rawLine.qty;
    if (rawLine.qty < 1 || quantity > MAX_QUANTITY) {
      return responseError(`Each product must have between 1 and ${MAX_QUANTITY} units in total.`, 400);
    }
    lineQuantities.set(rawLine.productSlug, quantity);
  }

  const lines = [...lineQuantities].map(([productSlug, qty]) => {
    const product = products.find((candidate) => candidate.slug === productSlug);
    return product ? { product, qty } : null;
  });

  if (lines.some((line) => line === null)) {
    return responseError("One or more products are no longer available. Please refresh your cart.", 400);
  }

  const validLines = lines.filter(
    (line): line is { product: (typeof products)[number]; qty: number } => line !== null,
  );
  const subtotalCents = validLines.reduce(
    (sum, { product, qty }) => sum + product.priceCents * qty,
    0,
  );
  const deliveryCents = getDeliveryCents(subtotalCents);
  const orderTotalCents = getOrderTotalCents(subtotalCents);
  const orderNumber = `FO-${new Date().toISOString().slice(0, 10).replaceAll("-", "")}-${crypto
    .randomUUID()
    .slice(0, 8)
    .toUpperCase()}`;
  const submittedAt = new Date().toISOString();

  const googleResponse = await fetch(
    webhookUrl,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        secret: webhookSecret,
        orderNumber,
        status: "New",
        paymentMethod: "Cash on Delivery",
        customerName,
        phone,
        email,
        emirate,
        address: `${address}\nArea: ${area}\nCity: ${city}\nEmirate: ${emirate}`,
        notes: [notes, `Delivery fee: AED ${deliveryCents / 100}`]
          .filter(Boolean)
          .join("\n"),
        items: validLines
          .map(({ product, qty }) => `${qty} × ${product.name} — ${product.price}`)
          .join("\n"),
        subtotalAed: subtotalCents / 100,
        orderTotalAed: orderTotalCents / 100,
        submittedAt,
        source: "Website",
      }),
    },
  );

  const responseText = await googleResponse.text();
  let result: { ok?: boolean } = {};
  try {
    result = JSON.parse(responseText) as { ok?: boolean };
  } catch {
    // Google Apps Script can return HTML for a deployment/configuration error.
  }

  if (!googleResponse.ok || !result.ok) {
    console.error("Google Sheets order creation failed", responseText);
    return responseError("We could not place your order right now. Please try again shortly.", 502);
  }

  return Response.json({ orderNumber }, { status: 201 });
}
