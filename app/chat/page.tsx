"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { History, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Markdown } from "@/components/chat/markdown";
import {
  Bubble,
  BubbleContent,
  Message,
  MessageContent,
} from "@/components/ai-elements/message";
import {
  MessageScroller,
  MessageScrollerButton,
  MessageScrollerContent,
  MessageScrollerItem,
  MessageScrollerProvider,
  MessageScrollerViewport,
} from "@/components/ai-elements/message-scroller";
import { PromptInput } from "@/components/ai-elements/prompt-input";
import { Sources } from "@/components/ai-elements/sources";
import { Suggestion } from "@/components/ai-elements/suggestion";
import { ToolTrace } from "@/components/ai-elements/tool";
import { Button } from "@/components/ui/button";
import { ApiError } from "@/lib/api";
import { chatService, streamChat } from "@/lib/chat";
import { projectService } from "@/services";
import type { Project } from "@/types";
import type {
  ChatCitation,
  ChatConversation,
  ChatMessage,
  ChatMode,
  ChatProjectContext,
  ChatStatus,
} from "@/types/chat";

const SUGGESTIONS = [
  ["Understand my project", "Explain the architecture and main modules of my selected project."],
  ["Analyze my BRD", "Summarize the business requirements in my selected document."],
  ["Find missing requirements", "Show requirements that are missing or not yet verified."],
  ["Investigate evidence", "Explain the evidence behind a requirement's current status."],
  ["Review implementation", "Identify requirements that may not be fully implemented."],
  ["Generate a summary", "Summarize the latest analysis and highlight important findings."],
] as const;

const MODES: { id: ChatMode; label: string }[] = [
  { id: "ask", label: "Ask" },
  { id: "analyze", label: "Analyze" },
  { id: "review", label: "Review" },
  { id: "generate", label: "Generate" },
];

type LiveTool = { id: string; name: string; status: string };

