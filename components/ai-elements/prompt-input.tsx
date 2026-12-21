"use client";
import { Paperclip, Send, Square } from "lucide-react";
import { useRef, type FormEvent, type KeyboardEvent } from "react";
import { Button } from "@/components/ui/button";

export function PromptInput({
  value,
  onChange,
  onSubmit,
  onStop,
  onAttach,
  disabled,
  sending,
  placeholder,
  attachments,
  onRemoveAttachment,
  error,
}: {
  value: string;
  onChange: (value: string) => void;
  onSubmit: () => void;
  onStop: () => void;
  onAttach: (file: File) => void;
  disabled?: boolean;
  sending?: boolean;
  placeholder: string;
  attachments: { name: string; status: string }[];
  onRemoveAttachment: (index: number) => void;
  error?: string;
}) {
  const fileRef = useRef<HTMLInputElement>(null);
  function handleKey(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      if (!sending && value.trim()) onSubmit();
    }
  }
  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (!sending && value.trim()) onSubmit();
  }
  return (
    <form onSubmit={handleSubmit} className="card space-y-3">
      {attachments.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {attachments.map((item, index) => (
            <span key={`${item.name}-${index}`} className="badge">
              {item.name} · {item.status}
              <button type="button" className="ml-2" onClick={() => onRemoveAttachment(index)}>
                Remove
              </button>
            </span>
          ))}
        </div>
      )}
      <div className="flex items-end gap-2 rounded-2xl border p-2">
        <input
          ref={fileRef}
          type="file"
          className="hidden"
          accept=".pdf,.docx,.zip"
          onChange={(event) => {
            const file = event.target.files?.[0];
            if (file) onAttach(file);
            event.target.value = "";
          }}
        />
        <Button
          type="button"
          size="icon"
          variant="ghost"
          aria-label="Attach file"
          disabled={disabled || sending}
          onClick={() => fileRef.current?.click()}
        >
          <Paperclip size={18} />
        </Button>
        <textarea
          value={value}
          onChange={(event) => onChange(event.target.value)}
          onKeyDown={handleKey}
          disabled={disabled}
          rows={2}
          maxLength={8000}
          placeholder={placeholder}
          className="min-h-[64px] flex-1 resize-none bg-transparent outline-none"
        />
        {sending ? (
          <Button type="button" variant="outline" onClick={onStop} aria-label="Stop generation">
            <Square size={16} />
            Stop
          </Button>
        ) : (
          <Button type="submit" disabled={disabled || !value.trim()} aria-label="Send message">
            <Send size={16} />
            Send
          </Button>
        )}
      </div>
      {error && <p className="text-sm text-rose-600">{error}</p>}
    </form>
  );
}
