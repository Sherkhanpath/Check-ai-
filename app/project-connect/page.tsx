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
import type { Project, Connection } from "@/types";
import { projectService } from "@/services";
import { useData } from "@/hooks/useData";
import { useProject } from "@/components/layout/Shell";
import { Button } from "@/components/ui/button";
import { PageHeader, Loading } from "@/components/ui";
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
const fields = {
  name: "Project Name",
  path: "Local Folder Path",
  frontend: "Frontend URL",
  backend: "Backend URL",
};
export default function Connect() {
  const data = useData(projectService.get),
    [busy, set] = useState(false),
    [result, save] = useState<Connection>(),
    [error, fail] = useState(""),
    { update, brd } = useProject();
  if (!data) return <Loading />;
  const detected = result ?? data;
  return (
    <>
      <PageHeader
        title="Project Connect"
        sub="Test your local project before uploading a BRD."
      />
      <div className="grid md:grid-cols-[1.3fr_1fr] gap-6 items-start">
        <form
          className="card space-y-5"
          noValidate
          onChange={() => {
            save(undefined);
            fail("");
          }}
          onSubmit={async (e) => {
            e.preventDefault();
            const form = new FormData(e.currentTarget),
              read = (k: string) => String(form.get(k)).trim();
            const p: Project = {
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
            if (!/^(?:[a-z]:[\\/]|\/).+/i.test(p.path))
              return invalid(
                "Enter an absolute path such as D:/projects/my-app.",
              );
            for (const key of ["frontend", "backend"] as const) {
              if (!URL.canParse(p[key]) || !/^https?:\/\//i.test(p[key]))
                return invalid("Enter a valid HTTP or HTTPS " + key + " URL.");
            }
            set(true);
            try {
              const c = await projectService.connect(p);
              save(c);
              update(c.project, brd);
              toast.success("Project connected");
            } catch {
              invalid("Connection failed. Check your project details.");
            } finally {
              set(false);
            }
          }}
        >
          <h2>Project details</h2>
          {(Object.keys(fields) as (keyof Project)[]).map((k) => (
            <label className="block" key={k}>
              {fields[k]}
              <input
                required
                disabled={busy}
                name={k}
                defaultValue={data.project[k]}
              />
            </label>
          ))}
          {error && (
            <div role="alert" className="Missing">
              {error}
            </div>
          )}
          <Button disabled={busy}>
            {busy ? (
              <LoaderCircle className="animate-spin" />
            ) : (
              <Plug size={18} />
            )}
            {busy ? "Testing…" : "Test Connection"}
          </Button>
          {result && (
            <div className="space-y-3 border-t pt-5">
              {[
                "Folder found",
                result.files + " files detected",
                "Frontend reachable",
                "Backend reachable",
              ].map((t) => (
                <div key={t} className="Matched flex gap-2">
                  <CircleCheck size={18} />
                  {t}
                </div>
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
          <h2>Detected stack</h2>
          <div className="flex flex-wrap gap-2 mt-4 mb-6">
            {detected.stack.map((s) => (
              <span className="badge Low" key={s}>
                {s}
              </span>
            ))}
          </div>
          <h2 className="border-t pt-5">File tree preview</h2>
          <FileTree tree={detected.tree} />
        </section>
      </div>
    </>
  );
}
