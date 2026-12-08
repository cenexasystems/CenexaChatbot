import { test, describe } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { RATE_LIMIT_MESSAGES, getRateLimitMessage } from "../src/lib/rate-limit-messages.ts";

describe("tenant message rate limits", () => {
  test("customer-facing messages do not expose Cenexa contact details", () => {
    for (const message of Object.values(RATE_LIMIT_MESSAGES)) {
      assert.doesNotMatch(message, /99949\s*81576|cenexasystems\.com/i);
    }
  });

  test("maps only known limit types to customer-facing messages", () => {
    assert.equal(getRateLimitMessage("hour"), RATE_LIMIT_MESSAGES.hour);
    assert.equal(getRateLimitMessage("day"), RATE_LIMIT_MESSAGES.day);
    assert.equal(getRateLimitMessage("month"), RATE_LIMIT_MESSAGES.month);
    assert.equal(getRateLimitMessage("unknown"), undefined);
    assert.equal(getRateLimitMessage(null), undefined);
  });

  test("migration serializes counter updates and rollback drops only its function", () => {
    const migration = readFileSync(new URL("../supabase/migrations/20261208_atomic_message_rate_limit.sql", import.meta.url), "utf8");
    const rollback = readFileSync(new URL("../supabase/migrations/ROLLBACK_20261208_atomic_message_rate_limit.sql", import.meta.url), "utf8");
    assert.match(migration, /where id = p_conversation_id\s+for update/i);
    assert.match(migration, /grant execute on function public\.consume_message_rate_limit\(uuid\) to service_role/i);
    assert.match(rollback, /^drop function if exists public\.consume_message_rate_limit\(uuid\);\s*$/i);
  });

  test("first-message counter is consumed exactly once, including greeting early returns", () => {
    const source = readFileSync(new URL("../src/app/api/webhook/route.ts", import.meta.url), "utf8");
    assert.doesNotMatch(source, /msg_count_(?:hour|day|month):\s*1/);
    assert.equal((source.match(/await checkAndUpdateRateLimit\(conversation\.id\);/g) ?? []).length, 4);
  });
});
