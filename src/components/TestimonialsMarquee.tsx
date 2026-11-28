"use client";

import { useEffect, useMemo, useState } from "react";
import { publicPhoneModel } from "@/src/lib/publicPhoneModel";
import type { PublicTestimonial, TestimonialGame } from "@/src/server/repositories/testimonialsRepository";

type Props = {
  game: TestimonialGame;
  /** Server-prefetched approved list for this game. */
  initialItems?: PublicTestimonial[];
};

const GAME_LABEL: Record<TestimonialGame, string> = {
  bgmi: "BGMI",
  "bgmi-lite": "BGMI Air",
  pubg: "PUBG Mobile",
  "pubg-mobile-lite": "PUBG Mobile Flash",
  freefire: "Free Fire",
  "freefire-india": "Free Fire India",
  "freefire-max": "Free Fire Max",
};

function Stars({ value }: { value: number }) {
  const safe = Math.min(5, Math.max(0, Math.round(value)));
  return (
    <span className="testimonials-marquee-stars" aria-label={`${safe} out of 5 stars`}>
      {"★".repeat(safe)}
      <span className="testimonials-marquee-stars-empty">{"★".repeat(5 - safe)}</span>
    </span>
  );
}

export function TestimonialsMarquee({ game, initialItems }: Props) {
  const [items, setItems] = useState<PublicTestimonial[]>(initialItems ?? []);
  const [paused, setPaused] = useState(false);
  const [ready, setReady] = useState(initialItems !== undefined);

  useEffect(() => {
    if (initialItems !== undefined) {
      setItems(initialItems);
      setReady(true);
      return;
    }

    let cancelled = false;
    void fetch(`/api/testimonials?game=${game}`, { cache: "no-store" })
      .then(async (res) => {
        if (!res.ok) return { data: [] as PublicTestimonial[] };
        return res.json() as Promise<{ data?: PublicTestimonial[] }>;
      })
      .then((json) => {
        if (cancelled) return;
        setItems(Array.isArray(json.data) ? json.data : []);
      })
      .catch(() => {
        if (!cancelled) setItems([]);
      })
      .finally(() => {
        if (!cancelled) setReady(true);
      });

    return () => {
      cancelled = true;
    };
  }, [game, initialItems]);

  const loopItems = useMemo(
    () =>
      items.map((item, index) => ({
        ...item,
        loopKey: `${item.id}-${index}`,
      })),
    [items],
  );

  const durationSec = Math.max(28, items.length * 6);
  const gameLabel = GAME_LABEL[game];
  /** Auto-scroll only when there are 3 or more reviews. */
  const isStatic = items.length > 0 && items.length < 3;

  if (!ready) {
    return null;
  }

  if (items.length === 0) {
    return null;
  }

  return (
    <section className="testimonials-marquee" aria-label={`${gameLabel} player reviews`}>
      <div className="testimonials-marquee-head">
      </div>

      <div
        className={`testimonials-marquee-viewport${paused ? " is-paused" : ""}${isStatic ? " is-static" : ""}`}
        onMouseEnter={() => setPaused(true)}
        onMouseLeave={() => setPaused(false)}
        onTouchStart={() => setPaused(true)}
        onTouchEnd={() => setPaused(false)}
      >
        <div
          className={`testimonials-marquee-track${isStatic ? " is-static" : ""}`}
          style={isStatic ? undefined : { animationDuration: `${durationSec}s` }}
        >
          {loopItems.map((item) => {
            const phone = publicPhoneModel(item.phoneModel);
            return (
              <article className="testimonials-marquee-card" key={item.loopKey}>
                <div className="testimonials-marquee-card-top">
                  <Stars value={item.rating} />
                  <span className="testimonials-marquee-game">
                    {GAME_LABEL[item.game] ?? item.game}
                  </span>
                </div>
                <p className="testimonials-marquee-message">{item.message}</p>
                <div className="testimonials-marquee-meta">
                  <strong>{item.name}</strong>
                  {phone ? <span>· {phone}</span> : null}
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
