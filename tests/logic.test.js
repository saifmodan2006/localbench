"use strict";
const assert = require("node:assert");
const L = require("../js/logic.js");

let passed = 0;
function check(name, fn) { fn(); passed += 1; console.log("ok - " + name); }

check("wordStats counts words and reading time", () => {
  const s = L.wordStats("Hello world. This is LocalBench!\n\nSecond paragraph here.");
  assert.strictEqual(s.words, 8);
  assert.strictEqual(s.sentences, 3);
  assert.strictEqual(s.paragraphs, 2);
  assert.strictEqual(s.readingMinutes, 1);
});

check("formatJson formats and rejects invalid JSON", () => {
  assert.strictEqual(L.formatJson('{"a":1}', 2), '{\n  "a": 1\n}');
  assert.throws(() => L.formatJson("{nope}"));
});

check("base64 round-trips Unicode", () => {
  const text = "Namaste 🙏 — ₹100";
  assert.strictEqual(L.base64Decode(L.base64Encode(text)), text);
});

check("decodeJwt reads header and payload", () => {
  const enc = (obj) => L.base64Encode(JSON.stringify(obj)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  const token = enc({ alg: "HS256", typ: "JWT" }) + "." + enc({ sub: "123", name: "Saif" }) + ".signature";
  const decoded = L.decodeJwt(token);
  assert.strictEqual(decoded.header.alg, "HS256");
  assert.strictEqual(decoded.payload.name, "Saif");
  assert.throws(() => L.decodeJwt("not-a-jwt"));
});

check("convertCase modes", () => {
  assert.strictEqual(L.convertCase("hello world", "upper"), "HELLO WORLD");
  assert.strictEqual(L.convertCase("hello world", "title"), "Hello World");
  assert.strictEqual(L.convertCase("hello world", "camel"), "helloWorld");
  assert.strictEqual(L.convertCase("Hello World!", "snake"), "hello_world");
  assert.strictEqual(L.convertCase("Hello World!", "kebab"), "hello-world");
});

check("gstCalc add intra-state", () => {
  const r = L.gstCalc(10000, 18, "add", false);
  assert.deepStrictEqual(r, { base: 10000, tax: 1800, total: 11800, cgst: 900, sgst: 900, igst: 0 });
});

check("gstCalc remove inter-state", () => {
  const r = L.gstCalc(11800, 18, "remove", true);
  assert.strictEqual(r.base, 10000);
  assert.strictEqual(r.igst, 1800);
});

check("emiCalc known value", () => {
  const r = L.emiCalc(100000, 12, 12);
  assert.ok(Math.abs(r.emi - 8884.88) < 0.05, "emi was " + r.emi);
  assert.strictEqual(L.emiCalc(12000, 0, 12).emi, 1000);
});

check("estimateTokens grows with text", () => {
  assert.strictEqual(L.estimateTokens("").tokens, 0);
  const short = L.estimateTokens("Hello world").tokens;
  const long = L.estimateTokens("Hello world, this is a much longer piece of text for testing.").tokens;
  assert.ok(long > short && short >= 1);
});

check("cleanAiText removes filler", () => {
  const r = L.cleanAiText("In today's fast-paced world, it is important to note that teams utilize tools in order to delve into data.");
  assert.ok(!/delve|utilize|fast-paced/i.test(r.text), r.text);
  assert.ok(r.changes >= 3);
});

check("buildPrompt includes sections", () => {
  const p = L.buildPrompt({ role: "a teacher", task: "Explain GST", tone: "simple" });
  assert.ok(p.includes("Act as a teacher."));
  assert.ok(p.includes("Task: Explain GST"));
});

check("buildImagePrompt joins parts", () => {
  const p = L.buildImagePrompt({ subject: "a tea stall", style: "cinematic", ratio: "16:9", negative: "text" });
  assert.ok(p.startsWith("a tea stall, cinematic"));
  assert.ok(p.includes("Avoid: text"));
});

check("lorem shape", () => {
  const text = L.lorem(2, 10, () => 0.5);
  assert.strictEqual(text.split("\n\n").length, 2);
  assert.ok(text.endsWith("."));
});

check("diffLines marks changes", () => {
  const rows = L.diffLines("a\nb\nc", "a\nB\nc");
  assert.strictEqual(rows.filter((r) => r.type === "add").length, 1);
  assert.strictEqual(rows.filter((r) => r.type === "remove").length, 1);
});

check("parsePageRange", () => {
  assert.deepStrictEqual(L.parsePageRange("1, 3-5, 8", 10), [0, 2, 3, 4, 7]);
  assert.deepStrictEqual(L.parsePageRange("all", 3), [0, 1, 2]);
  assert.throws(() => L.parsePageRange("x", 3));
});

check("palette returns hex colors", () => {
  const colors = L.palette(150, "analogous");
  assert.strictEqual(colors.length, 5);
  colors.forEach((c) => assert.match(c, /^#[0-9A-F]{6}$/));
});

check("markdownToHtml renders and escapes", () => {
  const html = L.markdownToHtml("# Hi\n\nSome **bold** and <script>alert(1)</script>\n\n- one\n- two");
  assert.ok(html.includes("<h1>Hi</h1>"));
  assert.ok(html.includes("<strong>bold</strong>"));
  assert.ok(!html.includes("<script>"));
  assert.ok(html.includes("<li>one</li>"));
});

console.log("\n" + passed + " tests passed");
