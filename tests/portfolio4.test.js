import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { myProjects } from "../src/constants/index.js";
import { clips } from "../src/flight/feed.js";

test("readable fallback lists every study and its destination without React", () => {
  const html = readFileSync("index.html", "utf8").split("<noscript>")[1].split("</noscript>")[0];
  assert.equal(myProjects.length, 12);
  for (const { href, title } of myProjects) assert.ok(html.includes('href="' + href + '">' + title + '</a>'), title);
  assert.match(html, /Software Engineer · Applied AI/);
  assert.match(html, /id="experience-syracuse"/);
});
test("clip stills and videos use exact on-disk production names", () => {
  const config = readFileSync("vite.config.js", "utf8");
  for (const { video, image } of clips) {
    for (const path of [video, image]) {
      assert.ok(config.includes('"' + path.slice(1) + '"'), path);
      assert.ok(readFileSync("public" + path).length > 1000);
    }
  }
});
