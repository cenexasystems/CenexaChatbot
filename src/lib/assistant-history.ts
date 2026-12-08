export function safeAssistantReplyContent(
  content: string,
  sendResult: { error?: unknown } | null | undefined
): string | null {
  return sendResult?.error ? null : content;
}
