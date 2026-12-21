"use client";
import { useState } from "react";
import Link from "next/link";
import {
  Folder,
  FileCode,
  CircleCheck,
  Plug,
  ArrowRight,
  LoaderCircle,
} from "lucide-react";
import { toast } from "sonner";
import type { Connection } from "@/types";
import { projectService } from "@/services";
import { useData } from "@/hooks/useData";
import { useProject } from "@/components/layout/Shell";
import { Button } from "@/components/ui/button";
import { PageHeader, Loading } from "@/components/ui";
import { ApiError } from "@/lib/api";

function FileTree({ tree }: { tree: Connection["tree"] }) {
  return (
    <div className="mt-4 font-mono text-sm">
      {Object.entries(tree).map(([folder, files]) => (
        <details key={folder} open className="py-1">
          <summary>
            <Folder className="inline text-indigo-500 mr-2" size={17} />
            {folder}
          </summary>
          {files.map((f) => (
            <p className="ml-6 pl-4 py-1 border-l" key={f}>
              <FileCode className="inline mr-2" size={15} />
              {f}
            </p>
          ))}
        </details>
      ))}
    </div>
  );
}

export default function Connect() {
  const loaded = useData(projectService.get),
    [busy, set] = useState(false),
    [result, save] = useState<Connection>(),
    [error, fail] = useState(""),
    [snapshot, setSnapshot] = useState<File>(),
    { update, brd } = useProject();
  if (loaded.loading) return <Loading />;
  if (loaded.error || !loaded.data)
    return (
      <section className="card">
        <h1>Project connection unavailable</h1>
        <p>{loaded.error || "Unable to load projects."}</p>
      </section>
    );
  const data = loaded.data;
  const detected = result ?? data;
  return (
    <>
      <PageHeader
        title="Project Connect"
        sub="Create a project and upload a source ZIP. A typed folder path is not readable by the API."
      />
      <div className="grid md:grid-cols-[1.3fr_1fr] gap-6 items-start">
        <form
          className="card space-y-5"
          noValidate
          onSubmit={async (e) => {
            e.preventDefault();
            const form = new FormData(e.currentTarget),
              read = (k: string) => String(form.get(k) || "").trim();
            const p = {
              name: read("name"),
              path: read("path"),
              frontend: read("frontend"),
              backend: read("backend"),
            };
            const invalid = (msg: string) => {
              fail(msg);
              toast.error(msg);
            };
            if (!p.name) return invalid("Enter a project name.");
            if (!snapshot && !detected.snapshotId)
              return invalid("Upload a source ZIP. The API cannot read a browser folder path.");
            set(true);
            try {
              const c = await projectService.connect({ ...p, snapshot });
              save(c);
              update(c.project, brd);
              toast.success(
                c.snapshotId
                  ? "Project saved and source snapshot uploaded"
                  : "Project saved. Upload a snapshot before analysis.",
              );
            } catch (err) {
              invalid(
                err instanceof ApiError
                  ? err.message
                  : "Connection failed. Check your project details.",
              );
            } finally {
              set(false);
            }
          }}
        >
          <h2>Project details</h2>
          <label className="block">
            Project Name
            <input required disabled={busy} name="name" defaultValue={data.project.name} />
          </label>
          <label className="block">
            Local Folder Path
            <input disabled={busy} name="path" defaultValue={data.project.path} />
          </label>
          <p className="muted">
            This path is stored for reference only. Upload a ZIP of the source files for analysis.
          </p>
          <label className="block">
            Frontend URL
            <input disabled={busy} name="frontend" defaultValue={data.project.frontend} />
          </label>
          <label className="block">
            Backend URL
            <input disabled={busy} name="backend" defaultValue={data.project.backend} />
          </label>
          <label className="block">
            Source snapshot ZIP
            <input
              disabled={busy}
              type="file"
              accept=".zip"
              onChange={(event) => setSnapshot(event.target.files?.[0])}
            />
          </label>
          {error && (
            <div role="alert" className="Missing">
              {error}
            </div>
          )}
          <Button disabled={busy}>
            {busy ? <LoaderCircle className="animate-spin" /> : <Plug size={18} />}
            {busy ? "Saving…" : "Save project"}
          </Button>
          {result && (
            <div className="space-y-3 border-t pt-5">
              <div className="Matched flex gap-2">
                <CircleCheck size={18} />
                Connection status: {result.project.connectionStatus}
              </div>
              {result.notes.map((note) => (
                <p key={note}>{note}</p>
              ))}
              <Button asChild>
                <Link href="/brd-upload">
                  Continue to BRD Upload <ArrowRight size={16} />
                </Link>
              </Button>
            </div>
          )}
        </form>
        <section className="card">
          <h2>Indexed snapshot</h2>
          <p className="mt-4">{detected.files} source files available</p>
          <h2 className="border-t pt-5">File tree preview</h2>
          {Object.keys(detected.tree).length ? (
            <FileTree tree={detected.tree} />
          ) : (
            <p className="mt-4">No snapshot has been uploaded yet.</p>
          )}
        </section>
      </div>
    </>
  );
}
