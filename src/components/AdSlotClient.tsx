"use client";

import { useEffect, useRef } from "react";
import { readAdminNoAdsFlag } from "@/src/lib/adminNoAdsFlag";

type Props = {
  html: string;
  slotKey: string;
};

declare global {
  interface Window {
    adsbygoogle?: unknown[];
  }
}

function isAdReady(ins: HTMLElement): boolean {
  const status = (ins.getAttribute("data-ad-status") || "").toLowerCase();
  if (status === "filled" || status === "unfill-optimized") return true;
  if (ins.querySelector("iframe")) return true;
  return measureCreativeHeight(ins) > 20;
}

/** Actual creative height — never the tall empty reserve AdSense leaves behind. */
function measureCreativeHeight(ins: HTMLElement): number {
  const iframe = ins.querySelector("iframe");
  if (iframe instanceof HTMLElement) {
    const styled = Number.parseFloat(iframe.style.height);
    const attr = Number.parseFloat(iframe.getAttribute("height") || "");
    const h = Math.max(
      iframe.offsetHeight,
      iframe.scrollHeight,
      Number.isFinite(styled) ? styled : 0,
      Number.isFinite(attr) ? attr : 0,
    );
    if (h > 20) return Math.ceil(h);
  }

  let childMax = 0;
  for (const child of Array.from(ins.children)) {
    if (!(child instanceof HTMLElement)) continue;
    if (child.tagName === "SCRIPT") continue;
    childMax = Math.max(childMax, child.offsetHeight, child.scrollHeight);
  }
  if (childMax > 20) return Math.ceil(childMax);

  return 0;
}

/**
 * Keep the creative inside the column. A unit wider than the slot is scaled
 * down so the right edge stays visible. Height follows the creative.
 */
function fitWrapToAd(el: HTMLElement, ins: HTMLElement) {
  if (!isAdReady(ins)) return;

  ins.style.minHeight = "0px";
  el.style.minHeight = "0px";
  el.style.width = "100%";
  el.style.maxWidth = "100%";

  const iframe = ins.querySelector("iframe");
  let creativeH = measureCreativeHeight(ins);
  const slotW = el.clientWidth;

  if (iframe instanceof HTMLElement && slotW > 20) {
    const naturalW = iframe.offsetWidth;
    const naturalH = iframe.offsetHeight;
    if (naturalW > slotW + 2 && naturalH > 20) {
      const scale = slotW / naturalW;
      const next = `scale(${scale})`;
      creativeH = Math.round(naturalH * scale);
      if (iframe.style.transform !== next) {
        iframe.style.width = `${naturalW}px`;
        iframe.style.height = `${naturalH}px`;
        iframe.style.maxWidth = "none";
        iframe.style.transformOrigin = "top left";
        iframe.style.transform = next;
        iframe.style.position = "absolute";
        iframe.style.left = "0";
        iframe.style.top = "0";
        ins.style.position = "relative";
        ins.style.overflow = "hidden";
      }
    }
  }

  if (creativeH < 20) return;

  const reserved = el.closest(".ff-home-ad--reserve");
  if (reserved instanceof HTMLElement) reserved.style.marginBottom = "";

  // Ignore shrink and 1px noise. A real second size (placeholder → creative) still applies.
  const prev = Number(el.dataset.appliedH || 0);
  if (prev && creativeH < prev + 40) return;

  const h = `${creativeH}px`;
  el.dataset.appliedH = String(creativeH);
  el.dataset.collapsed = "";
  if (el.style.height === h && ins.style.height === h) return;

  ins.style.height = h;
  ins.style.maxHeight = "none";
  el.style.height = h;
  el.style.maxHeight = "none";
  el.style.overflow = "hidden";
  el.style.display = "block";

  const shell = el.closest(".ff-home-ad, .ff-public-ad");
  if (shell instanceof HTMLElement && !shell.classList.contains("ff-home-ad--reserve")) {
    shell.style.minHeight = "0px";
    shell.style.height = "auto";
    shell.style.display = "block";
  }
}

/** Unfilled unit must not keep a tall empty box, and must not be collapsed twice. */
function collapseEmpty(el: HTMLElement, ins: HTMLElement) {
  if (el.dataset.collapsed === "1") return;
  el.dataset.collapsed = "1";
  el.dataset.appliedH = "";
  ins.style.height = "0px";
  ins.style.minHeight = "0px";
  ins.style.maxHeight = "0px";
  ins.style.overflow = "hidden";
  el.style.height = "0px";
  el.style.minHeight = "0px";
  el.style.maxHeight = "0px";
  el.style.overflow = "hidden";
}

/**
 * Injects ad HTML and re-executes inline <script> tags.
 * Width is the column. Height follows the creative so the bottom is not cut.
 */
