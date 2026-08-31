import { DocsViewer } from "@/components/DocsViewer";

export default function DocsPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">API docs</h1>
        <p className="mt-1 text-sm text-zinc-400">
          OpenAPI contracts for the admin panel and the mobile `/api/v1` API. YAML source is in{" "}
          <code className="text-zinc-300">openapi/</code>.
        </p>
      </div>
      <DocsViewer />
    </div>
  );
}
