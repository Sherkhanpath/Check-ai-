import { apiBase, apiRequest, getAccessToken } from "@/lib/api";
import type {
  ChatAttachment,
  ChatConversation,
  ChatConversationDetail,
  ChatMessage,
  ChatMode,
  ChatProjectContext,
  ChatStatus,
  StreamEvent,
} from "@/types/chat";

export const chatService = {
  status: () => apiRequest<ChatStatus>("/api/v1/chat/status"),
  context: (projectId: string) =>
    apiRequest<ChatProjectContext>(`/api/v1/chat/context/${projectId}`),
  list: (query?: string) =>
    apiRequest<ChatConversation[]>(
      `/api/v1/chat/conversations${query ? `?q=${encodeURIComponent(query)}` : ""}`,
    ),
  create: (payload: {
    title?: string;
    mode?: ChatMode;
    project_id?: string | null;
    document_id?: string | null;
    analysis_id?: string | null;
    requirement_id?: string | null;
    snapshot_id?: string | null;
  }) =>
    apiRequest<ChatConversation>("/api/v1/chat/conversations", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  get: (id: string) =>
    apiRequest<ChatConversationDetail>(`/api/v1/chat/conversations/${id}`),
  update: (
    id: string,
    payload: Partial<{
      title: string;
      mode: ChatMode;
      project_id: string | null;
      document_id: string | null;
      analysis_id: string | null;
      requirement_id: string | null;
      snapshot_id: string | null;
    }>,
  ) =>
    apiRequest<ChatConversation>(`/api/v1/chat/conversations/${id}`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    }),
  remove: (id: string) =>
    apiRequest<void>(`/api/v1/chat/conversations/${id}`, { method: "DELETE" }),
  messages: (id: string) =>
    apiRequest<ChatMessage[]>(`/api/v1/chat/conversations/${id}/messages`),
  cancel: (id: string) =>
    apiRequest<{ cancelled: boolean }>(`/api/v1/chat/conversations/${id}/cancel`, {
      method: "POST",
      body: JSON.stringify({}),
    }),
  attach: async (id: string, file: File) => {
    const form = new FormData();
    form.append("file", file);
    return apiRequest<ChatAttachment>(`/api/v1/chat/conversations/${id}/attachments`, {
      method: "POST",
      body: form,
      timeoutMs: 120000,
    });
  },
};

export async function streamChat(
  conversationId: string,
  payload: {
    content: string;
    mode?: ChatMode;
    client_request_id: string;
    confirm_action?: boolean;
    project_id?: string | null;
    document_id?: string | null;
    analysis_id?: string | null;
    requirement_id?: string | null;
    snapshot_id?: string | null;
  },
  onEvent: (event: StreamEvent) => void,
  signal?: AbortSignal,
) {
  const headers = new Headers({ "Content-Type": "application/json" });
  const token = getAccessToken();
  if (token) headers.set("Authorization", `Bearer ${token}`);
  const response = await fetch(
    `${apiBase()}/api/v1/chat/conversations/${conversationId}/stream`,
    {
      method: "POST",
      headers,
      credentials: "include",
      body: JSON.stringify(payload),
      signal,
    },
  );
  if (!response.ok || !response.body) {
    throw new Error("The chat stream could not be started.");
  }
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const parts = buffer.split("\n\n");
    buffer = parts.pop() || "";
    for (const part of parts) {
      const lines = part.split("\n");
      const eventLine = lines.find((line) => line.startsWith("event:"));
      const dataLine = lines.find((line) => line.startsWith("data:"));
      if (!eventLine || !dataLine) continue;
      const event = eventLine.slice(6).trim();
      const data = JSON.parse(dataLine.slice(5).trim()) as StreamEvent["data"];
      onEvent({ event, data } as StreamEvent);
    }
  }
}
