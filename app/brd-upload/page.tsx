"use client";
import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { FileText, Play } from "lucide-react";
import { toast } from "sonner";
import type { Upload } from "@/types";
import { UploadDropzone, StepProgress } from "@/components/upload";
import { brdService, reportService } from "@/services";
import { useProject } from "@/components/layout/Shell";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/ui";
export default function UploadPage() {
  const [file, set] = useState<File>(),
    [doc, save] = useState<Upload>(),
    [running, run] = useState(false),
    { project, update } = useProject(),
    router = useRouter(),
    live = useRef(true);
  useEffect(() => {
    live.current = true;
    return () => {
      live.current = false;
    };
  }, []);
  return (
    <>
      <PageHeader
        title="BRD Upload"
        sub="Upload a business requirements document to extract requirements."
      />
      {!file ? (
        <UploadDropzone
          select={async (f) => {
            if (!/\.(pdf|docx)$/i.test(f.name) || !f.size)
              return toast.error("Choose a non-empty PDF or DOCX file.");
            set(f);
            try {
              save(await brdService.upload(f));
            } catch {
              set(undefined);
              toast.error("Document could not be read.");
            }
          }}
        />
      ) : (
        <div className="card space-y-5">
          <div className="flex items-center gap-3">
            <FileText className="text-indigo-500 shrink-0" />
            <div>
              <strong>{file.name}</strong>
              <p>
                {Math.ceil(file.size / 1024)} KB ·{" "}
                {file.name.split(".").pop()?.toUpperCase()}
              </p>
            </div>
            {doc && !running && (
              <Button
                variant="outline"
                className="ml-auto"
                onClick={() => {
                  set(undefined);
                  save(undefined);
                }}
              >
                Replace
              </Button>
            )}
          </div>
          {running ? (
            <StepProgress
              key="run"
              steps={[
                "Scanning code",
                "Checking routes",
                "Opening localhost",
                "Matching requirements",
                "Generating report",
              ]}
            />
          ) : (
            <StepProgress
              steps={[
                "Uploading",
                "Reading document",
                "Extracting requirements",
              ]}
              done={!!doc}
            />
          )}
        </div>
      )}
      {doc && (
        <section className="card space-y-4">
          <h2>BRD Preview</h2>
          {doc.sections.map((s, i) => (
            <p key={s} className="border-t pt-3">
              {i + 1}. {s}
            </p>
          ))}
          <Button
            disabled={!project || running}
            onClick={async () => {
              if (!project) return;
              run(true);
              window.scrollTo({ top: 0, behavior: "smooth" });
              try {
                const r = await reportService.run({ project, brd: doc.name });
                update(r.project, r.brd);
                if (live.current) router.push("/report");
              } catch {
                run(false);
                toast.error("Comparison failed. Please retry.");
              }
            }}
          >
            <Play size={16} />
            {running ? "Comparing…" : "Start Comparison"}
          </Button>
        </section>
      )}
    </>
  );
}
