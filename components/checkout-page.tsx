"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import React from "react";
import { PHONE_ERROR, validPhone } from "@/lib/order-validation";
import { Check, ChevronLeft, LoaderCircle, LockKeyhole, PackageCheck, Truck } from "lucide-react";
import { Price } from "@/components/ui/dirham";
import { getProductBySlug } from "@/lib/products";
import { selectSubtotalCents, useCartStore } from "@/lib/cart-store";
import { getDeliveryCents, getOrderTotalCents } from "@/lib/shipping";

const emirates = ["Abu Dhabi", "Dubai", "Sharjah", "Ajman", "Umm Al Quwain", "Ras Al Khaimah", "Fujairah"];
const inputClass = "mt-2 h-12 w-full rounded-lg border border-white/15 bg-white/[0.03] px-3 text-sm font-medium text-white placeholder:text-white/30 outline-none transition focus:border-white/60";
const areaClass = "mt-2 w-full rounded-lg border border-white/15 bg-white/[0.03] px-3 py-3 text-sm font-medium text-white placeholder:text-white/30 outline-none transition focus:border-white/60";

type Confirmation = {
  orderNumber: string;
  customerName: string;
  phone: string;
  email: string;
  address: string;
  area: string;
  city: string;
  emirate: string;
  items: Array<{ name: string; qty: number; priceCents: number; imageUrl: string }>;
  subtotalCents: number;
  deliveryCents: number;
  totalCents: number;
};