export default function ChatPage() {
  const [status, setStatus] = useState<ChatStatus>();
  const [projects, setProjects] = useState<Project[]>([]);
  const [projectId, setProjectId] = useState("");
  const [context, setContext] = useState<ChatProjectContext>();
  const [documentId, setDocumentId] = useState("");
  const [analysisId, setAnalysisId] = useState("");
  const [snapshotId, setSnapshotId] = useState("");
  const [mode, setMode] = useState<ChatMode>("ask");
  const [conversations, setConversations] = useState<ChatConversation[]>([]);
  const [conversationId, setConversationId] = useState<string>();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [draft, setDraft] = useState("");
  const [query, setQuery] = useState("");
  const [historyOpen, setHistoryOpen] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [liveTools, setLiveTools] = useState<LiveTool[]>([]);
  const [liveCitations, setLiveCitations] = useState<ChatCitation[]>([]);
  const [streamingText, setStreamingText] = useState("");
  const [attachments, setAttachments] = useState<{ name: string; status: string }[]>([]);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [pendingPrompt, setPendingPrompt] = useState("");
  const abortRef = useRef<AbortController | null>(null);

  const selectedProject = projects.find((item) => item.id === projectId);
  const selectedDocument = context?.documents.find((item) => item.id === documentId);
  const selectedAnalysis = context?.analyses.find((item) => item.id === analysisId);

  const loadHistory = useCallback(async (search?: string) => {
    const items = await chatService.list(search);
    setConversations(items);
  }, []);

  useEffect(() => {
    void Promise.all([
      chatService.status().then(setStatus).catch(() =>
        setStatus({
          provider_configured: false,
          provider: null,
          model: null,
          ai_service_reachable: false,
          detail: "The AI service is unavailable.",
        }),
      ),
      projectService.list().then(setProjects),
      loadHistory(),
    ]).catch((err: unknown) => {
      setError(err instanceof Error ? err.message : "Chat could not be loaded.");
    });
  }, [loadHistory]);

  useEffect(() => {
    if (!projectId) {
      setContext(undefined);
      return;
    }
    void chatService
      .context(projectId)
      .then((payload) => {
        setContext(payload);
        setDocumentId((current) => current || payload.documents[0]?.id || "");
        setAnalysisId((current) => current || payload.analyses[0]?.id || "");
        setSnapshotId((current) => current || payload.snapshots[0]?.id || "");
      })
      .catch((err: unknown) => {
        toast.error(err instanceof Error ? err.message : "Project context could not be loaded.");
      });
  }, [projectId]);

  async function openConversation(id: string) {
    try {
      const detail = await chatService.get(id);
      setConversationId(detail.id);
      setMessages(detail.messages);
      setMode((detail.mode as ChatMode) || "ask");
      setProjectId(detail.project_id || "");
      setDocumentId(detail.selected_document_id || "");
      setAnalysisId(detail.selected_analysis_run_id || "");
      setSnapshotId(detail.selected_snapshot_id || "");
      setHistoryOpen(false);
      setStreamingText("");
      setLiveTools([]);
      setLiveCitations([]);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Conversation could not be opened.");
    }
  }

  async function ensureConversation() {
    if (conversationId) return conversationId;
    const created = await chatService.create({
      mode,
      project_id: projectId || null,
      document_id: documentId || null,
      analysis_id: analysisId || null,
      snapshot_id: snapshotId || null,
    });
    setConversationId(created.id);
    await loadHistory();
    return created.id;
  }

  async function persistContext(id: string) {
    await chatService.update(id, {
      mode,
      project_id: projectId || null,
      document_id: documentId || null,
      analysis_id: analysisId || null,
      snapshot_id: snapshotId || null,
    });
  }

  async function send(content: string, confirmAction = false) {
    const text = content.trim();
    if (!text || sending) return;
    if (text.toLowerCase().includes("run an analysis") && !confirmAction) {
      setPendingPrompt(text);
      setConfirmOpen(true);
      return;
    }
    setError("");
    setSending(true);
    setStreamingText("");
    setLiveTools([]);
    setLiveCitations([]);
    const localUser: ChatMessage = {
      id: `local-${Date.now()}`,
      conversation_id: conversationId || "",
      role: "user",
      content: text,
      message_status: "completed",
      sequence_number: messages.length + 1,
      model_name: null,
      provider_name: null,
      error_code: null,
      created_at: new Date().toISOString(),
      completed_at: new Date().toISOString(),
      citations: [],
      tool_calls: [],
    };
    setMessages((current) => [...current, localUser]);
    setDraft("");
    try {
      const id = await ensureConversation();
      await persistContext(id);
      const controller = new AbortController();
      abortRef.current = controller;
      await streamChat(
        id,
        {
          content: text,
          mode,
          client_request_id: crypto.randomUUID(),
          confirm_action: confirmAction,
          project_id: projectId || null,
          document_id: documentId || null,
          analysis_id: analysisId || null,
          snapshot_id: snapshotId || null,
        },
        (event) => {
          if (event.event === "tool.started") {
            setLiveTools((current) => [
              ...current,
              {
                id: String(event.data.id || event.data.tool_name),
                name: String(event.data.tool_name || "tool"),
                status: "running",
              },
            ]);
          }
          if (event.event === "tool.completed" || event.event === "tool.failed") {
            setLiveTools((current) =>
              current.map((item) =>
                item.id === String(event.data.id)
                  ? { ...item, status: String(event.data.status || event.event) }
                  : item,
              ),
            );
          }
          if (event.event === "assistant.status" && event.data.status === "needs_confirmation") {
            setConfirmOpen(true);
            setPendingPrompt(text);
          }
          if (event.event === "citation.added") {
            setLiveCitations((current) => [...current, event.data]);
          }
          if (event.event === "assistant.delta" && event.data.text) {
            setStreamingText((current) => current + event.data.text);
          }
          if (event.event === "message.completed") {
            setMessages((current) => [
              ...current.filter((item) => !item.id.startsWith("local-")),
              event.data,
            ]);
            void chatService.get(id).then((detail) => setMessages(detail.messages));
            setStreamingText("");
            setLiveTools([]);
            setLiveCitations([]);
          }
          if (event.event === "message.cancelled") {
            setStreamingText("");
          }
        },
        controller.signal,
      );
      await loadHistory();
    } catch (err) {
      const message =
        err instanceof ApiError
          ? err.message
          : err instanceof Error
            ? err.message
            : "The message could not be sent.";
      setError(message);
      toast.error(message);
    } finally {
      setSending(false);
      abortRef.current = null;
    }
  }

  async function stop() {
    abortRef.current?.abort();
    if (conversationId) {
      await chatService.cancel(conversationId).catch(() => undefined);
    }
    setSending(false);
  }

  async function attach(file: File) {
    try {
      const id = await ensureConversation();
      setAttachments((current) => [...current, { name: file.name, status: "uploading" }]);
      const uploaded = await chatService.attach(id, file);
      setAttachments((current) =>
        current.map((item) =>
          item.name === file.name ? { ...item, status: uploaded.processing_status } : item,
        ),
      );
      if (uploaded.document_id) setDocumentId(uploaded.document_id);
      if (uploaded.snapshot_id) setSnapshotId(uploaded.snapshot_id);
      if (projectId) setContext(await chatService.context(projectId));
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Attachment failed.");
      setAttachments((current) =>
        current.map((item) => (item.name === file.name ? { ...item, status: "failed" } : item)),
      );
    }
  }

  const empty = messages.length === 0 && !streamingText;
  const placeholder = useMemo(() => {
    if (!projectId) return "Select a project, then ask about requirements, evidence, or analysis...";
    return "Ask about your project, BRD, requirements, code evidence, or analysis...";
  }, [projectId]);

  return (
    <div className="flex min-h-[calc(100vh-140px)] flex-col gap-4 lg:flex-row">
      <aside
        className={
          "card w-full shrink-0 lg:w-72 " + (historyOpen ? "block" : "hidden lg:block")
        }
      >
        <div className="mb-4 flex items-center justify-between">
          <h2>History</h2>
          <Button
            size="icon"
            variant="ghost"
            aria-label="New conversation"
            onClick={() => {
              setConversationId(undefined);
              setMessages([]);
              setStreamingText("");
            }}
          >
            <Plus size={16} />
          </Button>
        </div>
        <input
          value={query}
          onChange={(event) => {
            setQuery(event.target.value);
            void loadHistory(event.target.value);
          }}
          placeholder="Search conversations"
          className="mb-3 w-full"
        />
        <div className="space-y-2">
          {conversations.length === 0 && <p>No conversation history yet.</p>}
          {conversations.map((item) => (
            <div key={item.id} className="flex items-start gap-2">
              <button
                type="button"
                className="min-w-0 flex-1 text-left"
                onClick={() => void openConversation(item.id)}
              >
                <strong className="block truncate">{item.title}</strong>
                <span className="muted text-xs">{item.updated_at.slice(0, 16).replace("T", " ")} UTC</span>
              </button>
              <button
                type="button"
                aria-label="Rename conversation"
                onClick={() => {
                  const title = window.prompt("Conversation title", item.title);
                  if (!title) return;
                  void chatService.update(item.id, { title }).then(() => loadHistory(query));
                }}
              >
                ✎
              </button>
              <button
                type="button"
                aria-label="Delete conversation"
                onClick={() =>
                  void chatService.remove(item.id).then(() => {
                    if (conversationId === item.id) {
                      setConversationId(undefined);
                      setMessages([]);
                    }
                    return loadHistory(query);
                  })
                }
              >
                <Trash2 size={14} />
              </button>
            </div>
          ))}
        </div>
      </aside>

      <section className="flex min-w-0 flex-1 flex-col gap-4">
        <div className="card space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h1>AI Chat</h1>
              <p>Project-aware investigation of requirements, source evidence, and analysis results.</p>
            </div>
            <div className="flex gap-2">
              <Button variant="outline" className="lg:hidden" onClick={() => setHistoryOpen((value) => !value)}>
                <History size={16} />
                History
              </Button>
              <Button
                variant="outline"
                onClick={() => {
                  setConversationId(undefined);
                  setMessages([]);
                }}
              >
                New conversation
              </Button>
            </div>
          </div>
          {status && !status.provider_configured && (
            <div className="rounded-xl border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900 dark:bg-amber-950/40 dark:text-amber-100">
              {status.detail} Configure `AI_PROVIDER` and `AI_MODEL` in the AI service. Existing project records remain available.
            </div>
          )}
          {status?.provider_configured && (
            <p className="muted text-sm">
              Provider connected: {status.provider} {status.model ? `· ${status.model}` : ""}
            </p>
          )}
          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
            <label>
              Project
              <select
                className="mt-1 w-full"
                value={projectId}
                onChange={(event) => {
                  setProjectId(event.target.value);
                  setDocumentId("");
                  setAnalysisId("");
                  setSnapshotId("");
                }}
              >
                <option value="">Select a project</option>
                {projects.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.name}
                  </option>
                ))}
              </select>
            </label>
            <label>
              BRD / document
              <select
                className="mt-1 w-full"
                value={documentId}
                onChange={(event) => setDocumentId(event.target.value)}
                disabled={!projectId}
              >
                <option value="">Select a document</option>
                {context?.documents.map((item) => (
                  <option
                    key={item.id}
                    value={item.id}
                    disabled={item.extraction_status === "failed"}
                  >
                    {item.original_filename} · {item.extraction_status} · {item.requirement_count} reqs
                  </option>
                ))}
              </select>
            </label>
            <label>
              Analysis
              <select
                className="mt-1 w-full"
                value={analysisId}
                onChange={(event) => setAnalysisId(event.target.value)}
                disabled={!projectId}
              >
                <option value="">Select an analysis</option>
                {context?.analyses.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.status} · {item.coverage ?? "n/a"}% · {item.created_at.slice(0, 10)}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Mode
              <select
                className="mt-1 w-full"
                value={mode}
                onChange={(event) => setMode(event.target.value as ChatMode)}
              >
                {MODES.map((item) => (
                  <option
                    key={item.id}
                    value={item.id}
                    disabled={item.id === "generate" && !status?.provider_configured}
                  >
                    {item.label}
                    {item.id === "generate" && !status?.provider_configured ? " · provider required" : ""}
                  </option>
                ))}
              </select>
            </label>
          </div>
          {projects.length === 0 && (
            <p>
              No projects exist yet. <Link href="/project-connect">Create a project</Link> to ask project-specific questions.
            </p>
          )}
          {projectId && context && context.documents.length === 0 && (
            <p>
              No BRD is uploaded for this project. <Link href="/brd-upload">Upload a BRD</Link>.
            </p>
          )}
          {projectId && context && context.analyses.length === 0 && (
            <p>
              No analysis run exists yet. Ask to run an analysis after a BRD and source snapshot are available.
            </p>
          )}
          <div className="flex flex-wrap gap-2">
            {selectedProject && <span className="badge">Project: {selectedProject.name}</span>}
            {selectedDocument && (
              <button type="button" className="badge" onClick={() => setDocumentId("")}>
                Document: {selectedDocument.original_filename} ×
              </button>
            )}
            {selectedAnalysis && (
              <button type="button" className="badge" onClick={() => setAnalysisId("")}>
                Analysis: {selectedAnalysis.status} ×
              </button>
            )}
            {selectedDocument?.extraction_error && (
              <span className="badge Missing">{selectedDocument.extraction_error}</span>
            )}
          </div>
        </div>

        <div className="card flex min-h-[420px] flex-1 flex-col">
          {empty ? (
            <div className="space-y-5 py-6">
              <div>
                <h2>RealityCheck AI</h2>
                <p>Understand your requirements. Investigate your implementation. Verify what your software actually delivers.</p>
                <p>Ask questions about your project, BRD, requirements, source code, implementation evidence, and analysis results.</p>
              </div>
              {!projectId && <p>Project-specific questions require a project selection.</p>}
              <div className="grid gap-3 md:grid-cols-2">
                {SUGGESTIONS.map(([title, prompt]) => (
                  <Suggestion
                    key={title}
                    title={title}
                    prompt={prompt}
                    onSelect={(value) => {
                      setDraft(value);
                      void send(value);
                    }}
                  />
                ))}
              </div>
            </div>
          ) : (
            <MessageScrollerProvider autoScroll>
              <MessageScroller>
                <MessageScrollerViewport>
                  <MessageScrollerContent>
                    {messages.map((message) => (
                      <MessageScrollerItem
                        key={message.id}
                        messageId={message.id}
                        scrollAnchor={message.role === "user"}
                      >
                        <Message align={message.role === "user" ? "end" : "start"}>
                          <MessageContent>
                            {message.role === "assistant" && (
                              <ToolTrace
                                items={message.tool_calls.map((item) => ({
                                  id: item.id,
                                  name: item.tool_name,
                                  status: item.status,
                                }))}
                              />
                            )}
                            <Bubble align={message.role === "user" ? "end" : "start"}>
                              {message.role === "assistant" ? (
                                <Markdown content={message.content} />
                              ) : (
                                <BubbleContent>{message.content}</BubbleContent>
                              )}
                            </Bubble>
                            {message.role === "assistant" && <Sources citations={message.citations} />}
                            {message.role === "assistant" && (
                              <div className="flex gap-2">
                                <button
                                  type="button"
                                  className="muted text-xs"
                                  onClick={() => void navigator.clipboard.writeText(message.content)}
                                >
                                  Copy
                                </button>
                                <button
                                  type="button"
                                  className="muted text-xs"
                                  onClick={() => {
                                    const previous = [...messages]
                                      .reverse()
                                      .find((item) => item.role === "user");
                                    if (previous) void send(previous.content);
                                  }}
                                >
                                  Regenerate
                                </button>
                              </div>
                            )}
                          </MessageContent>
                        </Message>
                      </MessageScrollerItem>
                    ))}
                    {(streamingText || liveTools.length > 0) && (
                      <MessageScrollerItem messageId="streaming">
                        <Message>
                          <MessageContent>
                            <ToolTrace items={liveTools} />
                            <Bubble>
                              <Markdown content={streamingText || "Working with the selected project records..."} />
                            </Bubble>
                            <Sources citations={liveCitations} />
                          </MessageContent>
                        </Message>
                      </MessageScrollerItem>
                    )}
                  </MessageScrollerContent>
                </MessageScrollerViewport>
                <MessageScrollerButton />
              </MessageScroller>
            </MessageScrollerProvider>
          )}
        </div>

        <PromptInput
          value={draft}
          onChange={setDraft}
          onSubmit={() => void send(draft)}
          onStop={() => void stop()}
          onAttach={(file) => void attach(file)}
          sending={sending}
          placeholder={placeholder}
          attachments={attachments}
          onRemoveAttachment={(index) =>
            setAttachments((current) => current.filter((_, itemIndex) => itemIndex !== index))
          }
          error={error}
        />
      </section>

      {confirmOpen && (
        <dialog open className="card max-w-lg">
          <h2>Confirm analysis</h2>
          <p>Starting analysis creates a real analysis job for the selected project. Continue?</p>
          <div className="mt-4 flex justify-end gap-2">
            <Button variant="outline" onClick={() => setConfirmOpen(false)}>
              Cancel
            </Button>
            <Button
              onClick={() => {
                setConfirmOpen(false);
                void send(pendingPrompt || "Run an analysis on this project.", true);
              }}
            >
              Confirm
            </Button>
          </div>
        </dialog>
      )}
    </div>
  );
}
