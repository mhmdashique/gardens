"use client";

import { useState } from "react";
import Link from "next/link";
import { Sparkles, ArrowRight } from "lucide-react";
import { Container } from "@/components/ui/container";

export default function PlantFinderPage() {
  const [light, setLight] = useState("low");
  const [space, setSpace] = useState("indoor");

  const recommendedCategory =
    space === "terrace" ? "grow-bags" : light === "bright" ? "outdoor-plants" : "indoor-plants";

  return (
    <Container className="py-20 lg:py-28">
      <div className="rounded-3xl border border-[var(--gn-border)] bg-[var(--gn-surface)] p-8">
        <div className="flex items-center gap-2 text-sm font-semibold text-[var(--gn-accent)]">
          <Sparkles className="h-4 w-4" /> Plant Finder Quiz
        </div>
        <h1 className="mt-2 text-3xl font-bold text-[var(--gn-primary)]">
          Find Your Perfect Plant
        </h1>

        <div className="mt-6 space-y-5">
          <div>
            <p className="text-sm font-semibold">1. Where will you keep it?</p>
            <div className="mt-2 grid grid-cols-3 gap-2">
              {[
                { id: "indoor", label: "Indoors / Desk" },
                { id: "balcony", label: "Balcony" },
                { id: "terrace", label: "Terrace Garden" },
              ].map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setSpace(opt.id)}
                  className={`rounded-xl border px-3 py-2.5 text-xs font-semibold ${
                    space === opt.id
                      ? "border-[var(--gn-primary)] bg-[var(--gn-surface-sage)] text-[var(--gn-primary)]"
                      : "border-[var(--gn-border)]"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <p className="text-sm font-semibold">2. How much sunlight does the spot get?</p>
            <div className="mt-2 grid grid-cols-2 gap-2">
              {[
                { id: "low", label: "Low / Indirect Light" },
                { id: "bright", label: "Direct Sunlight (4+ hrs)" },
              ].map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setLight(opt.id)}
                  className={`rounded-xl border px-3 py-2.5 text-xs font-semibold ${
                    light === opt.id
                      ? "border-[var(--gn-primary)] bg-[var(--gn-surface-sage)] text-[var(--gn-primary)]"
                      : "border-[var(--gn-border)]"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <Link
            href={`/categories/${recommendedCategory}`}
            className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-[var(--gn-primary)] py-3.5 text-sm font-semibold text-white"
          >
            See Matching Recommendations <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>
    </Container>
  );
}