export default function CheckoutPage() {
  const router = useRouter();
  const items = useCartStore((state) => state.items);
  const clear = useCartStore((state) => state.clear);
  const subtotalCents = useCartStore(selectSubtotalCents);
  const deliveryCents = getDeliveryCents(subtotalCents);
  const totalCents = getOrderTotalCents(subtotalCents);
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [error, setError] = React.useState("");
  const [mounted, setMounted] = React.useState(false);

  React.useEffect(() => setMounted(true), []);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    if (items.length === 0) return;
    setIsSubmitting(true);
    const form = new FormData(event.currentTarget);
    try {
      const response = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customerName: form.get("customerName"), phone: form.get("phone"), email: form.get("email"),
          emirate: form.get("emirate"), city: form.get("city"), area: form.get("area"),
          address: form.get("address"), notes: form.get("notes"),
          items: items.map(({ productSlug, qty }) => ({ productSlug, qty })),
        }),
      });
      const result = (await response.json()) as { error?: string; orderNumber?: string };
      if (!response.ok || !result.orderNumber) throw new Error(result.error ?? "We could not place your order right now.");

      const confirmation: Confirmation = {
        orderNumber: result.orderNumber,
        customerName: String(form.get("customerName") ?? ""), phone: String(form.get("phone") ?? ""),
        email: String(form.get("email") ?? ""), address: String(form.get("address") ?? ""),
        area: String(form.get("area") ?? ""), city: String(form.get("city") ?? ""), emirate: String(form.get("emirate") ?? ""),
        subtotalCents,
        deliveryCents,
        totalCents,
        items: items.map((item) => {
          const product = getProductBySlug(item.productSlug);
          return { name: product?.name ?? item.productName, qty: item.qty, priceCents: product?.priceCents ?? item.priceCents, imageUrl: product?.imageUrl ?? item.imageUrl };
        }),
      };
      sessionStorage.setItem("fakhm-order-confirmation", JSON.stringify(confirmation));
      clear();
      router.push(`/checkout/confirmation?order=${encodeURIComponent(result.orderNumber)}`);
    } catch (submissionError) {
      setError(submissionError instanceof Error ? submissionError.message : "We could not place your order right now.");
    } finally {
      setIsSubmitting(false);
    }
  }

  if (!mounted) return <CheckoutFrame><div className="min-h-[60vh]" /></CheckoutFrame>;
  if (items.length === 0) return <CheckoutFrame><EmptyCheckout /></CheckoutFrame>;

  return (
    <CheckoutFrame>
      <form onSubmit={submit} className="mx-auto grid w-full max-w-6xl gap-8 px-4 pb-12 pt-8 sm:px-6 lg:grid-cols-[minmax(0,1fr)_390px] lg:gap-12 lg:px-8 lg:pt-12">
        <main className="min-w-0">
          <Link href="/shop" className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.18em] text-white/55 transition hover:text-white"><ChevronLeft className="h-4 w-4" /> Continue shopping</Link>
          <div className="mt-8 space-y-10">
            <section><SectionTitle step="1" title="Customer information" /><div className="mt-5 grid gap-4 sm:grid-cols-2"><Field label="Full name" name="customerName" autoComplete="name" required /><Field label="Phone number" name="phone" onChange={({ currentTarget }) => currentTarget.setCustomValidity(!currentTarget.value || validPhone(currentTarget.value) ? "" : PHONE_ERROR)} type="tel" inputMode="tel" autoComplete="tel" placeholder="05X XXX XXXX" required /><div className="sm:col-span-2"><Field label="Email address" name="email" type="email" autoComplete="email" hint="Optional — for order updates" /></div></div></section>
            <section><SectionTitle step="2" title="Delivery information" /><div className="mt-5 grid gap-4 sm:grid-cols-2"><SelectField label="Emirate" name="emirate" required /><Field label="City" name="city" autoComplete="address-level2" placeholder="e.g. Dubai" required /><Field label="Area / neighborhood" name="area" placeholder="e.g. Jumeirah" required /><div className="sm:col-span-2"><label className="block text-xs font-bold uppercase tracking-[0.16em] text-white/65">Full delivery address<textarea name="address" required autoComplete="street-address" rows={3} className={areaClass} placeholder="Building or villa, street, apartment number" /></label></div><div className="sm:col-span-2"><label className="block text-xs font-bold uppercase tracking-[0.16em] text-white/65">Delivery instructions <span className="normal-case tracking-normal text-white/35">(optional)</span><textarea name="notes" rows={2} className={areaClass} placeholder="Landmark, preferred delivery time, or access details" /></label></div></div></section>
            <section><SectionTitle step="3" title="Delivery & payment" /><div className="mt-5 space-y-3"><div className="rounded-xl border border-white/15 bg-white/[0.03] p-4"><div className="flex items-start justify-between gap-4"><div className="flex gap-3"><Truck className="mt-0.5 h-5 w-5 text-white" /><div><p className="text-sm font-bold text-white">UAE delivery</p><p className="mt-1 text-sm font-medium text-white/55">Estimated 1–3 business days after confirmation. Free for orders of AED 150 or more; AED 15 below AED 150.</p></div></div><span className="text-sm font-bold text-white">{deliveryCents === 0 ? "Free" : "AED 15"}</span></div></div><div className="rounded-xl border border-white/15 bg-white/[0.03] p-4"><div className="flex gap-3"><PackageCheck className="mt-0.5 h-5 w-5 text-white" /><div><p className="text-sm font-bold text-white">Cash on Delivery</p><p className="mt-1 text-sm font-medium leading-5 text-white/55">Pay the total shown below when your order arrives. No card or payment details are needed.</p></div></div></div></div></section>
          </div>
        </main>
        <aside className="self-start lg:sticky lg:top-6"><OrderSummary items={items} subtotalCents={subtotalCents} /><button type="submit" disabled={isSubmitting} className="mt-5 flex h-14 w-full items-center justify-center gap-2 rounded-full bg-white px-6 text-sm font-extrabold uppercase tracking-[0.16em] text-black transition hover:bg-white/85 disabled:cursor-not-allowed disabled:opacity-60">{isSubmitting ? <><LoaderCircle className="h-4 w-4 animate-spin" /> Placing order</> : <>Place order <span className="font-medium normal-case tracking-normal">·</span> <Price cents={totalCents} /></>}</button>{error && <p role="alert" className="mt-3 rounded-lg border border-red-400/30 bg-red-400/10 px-4 py-3 text-sm font-medium text-red-100">{error}</p>}<p className="mt-4 flex items-start gap-2 text-xs font-medium leading-5 text-white/45"><LockKeyhole className="mt-0.5 h-3.5 w-3.5 shrink-0" />Your details are used only to process and deliver this order. We will contact you to confirm it.</p></aside>
      </form>
    </CheckoutFrame>
  );
}

export function CheckoutFrame({ children, current = "checkout" }: { children: React.ReactNode; current?: "checkout" | "confirmation" }) {
  return <div className="min-h-screen bg-[#090909] text-white"><header className="border-b border-white/10"><div className="mx-auto flex h-20 max-w-6xl items-center justify-between px-4 sm:px-6 lg:px-8"><Link href="/" aria-label="Fakhm Oud home"><Image src="/logo.svg" alt="Fakhm Oud" width={150} height={40} className="h-8 w-auto" priority /></Link><p className="text-xs font-bold uppercase tracking-[0.22em] text-white/65">Secure checkout</p></div></header><div className="border-b border-white/10"><ol className="mx-auto flex max-w-xl items-center justify-between px-4 py-4 text-[10px] font-bold uppercase tracking-[0.15em] sm:px-6"><Progress label="Cart" complete /><Progress label="Checkout" complete={current === "confirmation"} active={current === "checkout"} /><Progress label="Confirmation" active={current === "confirmation"} /></ol></div>{children}</div>;
}

