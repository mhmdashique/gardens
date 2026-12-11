"use client";

import { useState } from "react";
import { Check, Copy } from "lucide-react";

export function CopyButton({
  value,
  label,
  className = "",
}: {
  value: string;
  label?: string;
  className?: string;
}) {
  const [copied, setCopied] = useState(false);

  const copy = async (event: React.MouseEvent<HTMLButtonElement>) => {
    // Inline copy buttons often sit inside clickable rows or links.
    event.stopPropagation();
    event.preventDefault();
    try {
      await navigator.clipboard.writeText(value);
    } catch {
      const textarea = document.createElement("textarea");
      textarea.value = value;
      textarea.style.position = "fixed";
      textarea.style.opacity = "0";
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand("copy");
      document.body.removeChild(textarea);
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 1600);
  };

  return (
    <button
      type="button"
      onClick={copy}
      aria-label={`Copy ${label || value}`}
      title={copied ? "Copied" : `Copy ${label || value}`}
      className={`inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[var(--gn-text-muted)] transition hover:bg-[var(--gn-mint)] hover:text-[var(--gn-text)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--gn-accent)]/40 ${className}`}
    >
      {copied ? (
        <Check className="h-3 w-3 text-[var(--gn-primary)]" />
      ) : (
        <Copy className="h-3 w-3" />
      )}
    </button>
  );
}
