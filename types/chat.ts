export type ChatMode = "ask" | "analyze" | "review" | "generate";

export type ChatStatus = {
  provider_configured: boolean;
  provider: string | null;
  model: string | null;
  ai_service_reachable: boolean;
  detail: string;
};

export type ChatConversation = {
  id: string;
  workspace_id: string;
  project_id: string | null;
  user_id: string;
  title: string;
  mode: ChatMode | string;
  selected_document_id: string | null;
  selected_analysis_run_id: string | null;
  selected_requirement_id: string | null;
  selected_snapshot_id: string | null;
  created_at: string;
  updated_at: string;
};

export type ChatCitation = {
  id: string;
  source_type: string;
  source_record_id: string;
  citation_label: string;
  href: string | null;
  source_metadata: Record<string, unknown>;
};

export type ChatToolCall = {
  id: string;
  tool_name: string;
  status: string;
  input_metadata: Record<string, unknown>;
  output_metadata: Record<string, unknown>;
  error_code: string | null;
};

export type ChatMessage = {
  id: string;
  conversation_id: string;
  role: "user" | "assistant" | string;
  content: string;
  message_status: string;
  sequence_number: number;
  model_name: string | null;
  provider_name: string | null;
  error_code: string | null;
  created_at: string;
  completed_at: string | null;
  citations: ChatCitation[];
  tool_calls: ChatToolCall[];
};

export type ChatConversationDetail = ChatConversation & {
  messages: ChatMessage[];
};

export type ChatProjectContext = {
  project: {
    id: string;
    name: string | null;
    description: string | null;
    connection_status: string | null;
    source_type: string | null;
  };
  documents: {
    id: string;
    original_filename: string;
    mime_type: string;
    file_size: number;
    extraction_status: string;
    extraction_error: string | null;
    requirement_count: number;
  }[];
  snapshots: {
    id: string;
    original_filename: string;
    status: string;
    source_file_count: number;
  }[];
  analyses: {
    id: string;
    document_id: string;
    snapshot_id: string | null;
    status: string;
    coverage: number | null;
    matched_count: number;
    partial_count: number;
    missing_count: number;
    unverified_count: number;
    created_at: string;
  }[];
};

export type ChatAttachment = {
  id: string;
  conversation_id: string;
  document_id: string | null;
  snapshot_id: string | null;
  filename: string;
  mime_type: string;
  file_size: number;
  processing_status: string;
  created_at: string;
};

export type StreamEvent =
  | { event: "message.started"; data: Record<string, unknown> }
  | { event: "assistant.status"; data: Record<string, unknown> }
  | { event: "tool.started"; data: Record<string, unknown> }
  | { event: "tool.completed"; data: Record<string, unknown> }
  | { event: "tool.failed"; data: Record<string, unknown> }
  | { event: "assistant.delta"; data: { text?: string } }
  | { event: "citation.added"; data: ChatCitation }
  | { event: "message.completed"; data: ChatMessage }
  | { event: "message.failed"; data: Record<string, unknown> }
  | { event: "message.cancelled"; data: Record<string, unknown> };
