"use client";
import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { FileText, Play } from "lucide-react";
import { toast } from "sonner";
import type { JobProgress, Upload } from "@/types";
import { UploadDropzone, StepProgress } from "@/components/upload";
import { brdService, reportService } from "@/services";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/ui";
import { ApiError } from "@/lib/api";

const STAGES = [
  "DOCUMENT_EXTRACTION",
  "REQUIREMENT_EXTRACTION",
  "PROJECT_ANALYSIS",
  "CODE_INDEXING",
  "REQUIREMENT_MAPPING",
  "AI_CLASSIFICATION",
  "EVIDENCE_VALIDATION",
  "REPORT_GENERATION",
];

export default function UploadPage() {
  const [file, set] = useState<File>(),
    [doc, save] = useState<Upload>(),
    [running, run] = useState(false),
    [job, setJob] = useState<JobProgress>(),
    router = useRouter(),
    live = useRef(true);
  useEffect(() => {
    live.current = true;
    const stored = sessionStorage.getItem("activeJob");
    if (stored) {
      run(true);
      void poll(stored);
    } else {
      void brdService.latest().then((latest) => {
        if (live.current && latest) save(latest);
      }).catch(() => undefined);
    }
    return () => {
      live.current = false;
    };
  }, []);
  async function poll(jobId: string) {
    sessionStorage.setItem("activeJob", jobId);
    while (live.current) {
      let progress: JobProgress;
      try {
        progress = await reportService.job(jobId);
      } catch (error) {
        if (!live.current) return;
        run(false);
        toast.error(error instanceof ApiError ? error.message : "Job status could not be loaded.");
        return;
      }
      if (!live.current) return;
      setJob(progress);
      if (progress.status === "COMPLETED") {
        sessionStorage.removeItem("activeJob");
        router.push("/report");
        return;
      }
      if (progress.status === "FAILED" || progress.status === "CANCELLED") {
        sessionStorage.removeItem("activeJob");
        run(false);
        toast.error(progress.error || "Analysis did not complete.");
        return;
      }
      await new Promise((resolve) => setTimeout(resolve, 1200));
    }
  }
  return (
    <>
      <PageHeader
        title="BRD Upload"
        sub="Upload a business requirements document to extract requirements."
      />
      {!file && !doc && !running ? (
        <UploadDropzone
          select={async (f) => {
            if (!/\.(pdf|docx)$/i.test(f.name) || !f.size)
              return toast.error("Choose a non-empty PDF or DOCX file.");
            set(f);
            try {
              save(await brdService.upload(f));
            } catch (error) {
              set(undefined);
              toast.error(
                error instanceof ApiError
                  ? error.message
                  : "Document could not be uploaded or extracted.",
              );
            }
          }}
        />
      ) : (
        <div className="card space-y-5">
          <div className="flex items-center gap-3">
            <FileText className="text-indigo-500 shrink-0" />
            <div>
              <strong>{file?.name || doc?.name || "Analysis in progress"}</strong>
              {(file || doc) && (
                <p>
                  {Math.ceil((file?.size || doc?.size || 0) / 1024)} KB ·{" "}
                  {(file?.name || doc?.name || "").split(".").pop()?.toUpperCase()}
                </p>
              )}
            </div>
          </div>
          {running ? (
            <StepProgress
              steps={STAGES}
              current={job?.current_stage || "QUEUED"}
              progress={job?.progress || 0}
              done={job?.status === "COMPLETED"}
            />
          ) : (
            <StepProgress
              steps={["Uploading", "Extracting requirements"]}
              done={!!doc}
              current={doc ? "Extracting requirements" : "Uploading"}
            />
          )}
          {job?.message && <p>{job.message}</p>}
        </div>
      )}
      {doc && !running && (
        <section className="card space-y-4">
          <h2>Extracted requirements</h2>
          {doc.sections.map((s, i) => (
            <p key={s} className="border-t pt-3">
              {i + 1}. {s}
            </p>
          ))}
          <Button
            onClick={async () => {
              run(true);
              try {
                const started = await reportService.run({
                  documentId: doc.id,
                });
                await poll(started.jobId);
              } catch (error) {
                run(false);
                toast.error(
                  error instanceof ApiError
                    ? error.message
                    : "Analysis could not be started.",
                );
              }
            }}
          >
            <Play size={16} />
            Start Comparison
          </Button>
        </section>
      )}
    </>
  );
}
