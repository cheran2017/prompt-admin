"use client";

import { useEffect, useState } from "react";

type Size = "sm" | "md" | "lg";

type Props = {
  src?: string | null;
  alt: string;
  className?: string;
  size?: Size;
  /** Wider landscape frame for example output */
  aspect?: "portrait" | "landscape";
};

const sizeClass: Record<Size, string> = {
  sm: "h-14 w-11",
  md: "h-40 w-32",
  lg: "h-48 w-full max-w-md",
};

function Placeholder({ className, label }: { className: string; label: string }) {
  return (
    <div
      className={`flex items-center justify-center rounded-lg border border-dashed border-zinc-700 bg-zinc-900/80 text-center text-[10px] text-zinc-500 ${className}`}
    >
      {label}
    </div>
  );
}

export function PromptMediaPreview({
  src,
  alt,
  className = "",
  size = "md",
  aspect = "portrait",
}: Props) {
  const [failed, setFailed] = useState(false);
  const trimmed = src?.trim() ?? "";

  useEffect(() => {
    setFailed(false);
  }, [trimmed]);

  const frame =
    aspect === "landscape"
      ? size === "sm"
        ? "h-12 w-20"
        : "h-40 w-full max-w-lg"
      : sizeClass[size];

  if (!trimmed || failed) {
    return <Placeholder className={`${frame} ${className}`} label="No image" />;
  }

  return (
    // eslint-disable-next-line @next/next/no-img-element -- admin may paste arbitrary remote URLs
    <img
      src={trimmed}
      alt={alt}
      className={`rounded-lg border border-zinc-800 object-cover ${frame} ${className}`}
      onError={() => setFailed(true)}
    />
  );
}
