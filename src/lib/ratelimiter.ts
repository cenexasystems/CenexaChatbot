import { getSupabase } from "@/lib/supabase";
import { getRateLimitMessage } from "@/lib/rate-limit-messages";

type RateLimitResult = { allowed: boolean; message?: string };

export async function checkAndUpdateRateLimit(conversationId: string): Promise<RateLimitResult> {
    const { data, error } = await getSupabase().rpc("consume_message_rate_limit", {
        p_conversation_id: conversationId,
    });

    // Preserve the existing fail-open behavior if the counter store is unavailable.
    if (error) {
        console.error("[ratelimiter] Could not update the message counter:", error.message);
        return { allowed: true };
    }

    const result = data as { allowed?: unknown; limit_type?: unknown } | null;
    if (result?.allowed === true) return { allowed: true };

    const message = getRateLimitMessage(result?.limit_type);
    if (result?.allowed === false && message) return { allowed: false, message };

    console.error("[ratelimiter] Counter returned an unexpected result");
    return { allowed: true };
}
