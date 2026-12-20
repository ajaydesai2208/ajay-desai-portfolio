import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync, readdirSync } from "node:fs";
import test from "node:test";

test("only the two reviewed public résumé copies are served", () => {
  // Refresh these digests only after inspecting the rendered PDFs, text, metadata and links.
  const reviewed = {
    "Ajay_Desai_Software_Engineer.pdf": "63b4b850749446a68616b34942dd91102502ff2822ec648a94eca2eeba52be15",
    "Ajay_Desai_Software_Engineer_Applied_AI.pdf": "8091326730ba2c0716626528590521b4277df2cc5b84b4c34381bb0b9f0eafab",
  };
  assert.deepEqual(readdirSync("public/resumes").sort(), Object.keys(reviewed).sort());
  for (const [name, digest] of Object.entries(reviewed)) {
    const data = readFileSync(`public/resumes/${name}`);
    assert.equal(createHash("sha256").update(data).digest("hex"), digest, name);
  }
});

test("search crawlers can read the PDF noindex directive without blocking the site", () => {
  const { headers } = JSON.parse(readFileSync("vercel.json", "utf8"));
  assert.deepEqual(headers, [{
    source: "/resumes/:file.pdf",
    headers: [{ key: "X-Robots-Tag", value: "noindex" }],
  }]);
  assert.doesNotMatch(readFileSync("public/robots.txt", "utf8"), /^Disallow:\s*\//im);
});
