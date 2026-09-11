"use client";

import React from "react";
import { LoaderCircle } from "lucide-react";
import ButtonWithIcon from "@/components/ui/button-with-icon";
import { Price } from "@/components/ui/dirham";
import { selectSubtotalCents, useCartStore } from "@/lib/cart-store";

type Props = {
  onBack: () => void;
};

const emirates = [
  "Abu Dhabi",
  "Dubai",
  "Sharjah",
  "Ajman",
  "Umm Al Quwain",
  "Ras Al Khaimah",
  "Fujairah",
];

export default function CodCheckout({ onBack }: Props) {
  const items = useCartStore((state) => state.items);
  const clear = useCartStore((state) => state.clear);
  const subtotalCents = useCartStore(selectSubtotalCents);
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [error, setError] = React.useState("");
  const [orderNumber, setOrderNumber] = React.useState("");

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setIsSubmitting(true);

    const form = new FormData(event.currentTarget);
    try {
      const response = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customerName: form.get("customerName"),
          phone: form.get("phone"),
          email: form.get("email"),
          emirate: form.get("emirate"),
          address: form.get("address"),
          notes: form.get("notes"),
          items: items.map(({ productSlug, qty }) => ({ productSlug, qty })),
        }),
      });
      const result = (await response.json()) as { error?: string; orderNumber?: string };
      if (!response.ok || !result.orderNumber) {
        throw new Error(result.error ?? "We could not place your order right now.");
      }
      setOrderNumber(result.orderNumber);
      clear();
    } catch (submissionError) {
      setError(
        submissionError instanceof Error
          ? submissionError.message
          : "We could not place your order right now.",
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  if (orderNumber) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-5 px-6 text-center">
        <p className="text-xs font-semibold uppercase tracking-[0.3em] text-white/50">Order received</p>
        <h3 className="text-3xl font-bold text-white">Thank you.</h3>
        <p className="max-w-xs text-sm leading-6 text-white/70">
          Your cash-on-delivery order has been recorded. We will contact you to confirm delivery.
        </p>
        <p className="rounded-full border border-white/20 px-4 py-2 text-xs font-bold tracking-wider text-white">
          {orderNumber}
        </p>
        <ButtonWithIcon fullWidth onClick={onBack}>Continue shopping</ButtonWithIcon>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="flex flex-1 flex-col overflow-y-auto px-6 py-6">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.25em] text-white">Cash on delivery</p>
          <p className="mt-1 text-xs text-white/50">Pay when your order arrives.</p>
        </div>
        <button type="button" onClick={onBack} className="text-xs uppercase tracking-wider text-white/70 hover:text-white">
          Back to cart
        </button>
      </div>

      <div className="grid gap-4">
        <Field label="Full name" name="customerName" autoComplete="name" required />
        <Field label="Mobile number" name="phone" type="tel" autoComplete="tel" inputMode="tel" required />
        <Field label="Email (optional)" name="email" type="email" autoComplete="email" />
        <label className="grid gap-2 text-xs font-semibold uppercase tracking-widest text-white/60">
          Emirate
          <select name="emirate" required defaultValue="" className="h-12 rounded-md border border-white/15 bg-black px-3 text-sm normal-case tracking-normal text-white outline-none focus:border-white/60">
            <option value="" disabled>Select emirate</option>
            {emirates.map((emirate) => <option key={emirate} value={emirate}>{emirate}</option>)}
          </select>
        </label>
        <label className="grid gap-2 text-xs font-semibold uppercase tracking-widest text-white/60">
          Delivery address
          <textarea name="address" required rows={3} autoComplete="street-address" className="resize-none rounded-md border border-white/15 bg-black px-3 py-3 text-sm normal-case tracking-normal text-white outline-none focus:border-white/60" placeholder="Building, street, area, and any delivery details" />
        </label>
        <label className="grid gap-2 text-xs font-semibold uppercase tracking-widest text-white/60">
          Notes (optional)
          <textarea name="notes" rows={2} className="resize-none rounded-md border border-white/15 bg-black px-3 py-3 text-sm normal-case tracking-normal text-white outline-none focus:border-white/60" placeholder="Preferred delivery time or other notes" />
        </label>
      </div>

      <div className="mt-6 border-y border-white/10 py-4">
        <div className="flex items-center justify-between text-sm font-bold text-white">
          <span>Order total</span><Price cents={subtotalCents} />
        </div>
        <p className="mt-2 text-[10px] uppercase tracking-widest text-white/45">Cash on delivery · delivery confirmation follows</p>
      </div>
      {error && <p role="alert" className="mt-4 text-sm text-red-300">{error}</p>}
      <ButtonWithIcon type="submit" fullWidth disabled={isSubmitting || items.length === 0} className="mt-6">
        {isSubmitting ? <span className="inline-flex items-center gap-2"><LoaderCircle className="h-4 w-4 animate-spin" /> Placing order</span> : "Place COD order"}
      </ButtonWithIcon>
    </form>
  );
}

function Field({ label, name, type = "text", ...props }: React.ComponentProps<"input"> & { label: string; name: string }) {
  return (
    <label className="grid gap-2 text-xs font-semibold uppercase tracking-widest text-white/60">
      {label}
      <input name={name} type={type} className="h-12 rounded-md border border-white/15 bg-black px-3 text-sm normal-case tracking-normal text-white outline-none focus:border-white/60" {...props} />
    </label>
  );
}
