"use client";
import { useState, useRef } from "react";
import { CloudUpload } from "lucide-react";
export function UploadDropzone({ select }: { select: (file: File) => void }) {
  const [drag, set] = useState(false),
    input = useRef<HTMLInputElement>(null);
  return (
    <>
      <input
        type="file"
        hidden
        ref={input}
        accept=".pdf,.docx"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) select(f);
          e.target.value = "";
        }}
      />
      <button
        onClick={() => input.current?.click()}
        onDragOver={(e) => {
          e.preventDefault();
          set(true);
        }}
        onDragLeave={() => set(false)}
        onDrop={(e) => {
          e.preventDefault();
          set(false);
          const f = e.dataTransfer.files[0];
          if (f) select(f);
        }}
        className={
          "card w-full py-20 border-2 border-dashed border-indigo-400 hover:bg-indigo-500/10 transition " +
          (drag ? "bg-indigo-500/15" : "")
        }
      >
        <CloudUpload size={44} className="mx-auto mb-5 text-indigo-500" />
        <strong className="text-lg">Drop your BRD here or browse files</strong>
        <span className="muted block mt-2">PDF or DOCX</span>
      </button>
    </>
  );
}
export function StepProgress({
  steps,
  done = false,
  current,
  progress,
}: {
  steps: string[];
  done?: boolean;
  current?: string;
  progress?: number;
}) {
  const index = Math.max(
    0,
    steps.findIndex((step) => step === current),
  );
  const width = done ? 100 : (progress ?? ((index + 1) * 100) / steps.length);
  return (
    <div role="status">
      <strong>{done ? "Done" : current || steps[0]}</strong>
      <div className="rounded-full h-2 bg-indigo-500/15 mt-3">
        <div
          className="rounded-full bg-indigo-500 h-full transition-all duration-500"
          style={{ width: `${Math.min(width, 100)}%` }}
        />
      </div>
    </div>
  );
}
