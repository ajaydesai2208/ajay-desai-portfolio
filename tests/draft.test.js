import { test } from "node:test";
import assert from "node:assert/strict";
import { emailDraft } from "../src/flight/draft.js";

test("email handoff keeps user text inside the draft body and subject", () => {
  const message = "Hello &bcc=another? # ☀";
  const link = new URL(emailDraft({ name: "A&B", email: "a@example.invalid", message }));
  assert.equal(link.pathname, "ajayhnd1973@gmail.com");
  assert.deepEqual([...link.searchParams.keys()], ["subject", "body"]);
  assert.equal(link.searchParams.get("body"), message + "\r\n\r\nA&B\r\na@example.invalid");
  assert.equal(emailDraft({ name: " ", email: "a@example.invalid", message }), null);
});
