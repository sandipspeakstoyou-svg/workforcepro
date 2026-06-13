"use client";

import { useEffect, useRef, useState, type ReactNode, type Ref } from "react";

/** Scroll-reveal animation direction. */
type RevealVariant = "up" | "left" | "right" | "zoom" | "blur";

type RevealProps = {
  children: ReactNode;
  /** Stagger delay in milliseconds before the element animates in. */
  delay?: number;
  /** Animation style as the element scrolls into view. */
  variant?: RevealVariant;
  /** Optional wrapper element tag. Defaults to a div. */
  as?: "div" | "section" | "li";
  className?: string;
};

export function Reveal({ children, delay = 0, variant = "up", as = "div", className = "" }: RevealProps) {
  const ref = useRef<HTMLElement | null>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const node = ref.current;
    if (!node) return;

    if (typeof IntersectionObserver === "undefined") {
      setVisible(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setVisible(true);
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: "0px 0px -8% 0px" }
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  const Tag = as;
  const classes = `reveal reveal-${variant} ${visible ? "is-visible" : ""} ${className}`.trim();

  return (
    <Tag
      ref={ref as Ref<HTMLDivElement & HTMLLIElement>}
      className={classes}
      style={{ transitionDelay: visible ? `${delay}ms` : "0ms" }}
    >
      {children}
    </Tag>
  );
}

export default Reveal;