function Progress({ label, complete, active }: { label: string; complete?: boolean; active?: boolean }) { return <li className={`flex items-center gap-2 ${active || complete ? "text-white" : "text-white/30"}`}><span className={`grid h-5 w-5 place-items-center rounded-full border text-[9px] ${active ? "border-white bg-white text-black" : complete ? "border-white/50" : "border-white/20"}`}>{complete ? <Check className="h-3 w-3" /> : active ? "2" : "3"}</span>{label}</li>; }
function SectionTitle({ step, title }: { step: string; title: string }) { return <div className="flex items-center gap-3"><span className="grid h-7 w-7 place-items-center rounded-full bg-white text-xs font-extrabold text-black">{step}</span><h1 className="text-xl font-extrabold tracking-tight text-white sm:text-2xl">{title}</h1></div>; }
function Field({ label, name, hint, ...props }: React.ComponentProps<"input"> & { label: string; name: string; hint?: string }) { return <label className="block text-xs font-bold uppercase tracking-[0.16em] text-white/65">{label}{hint && <span className="normal-case tracking-normal text-white/35"> · {hint}</span>}<input name={name} className={inputClass} {...props} /></label>; }
function SelectField({ label, name }: { label: string; name: string; required?: boolean }) { return <label className="block text-xs font-bold uppercase tracking-[0.16em] text-white/65">{label}<select name={name} required defaultValue="" className={inputClass}><option value="" disabled>Select emirate</option>{emirates.map((emirate) => <option key={emirate} value={emirate}>{emirate}</option>)}</select></label>; }
function OrderSummary({ items, subtotalCents }: { items: ReturnType<typeof useCartStore.getState>["items"]; subtotalCents: number }) { const deliveryCents = getDeliveryCents(subtotalCents); const totalCents = getOrderTotalCents(subtotalCents); return <div className="rounded-2xl border border-white/15 bg-white/[0.035] p-5 sm:p-6"><h2 className="text-sm font-bold uppercase tracking-[0.2em] text-white">Order summary</h2><ul className="mt-5 divide-y divide-white/10">{items.map((item) => { const product = getProductBySlug(item.productSlug); const name = product?.name ?? item.productName; const imageUrl = product?.imageUrl ?? item.imageUrl; const priceCents = product?.priceCents ?? item.priceCents; return <li key={`${item.productSlug}-${item.sizeLabel}`} className="flex gap-3 py-4 first:pt-0"><div className="relative h-16 w-14 shrink-0 overflow-hidden rounded-lg bg-white/5"><Image src={imageUrl} alt={name} fill sizes="56px" className="object-cover" /></div><div className="min-w-0 flex-1"><p className="text-sm font-bold text-white">{name}</p><p className="mt-1 text-xs font-medium text-white/50">Qty {item.qty}{item.sizeLabel ? ` · ${item.sizeLabel}` : ""}</p></div><div className="text-right text-sm font-bold text-white"><Price cents={priceCents * item.qty} /><p className="mt-1 text-[10px] font-medium text-white/40"><Price cents={priceCents} /> each</p></div></li>; })}</ul><div className="mt-4 space-y-3 border-t border-white/10 pt-4 text-sm font-medium"><div className="flex justify-between text-white/60"><span>Subtotal</span><Price cents={subtotalCents} /></div><div className="flex justify-between text-white/60"><span>Delivery</span>{deliveryCents === 0 ? <span className="font-bold text-white">Free</span> : <Price cents={deliveryCents} />}</div><p className="text-xs leading-5 text-white/45">Free delivery on orders of AED 150 or more.</p><div className="flex justify-between border-t border-white/10 pt-4 text-base font-extrabold text-white"><span>Total on delivery</span><Price cents={totalCents} /></div></div></div>; }
function EmptyCheckout() { return <div className="mx-auto flex min-h-[60vh] max-w-md flex-col items-center justify-center px-6 text-center"><PackageCheck className="h-10 w-10 text-white/70" /><h1 className="mt-5 text-2xl font-extrabold">Your cart is empty</h1><p className="mt-2 text-sm font-medium leading-6 text-white/55">Add something you love, then return here for a simple cash-on-delivery checkout.</p><Link href="/shop" className="mt-6 rounded-full bg-white px-6 py-3 text-xs font-extrabold uppercase tracking-[0.16em] text-black">Browse the shop</Link></div>; }
