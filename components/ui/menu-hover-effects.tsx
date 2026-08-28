"use client";

import React, { useState } from "react";
import Link from "next/link";
import CartButton from "@/components/cart-button";
import AnimatedDropdown from "@/components/ui/animated-dropdown";
import {
  GooeySearchBar,
  type SearchItem,
} from "@/components/ui/animated-search-bar";

const menuItems = [
  { label: "Dhan Al Oud", href: "/dhan-al-oud" },
  { label: "Bukhoor", href: "/bukhoor" },
  { label: "About", href: "/about" },
  { label: "Contact", href: "/contact" },
];

const attarCollections = [
  { label: "Prime Collection", href: "/attars/prime-collection" },
  { label: "Musk", href: "/attars/musk" },
  { label: "Mukhalat", href: "/attars/mukhalat" },
  { label: "Dunya Collection", href: "/attars/dunya-collection" },
];

function NavLink({
  label,
  href,
  onNavigate,
}: {
  label: string;
  href: string;
  onNavigate: () => void;
}) {
  return (
    <Link
      href={href}
      className="relative inline-block group"
      onClick={onNavigate}
    >
      <span className="relative z-10 block uppercase text-white font-sans font-semibold transition-colors duration-300 group-hover:text-black text-xl py-2 px-3 md:text-base md:py-2 md:px-3 lg:text-lg lg:px-4">
        {label}
      </span>
      <span className="absolute inset-0 border-t-2 border-b-2 border-white transform scale-y-[2] opacity-0 transition-all duration-300 origin-center group-hover:scale-y-100 group-hover:opacity-100" />
      <span className="absolute top-[2px] left-0 w-full h-full bg-white transform scale-0 opacity-0 transition-all duration-300 origin-top group-hover:scale-100 group-hover:opacity-100" />
    </Link>
  );
}

export default function NavMenu({ searchItems }: { searchItems: SearchItem[] }) {
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  const closeMenus = () => {
    setIsMenuOpen(false);
  };

  return (
    <nav className="sticky top-0 z-50 w-full bg-background border-b border-white/10">
      <div className="relative flex h-16 items-center justify-between px-4 xl:h-auto xl:justify-center xl:px-6 xl:py-4">
        <button
          type="button"
          onClick={() => setIsMenuOpen((open) => !open)}
          className="z-20 -ml-2 p-2 xl:hidden"
          aria-label={isMenuOpen ? "Close menu" : "Open menu"}
          aria-expanded={isMenuOpen}
        >
          <div
            className={`w-6 h-0.5 bg-white mb-1.5 transition-transform duration-300 ${isMenuOpen ? "rotate-45 translate-y-2" : ""}`}
          />
          <div
            className={`w-6 h-0.5 bg-white mb-1.5 transition-opacity duration-300 ${isMenuOpen ? "opacity-0" : ""}`}
          />
          <div
            className={`w-6 h-0.5 bg-white transition-transform duration-300 ${isMenuOpen ? "-rotate-45 -translate-y-2" : ""}`}
          />
        </button>

        {!isMenuOpen && (
          <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 xl:hidden">
            <GooeySearchBar items={searchItems} centered />
          </div>
        )}

        <div className="hidden w-full grid-cols-[1fr_auto_1fr] items-center px-24 xl:grid">
          <ul className="flex items-center justify-end gap-1 xl:gap-4 2xl:gap-8">
            <li className="list-none">
              <NavLink label="Home" href="/" onNavigate={closeMenus} />
            </li>
            <li className="list-none">
              <AnimatedDropdown
                text="Attars"
                items={attarCollections.map((collection) => ({
                  name: collection.label,
                  link: collection.href,
                }))}
                triggerClassName="uppercase text-white font-sans font-semibold transition-colors duration-300 hover:text-black text-xl py-2 px-3 md:text-base md:py-2 md:px-3 lg:text-lg xl:px-4"
                navStyle
              />
            </li>
            <li className="list-none">
              <NavLink {...menuItems[0]} onNavigate={closeMenus} />
            </li>
          </ul>

          <div>
            <GooeySearchBar
              items={searchItems}
              centered
              pushSiblings
            />
          </div>

          <ul className="flex items-center justify-start gap-1 xl:gap-4 2xl:gap-8">
            {menuItems.slice(1).map((item) => (
              <li key={item.href} className="list-none">
                <NavLink {...item} onNavigate={closeMenus} />
              </li>
            ))}
          </ul>
        </div>

        <div className="flex items-center xl:absolute xl:right-6 xl:top-1/2 xl:-translate-y-1/2">
          <CartButton />
        </div>
      </div>

      {isMenuOpen && (
        <div className="border-t border-white/10 pb-8 pt-4 xl:hidden">
          <ul className="flex flex-col items-center space-y-2">
            <li className="list-none">
              <NavLink label="Home" href="/" onNavigate={closeMenus} />
            </li>
            <li className="list-none">
              <AnimatedDropdown
                text="Attars"
                items={attarCollections.map((collection) => ({
                  name: collection.label,
                  link: collection.href,
                }))}
                onSelect={closeMenus}
                className="text-center"
                triggerClassName="uppercase text-white font-sans font-semibold transition-colors duration-300 hover:text-black text-xl py-2 px-3"
                navStyle
              />
            </li>
            {menuItems.map((item) => (
              <li key={item.href} className="list-none">
                <NavLink {...item} onNavigate={closeMenus} />
              </li>
            ))}
          </ul>
        </div>
      )}
    </nav>
  );
}
