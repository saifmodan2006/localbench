/* LocalBench pure logic — shared by the browser UI and Node tests. */
(function (root, factory) {
  const api = factory();
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  root.LocalBenchLogic = api;
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  function wordStats(text) {
    const t = String(text || "");
    const words = (t.match(/\S+/g) || []).length;
    const sentences = (t.match(/[^.!?]+[.!?]+/g) || []).length;
    const paragraphs = t.trim() ? t.trim().split(/\n\s*\n/).length : 0;
    return {
      words,
      characters: t.length,
      charactersNoSpaces: t.replace(/\s/g, "").length,
      sentences,
      paragraphs,
      readingMinutes: words ? Math.max(1, Math.round(words / 200)) : 0,
    };
  }

  function formatJson(text, indent) {
    const parsed = JSON.parse(String(text));
    return JSON.stringify(parsed, null, indent == null ? 2 : indent);
  }

  function base64Encode(text) {
    const bytes = new TextEncoder().encode(String(text));
    let bin = "";
    bytes.forEach((b) => { bin += String.fromCharCode(b); });
    return btoa(bin);
  }

  function base64Decode(text) {
    const bin = atob(String(text).trim());
    const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
    return new TextDecoder().decode(bytes);
  }

  function decodeJwt(token) {
    const parts = String(token).trim().split(".");
    if (parts.length !== 3) throw new Error("A JWT has three parts separated by dots.");
    const decode = (part) => {
      const b64 = part.replace(/-/g, "+").replace(/_/g, "/");
      const padded = b64 + "=".repeat((4 - (b64.length % 4)) % 4);
      return JSON.parse(base64Decode(padded));
    };
    return { header: decode(parts[0]), payload: decode(parts[1]), signaturePresent: parts[2].length > 0 };
  }

  function convertCase(text, mode) {
    const t = String(text || "");
    switch (mode) {
      case "upper": return t.toUpperCase();
      case "lower": return t.toLowerCase();
      case "title": return t.toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase());
      case "sentence": return t.toLowerCase().replace(/(^\s*\w|[.!?]\s*\w)/g, (c) => c.toUpperCase());
      case "camel": return t.toLowerCase().replace(/[^a-zA-Z0-9]+(.)/g, (_, c) => c.toUpperCase()).replace(/^[A-Z]/, (c) => c.toLowerCase());
      case "snake": return t.trim().toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "");
      case "kebab": return t.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
      default: return t;
    }
  }

  function gstCalc(amount, rate, mode, interState) {
    const a = Number(amount), r = Number(rate);
    if (!(a >= 0) || !(r >= 0)) throw new Error("Enter a valid amount and GST rate.");
    let base, tax, total;
    if (mode === "remove") { base = a / (1 + r / 100); tax = a - base; total = a; }
    else { base = a; tax = (a * r) / 100; total = a + tax; }
    const round = (n) => Math.round(n * 100) / 100;
    return {
      base: round(base), tax: round(tax), total: round(total),
      cgst: interState ? 0 : round(tax / 2),
      sgst: interState ? 0 : round(tax / 2),
      igst: interState ? round(tax) : 0,
    };
  }

  function emiCalc(principal, annualRate, months) {
    const p = Number(principal), r = Number(annualRate) / 1200, n = Number(months);
    if (!(p > 0) || !(n > 0) || !(Number(annualRate) >= 0)) throw new Error("Enter valid loan values.");
    const emi = r === 0 ? p / n : (p * r * Math.pow(1 + r, n)) / (Math.pow(1 + r, n) - 1);
    const round = (x) => Math.round(x * 100) / 100;
    return { emi: round(emi), totalPayable: round(emi * n), totalInterest: round(emi * n - p) };
  }

  /* Rough GPT-style token estimate: ~4 chars/token for English, adjusted for
     punctuation, numbers and non-Latin scripts. Honest approximation only. */
  function estimateTokens(text) {
    const t = String(text || "");
    if (!t) return { tokens: 0, characters: 0, words: 0, charsPerToken: 0 };
    let score = 0;
    const chunks = t.match(/\s+|[A-Za-z]+|[0-9]+|[^\sA-Za-z0-9]/g) || [];
    for (const chunk of chunks) {
      if (/^\s+$/.test(chunk)) score += chunk.includes("\n") ? 0.5 : 0.1;
      else if (/^[A-Za-z]+$/.test(chunk)) score += Math.max(1, Math.ceil(chunk.length / 4.5));
      else if (/^[0-9]+$/.test(chunk)) score += Math.ceil(chunk.length / 3);
      else score += /[^\x00-\x7F]/.test(chunk) ? 1.5 : 0.6;
    }
    const tokens = Math.max(1, Math.round(score));
    return { tokens, characters: t.length, words: (t.match(/\S+/g) || []).length, charsPerToken: Math.round((t.length / tokens) * 10) / 10 };
  }

  const FILLER = [
    [/\bdelve into\b/gi, "look at"], [/\bin today's fast-paced world,?\s*/gi, ""],
    [/\bit is important to note that\s*/gi, ""], [/\bit's worth noting that\s*/gi, ""],
    [/\bin conclusion,?\s*/gi, ""], [/\bfurthermore,?\s*/gi, "Also, "],
    [/\bmoreover,?\s*/gi, "Also, "], [/\badditionally,?\s*/gi, "Also, "],
    [/\butilize\b/gi, "use"], [/\bleverage\b/gi, "use"], [/\bparadigm shift\b/gi, "big change"],
    [/\bgame-changer\b/gi, "big improvement"], [/\bcutting-edge\b/gi, "modern"],
    [/\bseamlessly\b/gi, "smoothly"], [/\brobust\b/gi, "strong"], [/\bcomprehensive\b/gi, "complete"],
    [/\ba wide range of\b/gi, "many"], [/\bplays a crucial role\b/gi, "matters"],
    [/\bwhen it comes to\b/gi, "for"], [/\bin order to\b/gi, "to"],
    [/\bdue to the fact that\b/gi, "because"], [/\ba lot of\b/gi, "many"],
  ];

  function cleanAiText(text) {
    let t = String(text || "");
    let changes = 0;
    for (const [pattern, replacement] of FILLER) {
      t = t.replace(pattern, () => { changes += 1; return replacement; });
    }
    t = t.replace(/[ \t]{2,}/g, " ").replace(/\s+([,.!?;:])/g, "$1")
      .replace(/—/g, " - ").replace(/\n{3,}/g, "\n\n").trim();
    t = t.replace(/(^\s*[a-z]|[.!?]\s+[a-z])/g, (c) => c.toUpperCase());
    return { text: t, changes };
  }

  function buildPrompt(fields) {
    const f = fields || {};
    const lines = [];
    if (f.role) lines.push("Act as " + f.role + ".");
    if (f.task) lines.push("\nTask: " + f.task);
    if (f.context) lines.push("\nContext: " + f.context);
    if (f.audience) lines.push("\nAudience: " + f.audience);
    if (f.tone) lines.push("\nTone: " + f.tone);
    if (f.format) lines.push("\nOutput format: " + f.format);
    if (f.constraints) lines.push("\nConstraints: " + f.constraints);
    if (f.example) lines.push("\nExample of the style I want:\n" + f.example);
    lines.push("\nAsk me clarifying questions first if anything is unclear. Do not invent facts; say when you are unsure.");
    return lines.join("\n").trim();
  }

  function buildImagePrompt(fields) {
    const f = fields || {};
    const parts = [f.subject, f.setting, f.style, f.lighting, f.camera, f.mood, f.colors]
      .map((s) => String(s || "").trim()).filter(Boolean);
    let prompt = parts.join(", ");
    if (f.negative) prompt += "\n\nAvoid: " + f.negative;
    if (f.ratio) prompt += "\nAspect ratio: " + f.ratio;
    return prompt;
  }

  const LOREM = ("lorem ipsum dolor sit amet consectetur adipiscing elit sed do eiusmod tempor incididunt ut labore et dolore magna aliqua enim ad minim veniam quis nostrud exercitation ullamco laboris nisi aliquip ex ea commodo consequat").split(" ");
  function lorem(paragraphs, wordsPerParagraph, rand) {
    const random = rand || Math.random;
    const out = [];
    for (let p = 0; p < paragraphs; p += 1) {
      const words = [];
      for (let i = 0; i < wordsPerParagraph; i += 1) words.push(LOREM[Math.floor(random() * LOREM.length)]);
      const text = words.join(" ");
      out.push(text.charAt(0).toUpperCase() + text.slice(1) + ".");
    }
    return out.join("\n\n");
  }

  function diffLines(a, b) {
    const left = String(a || "").split("\n"), right = String(b || "").split("\n");
    const rows = [];
    const max = Math.max(left.length, right.length);
    for (let i = 0; i < max; i += 1) {
      if (left[i] === right[i]) rows.push({ type: "same", text: left[i] == null ? "" : left[i] });
      else {
        if (left[i] != null) rows.push({ type: "remove", text: left[i] });
        if (right[i] != null) rows.push({ type: "add", text: right[i] });
      }
    }
    return rows;
  }

  function parsePageRange(input, totalPages) {
    const text = String(input || "").trim().toLowerCase();
    if (!text || text === "all") return Array.from({ length: totalPages }, (_, i) => i);
    const pages = new Set();
    for (const part of text.split(",")) {
      const piece = part.trim();
      const range = piece.match(/^(\d+)\s*-\s*(\d+)$/);
      if (range) {
        let [start, end] = [Number(range[1]), Number(range[2])];
        if (start > end) [start, end] = [end, start];
        for (let p = start; p <= end; p += 1) if (p >= 1 && p <= totalPages) pages.add(p - 1);
      } else if (/^\d+$/.test(piece)) {
        const p = Number(piece);
        if (p >= 1 && p <= totalPages) pages.add(p - 1);
      } else throw new Error("Use pages like 1, 3-5, 8.");
    }
    if (!pages.size) throw new Error("No valid pages in that range.");
    return [...pages].sort((x, y) => x - y);
  }

  function hslToHex(h, s, l) {
    s /= 100; l /= 100;
    const k = (n) => (n + h / 30) % 12;
    const a = s * Math.min(l, 1 - l);
    const f = (n) => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
    const to = (x) => Math.round(255 * x).toString(16).padStart(2, "0");
    return ("#" + to(f(0)) + to(f(8)) + to(f(4))).toUpperCase();
  }

  function palette(baseHue, mode) {
    const offsets = { analogous: [0, 30, 60, -30, -60], complementary: [0, 180, 30, 210, 150], triadic: [0, 120, 240, 60, 180], mono: [0, 0, 0, 0, 0] }[mode] || [0, 30, 60, -30, -60];
    const lights = mode === "mono" ? [22, 38, 54, 70, 86] : [45, 58, 38, 66, 50];
    return offsets.map((off, i) => hslToHex(((baseHue + off) % 360 + 360) % 360, 72, lights[i]));
  }

  function markdownToHtml(md) {
    const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
    const inline = (s) => esc(s)
      .replace(/`([^`]+)`/g, "<code>$1</code>")
      .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
      .replace(/\*([^*]+)\*/g, "<em>$1</em>")
      .replace(/\[([^\]]+)\]\((https?:[^)\s]+)\)/g, '<a href="$2" target="_blank" rel="noopener">$1</a>');
    const lines = String(md || "").split("\n");
    const html = [];
    let inList = false, inCode = false;
    for (const line of lines) {
      if (/^```/.test(line)) { html.push(inCode ? "</code></pre>" : "<pre><code>"); inCode = !inCode; continue; }
      if (inCode) { html.push(esc(line)); continue; }
      const heading = line.match(/^(#{1,4})\s+(.*)$/);
      const item = line.match(/^\s*[-*]\s+(.*)$/);
      if (item) { if (!inList) { html.push("<ul>"); inList = true; } html.push("<li>" + inline(item[1]) + "</li>"); continue; }
      if (inList) { html.push("</ul>"); inList = false; }
      if (heading) html.push("<h" + heading[1].length + ">" + inline(heading[2]) + "</h" + heading[1].length + ">");
      else if (/^>\s?/.test(line)) html.push("<blockquote>" + inline(line.replace(/^>\s?/, "")) + "</blockquote>");
      else if (line.trim()) html.push("<p>" + inline(line) + "</p>");
    }
    if (inList) html.push("</ul>");
    if (inCode) html.push("</code></pre>");
    return html.join("\n");
  }

  return { wordStats, formatJson, base64Encode, base64Decode, decodeJwt, convertCase, gstCalc, emiCalc, estimateTokens, cleanAiText, buildPrompt, buildImagePrompt, lorem, diffLines, parsePageRange, hslToHex, palette, markdownToHtml };
});
