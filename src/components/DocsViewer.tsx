"use client";

import { useEffect, useState } from "react";
import dynamic from "next/dynamic";

import "swagger-ui-react/swagger-ui.css";

const SwaggerUI = dynamic(() => import("swagger-ui-react"), { ssr: false });

type SpecKey = "admin" | "mobile";

type Specs = {
  admin: Record<string, unknown>;
  mobile: Record<string, unknown>;
};

export function DocsViewer() {
  const [specs, setSpecs] = useState<Specs | null>(null);
  const [spec, setSpec] = useState<SpecKey>("admin");
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    fetch("/api/docs")
      .then(async (res) => {
        if (!res.ok) {
          throw new Error("Could not load OpenAPI specs");
        }
        return (await res.json()) as Specs;
      })
      .then((data) => {
        if (!cancelled) setSpecs(data);
      })
      .catch(() => {
        if (!cancelled) setError("Could not load OpenAPI specs");
      });
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div className="space-y-4">
      <div className="flex gap-2">
        <button
          type="button"
          onClick={() => setSpec("admin")}
          className={`rounded-lg px-3 py-1.5 text-sm ${
            spec === "admin" ? "bg-amber-400 font-semibold text-zinc-950" : "border border-zinc-700 text-zinc-300"
          }`}
        >
          Admin APIs
        </button>
        <button
          type="button"
          onClick={() => setSpec("mobile")}
          className={`rounded-lg px-3 py-1.5 text-sm ${
            spec === "mobile" ? "bg-amber-400 font-semibold text-zinc-950" : "border border-zinc-700 text-zinc-300"
          }`}
        >
          Mobile contract
        </button>
      </div>
      {spec === "mobile" ? (
        <p className="text-sm text-zinc-400">
          Live public `/api/v1` API for the Expo app (catalogue, reports, auth).
        </p>
      ) : (
        <p className="text-sm text-zinc-400">Live cookie-authenticated APIs used by this admin panel.</p>
      )}
      {error ? <p className="text-sm text-red-400">{error}</p> : null}
      {!specs && !error ? <p className="text-sm text-zinc-400">Loading specs…</p> : null}
      {specs ? (
        <div className="overflow-hidden rounded-2xl border border-zinc-800 bg-white">
          <SwaggerUI spec={specs[spec]} withCredentials persistAuthorization />
        </div>
      ) : null}
    </div>
  );
}
