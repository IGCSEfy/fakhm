"use client";

import {
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
} from "react";
import Link from "next/link";
import { AnimatePresence, motion, type Variants } from "framer-motion";
import clsx from "clsx";
import styles from "./animated-search-bar.module.css";

export type SearchItem = {
  label: string;
  href?: string;
  meta?: string;
};

export const dummyData = [
  "React",
  "Vue",
  "Svelte",
  "Next.js",
  "Napier88",
  "Gatsby",
  "NewtonScript",
  "Angular",
  "Scala",
  "Groovy",
  "Haskell",
  "Lua",
  "R",
];

const defaultItems: SearchItem[] = dummyData.map((label) => ({ label }));

function GooeyFilter({ id }: { id: string }) {
  return (
    <svg className={styles.filterDefinition} aria-hidden="true">
      <defs>
        <filter id={id}>
          <feGaussianBlur in="SourceGraphic" stdDeviation="5" result="blur" />
          <feColorMatrix
            in="blur"
            type="matrix"
            values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 18 -15"
            result="goo"
          />
          <feComposite in="SourceGraphic" in2="goo" operator="atop" />
        </filter>
      </defs>
    </svg>
  );
}

function SearchIcon({ isUnsupported }: { isUnsupported: boolean }) {
  return (
    <motion.svg
      initial={{
        opacity: 0,
        scale: 0.8,
        x: -4,
        filter: isUnsupported ? "none" : "blur(5px)",
      }}
      animate={{ opacity: 1, scale: 1, x: 0, filter: "blur(0px)" }}
      exit={{
        opacity: 0,
        scale: 0.8,
        x: -4,
        filter: isUnsupported ? "none" : "blur(5px)",
      }}
      transition={{ duration: 0.55, type: "spring", bounce: 0.15 }}
      viewBox="0 0 15 15"
      aria-hidden="true"
    >
      <path
        d="M10 6.5C10 8.433 8.433 10 6.5 10C4.567 10 3 8.433 3 6.5C3 4.567 4.567 3 6.5 3C8.433 3 10 4.567 10 6.5ZM9.30884 10.0159C8.53901 10.6318 7.56251 11 6.5 11C4.01472 11 2 8.98528 2 6.5C2 4.01472 4.01472 2 6.5C8.98528 2 11 4.01472 11 6.5C11 7.56251 10.6318 8.53901 10.0159 9.30884L12.8536 12.1464C13.0488 12.3417 13.0488 12.6583 12.8536 12.8536C12.6583 13.0488 12.3417 13.0488 12.1464 12.8536L9.30884 10.0159Z"
        fillRule="evenodd"
        clipRule="evenodd"
      />
    </motion.svg>
  );
}

function LoadingIcon() {
  return (
    <svg
      className={styles.loadingIcon}
      viewBox="0 0 256 256"
      aria-label="Loading search results"
      role="status"
    >
      <g
        fill="none"
        stroke="currentColor"
        strokeLinecap="round"
        strokeWidth="20"
      >
        <line x1="128" y1="28" x2="128" y2="62" opacity="1" />
        <line x1="198" y1="58" x2="174" y2="82" opacity="0.85" />
        <line x1="228" y1="128" x2="194" y2="128" opacity="0.7" />
        <line x1="198" y1="198" x2="174" y2="174" opacity="0.55" />
        <line x1="128" y1="228" x2="128" y2="194" opacity="0.4" />
        <line x1="58" y1="198" x2="82" y2="174" opacity="0.3" />
        <line x1="28" y1="128" x2="62" y2="128" opacity="0.2" />
        <line x1="58" y1="58" x2="82" y2="82" opacity="0.1" />
      </g>
    </svg>
  );
}

function InfoIcon({ index }: { index: number }) {
  return (
    <motion.svg
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ delay: index * 0.06 + 0.15 }}
      viewBox="0 0 15 15"
      className={styles.infoIcon}
      aria-hidden="true"
      fill="currentColor"
    >
      <path
        d="M7.5 1.2a6.3 6.3 0 1 0 0 12.6 6.3 6.3 0 0 0 0-12.6Zm0 1a5.3 5.3 0 1 1 0 10.6 5.3 5.3 0 0 1 0-10.6Zm0 2.1a.75.75 0 1 0 0 1.5.75.75 0 0 0 0-1.5Zm-.9 2.4v1h.4v2.1h-.5v1h2.1v-1h-.5V7.2a.5.5 0 0 0-.5-.5h-1Z"
        fillRule="evenodd"
      />
    </motion.svg>
  );
}

const getPanelVariants = (dropOnOpen: boolean): Variants => ({
  closed: { width: 96, y: 0 },
  open: { width: 240, y: dropOnOpen ? 52 : 0 },
});

const getResultVariants = (
  index: number,
  isUnsupported: boolean,
): Variants => ({
  initial: {
    y: 0,
    scale: 0.35,
    opacity: 0,
    filter: isUnsupported ? "none" : "blur(10px)",
  },
  animate: {
    y: (index + 1) * 48,
    scale: 1,
    opacity: 1,
    filter: "blur(0px)",
  },
  exit: {
    y: isUnsupported ? 0 : -4,
    scale: 0.8,
    opacity: 0,
  },
});

function useDebounce<T>(value: T, delay: number): T {
  const [debouncedValue, setDebouncedValue] = useState(value);

  useEffect(() => {
    const timer = window.setTimeout(() => setDebouncedValue(value), delay);
    return () => window.clearTimeout(timer);
  }, [value, delay]);

  return debouncedValue;
}

