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


  /* ---- v2 tools ---- */
  const UNITS = {
    length: { m: 1, km: 1000, cm: 0.01, mm: 0.001, mi: 1609.344, yd: 0.9144, ft: 0.3048, in: 0.0254 },
    weight: { kg: 1, g: 0.001, mg: 0.000001, t: 1000, lb: 0.45359237, oz: 0.028349523125 },
    volume: { l: 1, ml: 0.001, gal: 3.785411784, cup: 0.2365882365, tbsp: 0.0147867648, tsp: 0.00492892159 },
    area: { sqm: 1, sqkm: 1000000, sqft: 0.09290304, acre: 4046.8564224, hectare: 10000 },
    speed: { kmh: 1, mph: 1.609344, ms: 3.6, knot: 1.852 },
    data: { b: 1, kb: 1024, mb: 1048576, gb: 1073741824, tb: 1099511627776 },
    time: { s: 1, min: 60, h: 3600, day: 86400, week: 604800 },
  };
  function convertUnit(value, category, from, to) {
    const v = Number(value);
    if (!Number.isFinite(v)) throw new Error("Enter a number to convert.");
    if (category === "temperature") {
      const c = from === "c" ? v : from === "f" ? (v - 32) * 5 / 9 : v - 273.15;
      return to === "c" ? c : to === "f" ? c * 9 / 5 + 32 : c + 273.15;
    }
    const table = UNITS[category];
    if (!table || !(from in table) || !(to in table)) throw new Error("Pick units from the same category.");
    return v * table[from] / table[to];
  }

  function percentageCalc(a, b, mode) {
    const x = Number(a), y = Number(b);
    if (!Number.isFinite(x) || !Number.isFinite(y)) throw new Error("Enter both numbers.");
    const r = (n) => Math.round(n * 10000) / 10000;
    if (mode === "of") return { result: r(x / 100 * y), label: x + "% of " + y };
    if (mode === "what") { if (y === 0) throw new Error("Second number cannot be zero."); return { result: r(x / y * 100), label: x + " is this % of " + y }; }
    if (mode === "change") { if (x === 0) throw new Error("Starting value cannot be zero."); return { result: r((y - x) / Math.abs(x) * 100), label: "Change from " + x + " to " + y + " (%)" }; }
    if (mode === "discount") return { result: r(y - y * x / 100), label: y + " after " + x + "% off" };
    throw new Error("Unknown mode.");
  }

  function ageCalc(birthISO, onISO) {
    const birth = new Date(birthISO), on = onISO ? new Date(onISO) : new Date();
    if (isNaN(birth) || isNaN(on) || birth > on) throw new Error("Pick a birth date in the past.");
    let years = on.getFullYear() - birth.getFullYear();
    let months = on.getMonth() - birth.getMonth();
    let days = on.getDate() - birth.getDate();
    if (days < 0) { months -= 1; days += new Date(on.getFullYear(), on.getMonth(), 0).getDate(); }
    if (months < 0) { years -= 1; months += 12; }
    const totalDays = Math.floor((on - birth) / 86400000);
    let next = new Date(on.getFullYear(), birth.getMonth(), birth.getDate());
    if (next <= on) next = new Date(on.getFullYear() + 1, birth.getMonth(), birth.getDate());
    return { years, months, days, totalDays, totalWeeks: Math.floor(totalDays / 7),
      daysToBirthday: Math.ceil((next - on) / 86400000) };
  }

  function dateDiff(aISO, bISO) {
    const a = new Date(aISO), b = new Date(bISO);
    if (isNaN(a) || isNaN(b)) throw new Error("Pick both dates.");
    const days = Math.round(Math.abs(b - a) / 86400000);
    let working = 0;
    const step = a <= b ? 1 : -1;
    for (let d = new Date(a); step > 0 ? d < b : d > b; d.setDate(d.getDate() + step)) {
      if (d.getDay() !== 0 && d.getDay() !== 6) working += 1;
    }
    return { days, weeks: Math.floor(days / 7), extraDays: days % 7, workingDays: working,
      monthsApprox: Math.round(days / 30.44 * 10) / 10, yearsApprox: Math.round(days / 365.25 * 100) / 100 };
  }

  function bmiCalc(weightKg, heightCm) {
    const w = Number(weightKg), h = Number(heightCm) / 100;
    if (!(w > 0) || !(h > 0)) throw new Error("Enter weight and height.");
    const bmi = w / (h * h);
    const category = bmi < 18.5 ? "Underweight" : bmi < 25 ? "Healthy" : bmi < 30 ? "Overweight" : "Obese";
    const round = (n) => Math.round(n * 10) / 10;
    return { bmi: round(bmi), category, healthyMin: round(18.5 * h * h), healthyMax: round(24.9 * h * h) };
  }

  const ONES = ["", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten", "Eleven", "Twelve", "Thirteen", "Fourteen", "Fifteen", "Sixteen", "Seventeen", "Eighteen", "Nineteen"];
  const TENS = ["", "", "Twenty", "Thirty", "Forty", "Fifty", "Sixty", "Seventy", "Eighty", "Ninety"];
  function twoDigits(n) { return n < 20 ? ONES[n] : (TENS[Math.floor(n / 10)] + (n % 10 ? " " + ONES[n % 10] : "")).trim(); }
  function threeDigits(n) { return (n >= 100 ? ONES[Math.floor(n / 100)] + " Hundred" + (n % 100 ? " " : "") : "") + (n % 100 ? twoDigits(n % 100) : ""); }
  function numberToWordsIndian(value) {
    let n = Math.floor(Math.abs(Number(value)));
    if (!Number.isFinite(n)) throw new Error("Enter a number.");
    if (n === 0) return "Zero";
    const parts = [];
    const scales = [[10000000, "Crore"], [100000, "Lakh"], [1000, "Thousand"]];
    for (const [scale, name] of scales) {
      if (n >= scale) { parts.push(twoDigits(Math.floor(n / scale)) + " " + name); n %= scale; }
    }
    if (n) parts.push(threeDigits(n));
    return (Number(value) < 0 ? "Minus " : "") + parts.join(" ");
  }

  function parseCsv(text) {
    const rows = []; let row = [], cell = "", quoted = false;
    const s = String(text || "");
    for (let i = 0; i < s.length; i += 1) {
      const c = s[i];
      if (quoted) {
        if (c === '"' && s[i + 1] === '"') { cell += '"'; i += 1; }
        else if (c === '"') quoted = false;
        else cell += c;
      } else if (c === '"') quoted = true;
      else if (c === ",") { row.push(cell); cell = ""; }
      else if (c === "\n" || c === "\r") {
        if (c === "\r" && s[i + 1] === "\n") i += 1;
        row.push(cell); cell = "";
        if (row.length > 1 || row[0] !== "") rows.push(row);
        row = [];
      } else cell += c;
    }
    row.push(cell);
    if (row.length > 1 || row[0] !== "") rows.push(row);
    return rows;
  }
  function csvToJson(text) {
    const rows = parseCsv(text);
    if (rows.length < 2) throw new Error("CSV needs a header row and at least one data row.");
    const headers = rows[0].map((h) => h.trim());
    return rows.slice(1).map((r) => Object.fromEntries(headers.map((h, i) => [h, r[i] == null ? "" : r[i]])));
  }
  function jsonToCsv(text) {
    const data = JSON.parse(String(text));
    const list = Array.isArray(data) ? data : [data];
    if (!list.length || typeof list[0] !== "object") throw new Error("JSON must be an object or a list of objects.");
    const headers = [...new Set(list.flatMap((o) => Object.keys(o || {})))];
    const cell = (v) => { const s = v == null ? "" : typeof v === "object" ? JSON.stringify(v) : String(v);
      return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
    return [headers.join(",")].concat(list.map((o) => headers.map((h) => cell(o[h])).join(","))).join("\n");
  }

  function formatSql(sql) {
    let s = String(sql || "").replace(/\s+/g, " ").trim();
    if (!s) throw new Error("Paste a SQL query first.");
    const keywords = ["SELECT", "FROM", "WHERE", "GROUP BY", "HAVING", "ORDER BY", "LIMIT", "OFFSET", "INNER JOIN", "LEFT JOIN", "RIGHT JOIN", "FULL JOIN", "JOIN", "UNION ALL", "UNION", "INSERT INTO", "VALUES", "UPDATE", "SET", "DELETE FROM", "CREATE TABLE"];
    for (const kw of keywords) s = s.replace(new RegExp("\\b" + kw.replace(" ", "\\s+") + "\\b", "gi"), "\n" + kw);
    s = s.replace(/\b(AND|OR)\b/gi, "\n  $1").replace(/,\s*/g, ",\n  ");
    return s.replace(/^\n+/, "").trim();
  }

  function explainCron(expr) {
    const parts = String(expr || "").trim().split(/\s+/);
    if (parts.length !== 5) throw new Error("A cron expression has 5 fields: minute hour day month weekday.");
    const names = ["minute", "hour", "day of month", "month", "day of week"];
    const days = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
    const describe = (value, i) => {
      if (value === "*") return "every " + names[i];
      if (value.startsWith("*/")) return "every " + value.slice(2) + " " + names[i] + "s";
      if (i === 4) return value.split(",").map((d) => days[Number(d) % 7] || d).join(", ");
      if (value.includes("-")) return names[i] + " " + value.replace("-", " to ");
      return names[i] + " " + value;
    };
    return parts.map(describe).join(", ");
  }

  function chmodCalc(octal) {
    const s = String(octal || "").trim();
    if (!/^[0-7]{3}$/.test(s)) throw new Error("Enter a 3-digit octal like 755 or 644.");
    const who = ["owner", "group", "others"];
    const perms = [...s].map((digit, i) => {
      const n = Number(digit);
      return { who: who[i], read: !!(n & 4), write: !!(n & 2), execute: !!(n & 1),
        symbolic: (n & 4 ? "r" : "-") + (n & 2 ? "w" : "-") + (n & 1 ? "x" : "-") };
    });
    return { octal: s, symbolic: perms.map((p) => p.symbolic).join(""), perms,
      command: "chmod " + s + " filename" };
  }

  function subnetCalc(cidr) {
    const m = String(cidr || "").trim().match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})\/(\d{1,2})$/);
    if (!m) throw new Error("Enter CIDR like 192.168.1.0/24.");
    const octets = m.slice(1, 5).map(Number), prefix = Number(m[5]);
    if (octets.some((o) => o > 255) || prefix > 32) throw new Error("That IP or prefix is out of range.");
    const ip = octets.reduce((acc, o) => acc * 256 + o, 0);
    const size = Math.pow(2, 32 - prefix);
    const network = Math.floor(ip / size) * size;
    const broadcast = network + size - 1;
    const toIp = (n) => [24, 16, 8, 0].map((shift) => Math.floor(n / Math.pow(2, shift)) % 256).join(".");
    const mask = prefix === 0 ? 0 : (0xFFFFFFFF << (32 - prefix)) >>> 0;
    return { network: toIp(network), broadcast: toIp(broadcast), netmask: toIp(mask),
      firstHost: prefix >= 31 ? toIp(network) : toIp(network + 1),
      lastHost: prefix >= 31 ? toIp(broadcast) : toIp(broadcast - 1),
      totalHosts: size, usableHosts: prefix >= 31 ? size : size - 2 };
  }

  function hexToRgb(hex) {
    const m = String(hex || "").trim().replace(/^#/, "").match(/^([0-9a-f]{3}|[0-9a-f]{6})$/i);
    if (!m) throw new Error("Enter a hex color like #7C5CFF or #7CF.");
    let h = m[1];
    if (h.length === 3) h = [...h].map((c) => c + c).join("");
    return { r: parseInt(h.slice(0, 2), 16), g: parseInt(h.slice(2, 4), 16), b: parseInt(h.slice(4, 6), 16) };
  }
  function rgbToHsl(r, g, b) {
    r /= 255; g /= 255; b /= 255;
    const max = Math.max(r, g, b), min = Math.min(r, g, b), l = (max + min) / 2;
    if (max === min) return { h: 0, s: 0, l: Math.round(l * 100) };
    const d = max - min;
    const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    let h = max === r ? (g - b) / d + (g < b ? 6 : 0) : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
    return { h: Math.round(h * 60), s: Math.round(s * 100), l: Math.round(l * 100) };
  }
  function colorConvert(hex) {
    const { r, g, b } = hexToRgb(hex);
    const hsl = rgbToHsl(r, g, b);
    const clean = "#" + [r, g, b].map((n) => n.toString(16).padStart(2, "0")).join("").toUpperCase();
    return { hex: clean, rgb: "rgb(" + r + ", " + g + ", " + b + ")",
      hsl: "hsl(" + hsl.h + ", " + hsl.s + "%, " + hsl.l + "%)",
      cssVar: "--color: " + clean + ";" };
  }

  function gradientCss(from, to, angle) {
    const a = hexToRgb(from), b = hexToRgb(to);
    const hex = (c) => "#" + [c.r, c.g, c.b].map((n) => n.toString(16).padStart(2, "0")).join("").toUpperCase();
    return "background: linear-gradient(" + (Number(angle) || 0) + "deg, " + hex(a) + ", " + hex(b) + ");";
  }

  function slugify(text) {
    return String(text || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "")
      .toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 120);
  }

  function lineTools(text, mode) {
    let lines = String(text || "").split("\n");
    if (mode === "dedupe") lines = [...new Set(lines)];
    else if (mode === "sort") lines = [...lines].sort((a, b) => a.localeCompare(b));
    else if (mode === "sort-desc") lines = [...lines].sort((a, b) => b.localeCompare(a));
    else if (mode === "reverse") lines = [...lines].reverse();
    else if (mode === "trim") lines = lines.map((l) => l.trim()).filter(Boolean);
    else if (mode === "number") lines = lines.map((l, i) => (i + 1) + ". " + l);
    else if (mode === "shuffle") { lines = [...lines]; for (let i = lines.length - 1; i > 0; i -= 1) { const j = Math.floor(Math.random() * (i + 1)); [lines[i], lines[j]] = [lines[j], lines[i]]; } }
    return lines.join("\n");
  }

  function findReplace(text, find, replace, useRegex, caseSensitive) {
    if (!find) throw new Error("Enter text to find.");
    const flags = "g" + (caseSensitive ? "" : "i");
    const pattern = useRegex ? new RegExp(find, flags)
      : new RegExp(find.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), flags);
    let count = 0;
    const out = String(text || "").replace(pattern, () => { count += 1; return replace; });
    return { text: out, count };
  }

  function buildUtm(base, params) {
    let url;
    try { url = new URL(String(base || "").trim()); } catch (e) { throw new Error("Enter a full URL starting with https://"); }
    for (const [key, value] of Object.entries(params || {})) {
      if (value) url.searchParams.set("utm_" + key, slugify(value) || value);
    }
    return url.toString();
  }

  function buildMetaTags(f) {
    const escAttr = (s) => String(s || "").replace(/"/g, "&quot;");
    const lines = [];
    if (f.title) lines.push("<title>" + escAttr(f.title) + "</title>");
    if (f.description) lines.push('<meta name="description" content="' + escAttr(f.description) + '">');
    if (f.url) lines.push('<link rel="canonical" href="' + escAttr(f.url) + '">');
    lines.push('<meta property="og:type" content="website">');
    if (f.title) lines.push('<meta property="og:title" content="' + escAttr(f.title) + '">');
    if (f.description) lines.push('<meta property="og:description" content="' + escAttr(f.description) + '">');
    if (f.url) lines.push('<meta property="og:url" content="' + escAttr(f.url) + '">');
    if (f.image) lines.push('<meta property="og:image" content="' + escAttr(f.image) + '">');
    lines.push('<meta name="twitter:card" content="summary_large_image">');
    if (f.title) lines.push('<meta name="twitter:title" content="' + escAttr(f.title) + '">');
    if (f.description) lines.push('<meta name="twitter:description" content="' + escAttr(f.description) + '">');
    if (f.image) lines.push('<meta name="twitter:image" content="' + escAttr(f.image) + '">');
    return lines.join("\n");
  }

  function invoiceTotals(items, gstRate) {
    const lines = (items || []).filter((i) => i && i.name).map((i) => {
      const qty = Number(i.qty) || 0, rate = Number(i.rate) || 0;
      return { name: i.name, qty, rate, amount: Math.round(qty * rate * 100) / 100 };
    });
    const subtotal = Math.round(lines.reduce((sum, i) => sum + i.amount, 0) * 100) / 100;
    const gst = Math.round(subtotal * (Number(gstRate) || 0)) / 100;
    return { lines, subtotal, gst, total: Math.round((subtotal + gst) * 100) / 100 };
  }

  return { convertUnit, percentageCalc, ageCalc, dateDiff, bmiCalc, numberToWordsIndian, parseCsv, csvToJson, jsonToCsv, formatSql, explainCron, chmodCalc, subnetCalc, hexToRgb, rgbToHsl, colorConvert, gradientCss, slugify, lineTools, findReplace, buildUtm, buildMetaTags, invoiceTotals, wordStats, formatJson, base64Encode, base64Decode, decodeJwt, convertCase, gstCalc, emiCalc, estimateTokens, cleanAiText, buildPrompt, buildImagePrompt, lorem, diffLines, parsePageRange, hslToHex, palette, markdownToHtml };
});