export function AdSlotClient({ html, slotKey }: Props) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (
      readAdminNoAdsFlag(document.cookie) ||
      document.documentElement.hasAttribute("data-admin-no-ads")
    ) {
      el.innerHTML = "";
      return;
    }
    const mobileOnly = el.closest("[data-mobile-only-ad]");
    if (mobileOnly instanceof HTMLElement) {
      const max = Number(mobileOnly.getAttribute("data-mobile-max") || 720);
      if (!window.matchMedia(`(max-width: ${max}px)`).matches) {
        el.innerHTML = "";
        return;
      }
    }
    let cancelled = false;

    el.style.display = "";
    el.style.height = "";
    el.style.maxHeight = "";
    el.style.minHeight = "";
    el.style.overflow = "";
    el.dataset.appliedH = "";
    el.dataset.collapsed = "";
    el.innerHTML = html;

    el.querySelectorAll("ins.adsbygoogle").forEach((node) => {
      if (!(node instanceof HTMLElement)) return;
      node.setAttribute("data-full-width-responsive", "true");
      const format = (node.getAttribute("data-ad-format") || "").toLowerCase();
      if (!format || format === "rectangle") {
        node.setAttribute("data-ad-format", "auto");
      }
      node.style.display = "block";
      node.style.width = "100%";
      node.style.maxWidth = "100%";
      node.style.height = "";
      node.style.minHeight = "";
      node.style.maxHeight = "";
    });

    el.querySelectorAll("script").forEach((oldScript) => {
      const src = (oldScript.getAttribute("src") || "").toLowerCase();
      if (src.includes("adsbygoogle.js")) {
        oldScript.remove();
        return;
      }
      const s = document.createElement("script");
      for (const attr of oldScript.attributes) {
        s.setAttribute(attr.name, attr.value);
      }
      s.textContent = oldScript.textContent;
      oldScript.replaceWith(s);
    });

    const pushTimer = window.setTimeout(() => {
      if (cancelled) return;
      const pending = el.querySelectorAll("ins.adsbygoogle:not([data-adsbygoogle-status])");
      if (!pending.length) return;
      window.adsbygoogle = window.adsbygoogle || [];
      pending.forEach(() => {
        try {
          window.adsbygoogle!.push({});
        } catch {
          /* already processed */
        }
      });
    }, 50);

    const ins = el.querySelector("ins.adsbygoogle");

    if (!(ins instanceof HTMLElement)) {
      return () => {
        cancelled = true;
        window.clearTimeout(pushTimer);
      };
    }

    let raf = 0;
    let ro: ResizeObserver | null = null;

    const settle = () => {
      if (cancelled) return;
      const status = (ins.getAttribute("data-ad-status") || "").toLowerCase();
      const frameNow = ins.querySelector("iframe");
      const creativeH = measureCreativeHeight(ins);
      // Google often marks a link unit unfill-optimized and draws it in a div, not an iframe.
      // Collapsing on status alone clips that 280px creative to height 0.
      if (
        (status === "unfilled" || status === "unfill-optimized") &&
        creativeH < 20 &&
        !(frameNow instanceof HTMLElement)
      ) {
        collapseEmpty(el, ins);
        return;
      }
      if (el.dataset.collapsed === "1") {
        el.dataset.collapsed = "";
        ins.style.height = "";
        ins.style.minHeight = "";
        ins.style.maxHeight = "";
        ins.style.overflow = "";
        el.style.height = "";
        el.style.minHeight = "";
        el.style.maxHeight = "";
        el.style.overflow = "";
      }
      fitWrapToAd(el, ins);
      const frame = ins.querySelector("iframe");
      if (frame instanceof HTMLElement) ro?.observe(frame);
    };

    const schedule = () => {
      if (cancelled || raf) return;
      raf = window.requestAnimationFrame(() => {
        raf = 0;
        settle();
      });
    };

    ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(() => schedule()) : null;

    // Status and new iframe only. Watching style retriggers this on our own writes and blinks the page.
    const mo = new MutationObserver(schedule);
    mo.observe(ins, {
      attributes: true,
      attributeFilter: ["data-ad-status", "data-adsbygoogle-status"],
      childList: true,
      subtree: true,
    });

    schedule();
    // One late pass if the creative arrives without a mutation. Not a resize loop.
    const late = window.setTimeout(() => {
      if (!cancelled) schedule();
    }, 3000);

    return () => {
      cancelled = true;
      mo.disconnect();
      ro?.disconnect();
      window.clearTimeout(pushTimer);
      window.clearTimeout(late);
      if (raf) window.cancelAnimationFrame(raf);
    };
  }, [html, slotKey]);

  return (
    <>
      <div
        ref={ref}
        className="ad-slot ad-slot--flush"
        data-ad-slot={slotKey}
        aria-label="Advertisement"
      />
      <style>{`
        .ad-slot.ad-slot--flush {
          display: block;
          width: 100%;
          max-width: 100%;
          min-width: 0;
          min-height: 0;
          height: auto;
          box-sizing: border-box;
          background: transparent !important;
          border: 0 !important;
          border-radius: 0 !important;
          outline: 0 !important;
          box-shadow: none !important;
          padding: 0 !important;
          margin: 0 !important;
          overflow: hidden;
        }
        .ad-slot.ad-slot--flush:empty {
          display: none;
        }
        .ad-slot.ad-slot--flush ins.adsbygoogle {
          display: block;
          width: 100% !important;
          max-width: 100%;
          min-width: 0;
          min-height: 0;
          height: auto;
          max-height: none;
          box-sizing: border-box;
          margin: 0 !important;
          padding: 0 !important;
          background: transparent !important;
        }
        .ad-slot.ad-slot--flush iframe {
          display: block;
          border: 0;
          margin: 0;
          vertical-align: bottom;
        }
        .ad-slot.ad-slot--flush img {
          display: block;
          width: 100%;
          max-width: 100%;
          height: auto;
          max-height: none;
          object-fit: contain;
          object-position: center;
        }
      `}</style>
    </>
  );
}
