import type { Metadata } from "next";
import { Suspense } from "react";
import CheckoutConfirmation from "@/components/checkout-confirmation";

export const metadata: Metadata = { title: "Order confirmed" };

export default function Page() {
  return <Suspense><CheckoutConfirmation /></Suspense>;
}
