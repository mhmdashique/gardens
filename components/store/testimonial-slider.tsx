"use client";

import { useState } from "react";
import { Star, ChevronLeft, ChevronRight } from "lucide-react";

const TESTIMONIALS = [
  {
    name: "Ananya Sharma",
    location: "Bengaluru",
    rating: 5,
    quote:
      "My Calathea and Areca Palm arrived in breathable sleeves with zero leaf damage. They settled into my living room within days.",
  },
  {
    name: "Rohan Deshmukh",
    location: "Pune",
    rating: 5,
    quote:
      "Ordered 5 kg of GreenNest UV-stabilized grow bags for my terrace vegetable garden. Sturdy stitching and great drainage.",
  },
  {
    name: "Meera Nair",
    location: "Kochi",
    rating: 5,
    quote:
      "Love that I could check out in under a minute without creating an account and track my order with just my phone number.",
  },
];

export function TestimonialSlider() {
  const [index, setIndex] = useState(0);
  const current = TESTIMONIALS[index];

  const prev = () => setIndex((i) => (i - 1 + TESTIMONIALS.length) % TESTIMONIALS.length);
  const next = () => setIndex((i) => (i + 1) % TESTIMONIALS.length);

  return (
    <div className="mx-auto max-w-3xl rounded-3xl border border-[#e6e3da] bg-white p-8 text-center shadow-sm sm:p-10">
      <div className="flex justify-center gap-1 text-amber-500">
        {Array.from({ length: current.rating }).map((_, idx) => (
          <Star key={idx} className="h-4 w-4 fill-amber-400 text-amber-400" />
        ))}
      </div>

      <blockquote className="mt-5 text-lg font-medium leading-relaxed text-[#172B23] sm:text-xl">
        &ldquo;{current.quote}&rdquo;
      </blockquote>

      <div className="mt-5">
        <p className="text-sm font-bold text-[#123D2B]">{current.name}</p>
        <p className="text-xs text-[#68766D]">{current.location} • Sample Customer Review</p>
      </div>

      <div className="mt-6 flex items-center justify-center gap-3">
        <button
          type="button"
          onClick={prev}
          aria-label="Previous testimonial"
          className="flex h-10 w-10 items-center justify-center rounded-full border border-[#e6e3da] text-[#123D2B] transition hover:bg-[#F7F8F2]"
        >
          <ChevronLeft className="h-4 w-4" />
        </button>
        <div className="flex gap-1.5">
          {TESTIMONIALS.map((_, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => setIndex(idx)}
              aria-label={`Go to testimonial ${idx + 1}`}
              className={`h-2 rounded-full transition-all ${
                idx === index ? "w-6 bg-[#123D2B]" : "w-2 bg-[#cfd8d1]"
              }`}
            />
          ))}
        </div>
        <button
          type="button"
          onClick={next}
          aria-label="Next testimonial"
          className="flex h-10 w-10 items-center justify-center rounded-full border border-[#e6e3da] text-[#123D2B] transition hover:bg-[#F7F8F2]"
        >
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