export function isUnsupportedBrowser(): boolean {
  if (typeof navigator === "undefined") return false;

  const ua = navigator.userAgent.toLowerCase();
  const isSafari =
    ua.includes("safari") &&
    !ua.includes("chrome") &&
    !ua.includes("chromium") &&
    !ua.includes("android") &&
    !ua.includes("firefox");

  return isSafari || ua.includes("crios");
}

type GooeySearchBarProps = {
  items?: SearchItem[];
  className?: string;
  placeholder?: string;
  /** Move the expanded panel below its trigger row to avoid nearby controls. */
  dropOnOpen?: boolean;
  /** Keep the pill centered as it expands instead of anchoring its right edge. */
  centered?: boolean;
  /** Expand the component's layout width so adjacent navigation items move. */
  pushSiblings?: boolean;
};

export function GooeySearchBar({
  items = defaultItems,
  className,
  placeholder = "Search products...",
  dropOnOpen = false,
  centered = false,
  pushSiblings = false,
}: GooeySearchBarProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const filterId = `goo-effect-${useId().replaceAll(":", "")}`;
  const resultsId = `search-results-${useId().replaceAll(":", "")}`;
  const [isOpen, setIsOpen] = useState(false);
  const [searchText, setSearchText] = useState("");
  const [isUnsupported, setIsUnsupported] = useState(false);
  const debouncedSearchText = useDebounce(searchText, 350);

  const normalizedQuery = searchText.trim().toLowerCase();
  const normalizedDebouncedQuery = debouncedSearchText.trim().toLowerCase();
  const isLoading =
    normalizedQuery.length > 0 && normalizedQuery !== normalizedDebouncedQuery;

  const searchData = useMemo(() => {
    if (!normalizedDebouncedQuery) return [];

    return items
      .filter((item) =>
        item.label.toLowerCase().includes(normalizedDebouncedQuery),
      )
      .slice(0, 5);
  }, [items, normalizedDebouncedQuery]);

  const closeSearch = () => {
    setIsOpen(false);
    setSearchText("");
  };

  const openSearch = () => {
    setIsUnsupported(isUnsupportedBrowser());
    setIsOpen(true);
  };

  useEffect(() => {
    if (!isOpen) return;

    inputRef.current?.focus();

    const handlePointerDown = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) closeSearch();
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") closeSearch();
    };

    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen]);

  const handleSearch = (event: ChangeEvent<HTMLInputElement>) => {
    setSearchText(event.target.value);
  };

  const showEmptyResult =
    normalizedDebouncedQuery.length > 0 && !isLoading && searchData.length === 0;

  return (
    <motion.div
      ref={rootRef}
      className={clsx(styles.root, isUnsupported && styles.noGoo, className)}
      initial={false}
      animate={{ width: pushSiblings && isOpen ? 240 : 96 }}
      transition={{ duration: 0.65, type: "spring", bounce: 0.18 }}
    >
      <GooeyFilter id={filterId} />

      <motion.div
        className={clsx(styles.panel, centered && styles.centeredPanel)}
        initial={false}
        animate={isOpen ? "open" : "closed"}
        variants={getPanelVariants(dropOnOpen)}
        transition={{ duration: 0.65, type: "spring", bounce: 0.18 }}
        style={isUnsupported ? undefined : { filter: `url(#${filterId})` }}
      >
        <div
          id={resultsId}
          className={styles.results}
          role="listbox"
          aria-label="Products"
        >
          <AnimatePresence mode="popLayout">
            {searchData.map((item, index) => (
              <motion.div
                key={`${item.label}-${item.href ?? index}`}
                variants={getResultVariants(index, isUnsupported)}
                initial="initial"
                animate="animate"
                exit="exit"
                transition={{
                  duration: 0.65,
                  delay: index * 0.06,
                  type: "spring",
                  bounce: 0.3,
                }}
                className={styles.result}
                role="option"
                aria-selected="false"
              >
                {item.href ? (
                  <Link
                    href={item.href}
                    className={styles.resultLink}
                    onClick={closeSearch}
                  >
                    <InfoIcon index={index} />
                    <span className={styles.resultTitle}>{item.label}</span>
                    {item.meta && (
                      <span className={styles.resultMeta}>{item.meta}</span>
                    )}
                  </Link>
                ) : (
                  <span className={styles.resultLink}>
                    <InfoIcon index={index} />
                    <span className={styles.resultTitle}>{item.label}</span>
                  </span>
                )}
              </motion.div>
            ))}

            {showEmptyResult && (
              <motion.div
                key="empty"
                variants={getResultVariants(0, isUnsupported)}
                initial="initial"
                animate="animate"
                exit="exit"
                transition={{ duration: 0.35 }}
                className={styles.result}
              >
                <span className={styles.emptyResult}>No products found</span>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        <div className={styles.pill}>
          {isOpen ? (
            <input
              ref={inputRef}
              type="search"
              role="combobox"
              className={styles.searchInput}
              placeholder={placeholder}
              aria-label="Search products"
              aria-expanded="true"
              aria-autocomplete="list"
              aria-controls={resultsId}
              value={searchText}
              onChange={handleSearch}
            />
          ) : (
            <button
              type="button"
              className={styles.searchButton}
              onClick={openSearch}
              aria-expanded="false"
              aria-label="Open product search"
            >
              Search
            </button>
          )}

          <AnimatePresence mode="wait">
            {isOpen && (
              <motion.span
                key={isLoading ? "loading" : "search"}
                className={styles.icon}
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.8 }}
              >
                {isLoading ? (
                  <LoadingIcon />
                ) : (
                  <SearchIcon isUnsupported={isUnsupported} />
                )}
              </motion.span>
            )}
          </AnimatePresence>
        </div>
      </motion.div>
    </motion.div>
  );
}
