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


check("convertUnit length weight temperature data", () => {
  assert.ok(Math.abs(L.convertUnit(1, "length", "km", "m") - 1000) < 1e-9);
  assert.ok(Math.abs(L.convertUnit(1, "weight", "kg", "lb") - 2.20462) < 0.001);
  assert.strictEqual(L.convertUnit(100, "temperature", "c", "f"), 212);
  assert.strictEqual(L.convertUnit(1, "data", "mb", "kb"), 1024);
  assert.throws(() => L.convertUnit(1, "length", "kg", "m"));
});

check("percentageCalc modes", () => {
  assert.strictEqual(L.percentageCalc(15, 2000, "of").result, 300);
  assert.strictEqual(L.percentageCalc(50, 200, "what").result, 25);
  assert.strictEqual(L.percentageCalc(100, 125, "change").result, 25);
  assert.strictEqual(L.percentageCalc(10, 500, "discount").result, 450);
});

check("ageCalc and dateDiff", () => {
  const age = L.ageCalc("2000-01-15", "2026-01-15");
  assert.strictEqual(age.years, 26); assert.strictEqual(age.months, 0); assert.strictEqual(age.days, 0);
  const diff = L.dateDiff("2026-01-01", "2026-01-31");
  assert.strictEqual(diff.days, 30);
  assert.ok(diff.workingDays > 15 && diff.workingDays < 30);
});

check("bmiCalc category and range", () => {
  const r = L.bmiCalc(68, 172);
  assert.ok(r.bmi > 22 && r.bmi < 24);
  assert.strictEqual(r.category, "Healthy");
  assert.ok(r.healthyMin < 68 && r.healthyMax > 68);
});

check("numberToWordsIndian lakh crore", () => {
  assert.strictEqual(L.numberToWordsIndian(0), "Zero");
  assert.strictEqual(L.numberToWordsIndian(123456), "One Lakh Twenty Three Thousand Four Hundred Fifty Six");
  assert.strictEqual(L.numberToWordsIndian(10000000), "One Crore");
  assert.strictEqual(L.numberToWordsIndian(999), "Nine Hundred Ninety Nine");
});

check("csv json round trip with quotes", () => {
  const csv = 'name,city\n"Saif, S",Ahmedabad\nAsha,Pune';
  const json = L.csvToJson(csv);
  assert.strictEqual(json[0].name, "Saif, S");
  const back = L.jsonToCsv(JSON.stringify(json));
  assert.ok(back.includes('"Saif, S",Ahmedabad'));
});

check("formatSql breaks keywords", () => {
  const out = L.formatSql("select id, name from users where active=1 order by id");
  assert.ok(out.includes("SELECT"));
  assert.ok(out.includes("\nFROM"));
  assert.ok(out.includes("\nWHERE"));
});

check("explainCron", () => {
  const out = L.explainCron("30 9 * * 1-5");
  assert.ok(out.includes("minute 30"));
  assert.ok(out.includes("hour 9"));
  assert.throws(() => L.explainCron("30 9 * *"));
});

check("chmodCalc symbolic", () => {
  assert.strictEqual(L.chmodCalc("755").symbolic, "rwxr-xr-x");
  assert.strictEqual(L.chmodCalc("644").symbolic, "rw-r--r--");
  assert.throws(() => L.chmodCalc("888"));
});

check("subnetCalc /24 and /30", () => {
  const r = L.subnetCalc("192.168.1.55/24");
  assert.strictEqual(r.network, "192.168.1.0");
  assert.strictEqual(r.broadcast, "192.168.1.255");
  assert.strictEqual(r.usableHosts, 254);
  assert.strictEqual(L.subnetCalc("10.0.0.0/30").usableHosts, 2);
});

check("colorConvert hex rgb hsl", () => {
  const r = L.colorConvert("#7C5CFF");
  assert.strictEqual(r.hex, "#7C5CFF");
  assert.strictEqual(r.rgb, "rgb(124, 92, 255)");
  assert.ok(r.hsl.startsWith("hsl(252"));
  assert.strictEqual(L.colorConvert("#f00").rgb, "rgb(255, 0, 0)");
});

check("gradientCss and slugify", () => {
  assert.ok(L.gradientCss("#7c5cff", "#ff8a5c", 135).includes("linear-gradient(135deg, #7C5CFF, #FF8A5C)"));
  assert.strictEqual(L.slugify("10 Best AI Tools in 2026!"), "10-best-ai-tools-in-2026");
});

check("lineTools dedupe sort number", () => {
  assert.strictEqual(L.lineTools("b\na\nb", "dedupe"), "b\na");
  assert.strictEqual(L.lineTools("b\na", "sort"), "a\nb");
  assert.strictEqual(L.lineTools("x\ny", "number"), "1. x\n2. y");
});

check("findReplace plain and regex", () => {
  assert.deepStrictEqual(L.findReplace("cat Cat cat", "cat", "dog", false, false), { text: "dog dog dog", count: 3 });
  assert.strictEqual(L.findReplace("a1 b2", "\\d", "#", true, false).text, "a# b#");
});

check("buildUtm and buildMetaTags", () => {
  const url = L.buildUtm("https://devbysaif.in/services", { source: "Instagram", medium: "social", campaign: "Diwali Offer" });
  assert.ok(url.includes("utm_source=instagram"));
  assert.ok(url.includes("utm_campaign=diwali-offer"));
  const tags = L.buildMetaTags({ title: "Hi", description: "Desc", url: "https://x.in", image: "https://x.in/og.png" });
  assert.ok(tags.includes('property="og:title"'));
  assert.ok(tags.includes('name="twitter:card"'));
});

check("invoiceTotals with GST", () => {
  const r = L.invoiceTotals([{ name: "Design", qty: 1, rate: 25000 }, { name: "Hosting", qty: 2, rate: 3000 }], 18);
  assert.strictEqual(r.subtotal, 31000);
  assert.strictEqual(r.gst, 5580);
  assert.strictEqual(r.total, 36580);
});

console.log("\n" + passed + " tests passed");
