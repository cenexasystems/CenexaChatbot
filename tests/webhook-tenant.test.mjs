import { test, describe } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { hasWebhookBusiness } from "../src/lib/webhook-tenant.ts";

describe("webhook tenant guard", () => {
  test("rejects missing businesses and accepts a resolved tenant id", () => {
    assert.equal(hasWebhookBusiness(null), false);
    assert.equal(hasWebhookBusiness(undefined), false);
    assert.equal(hasWebhookBusiness({}), false);
    assert.equal(hasWebhookBusiness({ id: "  " }), false);
    assert.equal(hasWebhookBusiness({ id: "business-1" }), true);
  });

  test("inbound handler returns before creating a conversation for an unresolved tenant", () => {
    const source = readFileSync(new URL("../src/app/api/webhook/route.ts", import.meta.url), "utf8");
    const lookup = source.indexOf("const biz = await getBusiness(incomingPhoneNumberId);");
    const guard = source.indexOf("if (!hasWebhookBusiness(biz))", lookup);
    const returnFromGuard = source.indexOf("return;", guard);
    const createConversation = source.indexOf("findOrCreateConversation(phone, name, businessId)", guard);

    assert.ok(lookup >= 0, "inbound handler must resolve the sender business");
    assert.ok(guard > lookup, "tenant guard must follow the business lookup");
    assert.ok(returnFromGuard > guard, "unresolved business must stop processing");
    assert.ok(createConversation > returnFromGuard, "conversation creation must follow the guard");
  });
});
