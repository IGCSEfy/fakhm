"use client";

import { usePathname } from "next/navigation";
import NavMenu from "@/components/ui/menu-hover-effects";
import { SiteFooter } from "@/components/site-footer";
import CartDrawer from "@/components/cart-drawer";

type SearchItem = { label: string; href: string; meta: string };

export default function SiteChrome({
  children,
  searchItems,
}: {
  children: React.ReactNode;
  searchItems: SearchItem[];
}) {
  const pathname = usePathname();
  const isCheckout = pathname.startsWith("/checkout");

  if (isCheckout) return <>{children}</>;

  return (
    <>
      <NavMenu searchItems={searchItems} />
      <div className="border-b border-white/10 bg-white/[0.03] px-4 py-2 text-center text-[10px] font-bold uppercase tracking-[0.14em] text-white/65 sm:text-xs">
        Free UAE delivery on orders of AED 150+ <span className="mx-2 text-white/25">·</span> AED 15 delivery below AED 150
      </div>
      {children}
      <SiteFooter />
      <CartDrawer />
    </>
  );
}
