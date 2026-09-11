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
      {children}
      <SiteFooter />
      <CartDrawer />
    </>
  );
}
