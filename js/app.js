/* LocalBench UI. Everything runs locally; files are never uploaded. */
(function () {
  "use strict";
  const L = window.LocalBenchLogic;
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => [...(r || document).querySelectorAll(s)];
  const esc = (s) => String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

  const CATEGORIES = [
    { id: "ai", name: "AI & Privacy", color: "var(--lime)" },
    { id: "docs", name: "Documents", color: "var(--amber)" },
    { id: "dev", name: "Developer", color: "var(--cyan)" },
    { id: "everyday", name: "Everyday & Business", color: "var(--rose)" },
  ];
  const catName = (id) => (CATEGORIES.find((c) => c.id === id) || {}).name || id;
  const catColor = (id) => (CATEGORIES.find((c) => c.id === id) || {}).color || "var(--muted)";

  const TOOLS = [
    { id: "metadata-remover", cat: "ai", icon: "🛡", name: "AI Metadata Remover", desc: "Strip EXIF, GPS, camera and AI-generation metadata from photos and PDFs before you share them." },
    { id: "metadata-viewer", cat: "ai", icon: "◎", name: "Metadata Viewer", desc: "See what a photo is hiding: camera, date, GPS, software and embedded tags." },
    { id: "prompt-builder", cat: "ai", icon: "✎", name: "AI Prompt Builder", desc: "Turn a rough idea into a clear, structured prompt for any AI assistant." },
    { id: "token-counter", cat: "ai", icon: "№", name: "Token Counter", desc: "Estimate how many tokens your text uses before you paste it into an AI model." },
    { id: "text-cleaner", cat: "ai", icon: "✂", name: "AI Text Cleaner", desc: "Remove filler phrases and stiff formatting from AI drafts. Honest, rule-based cleanup." },
    { id: "image-prompt", cat: "ai", icon: "❖", name: "Image Prompt Generator", desc: "Build detailed prompts for AI image tools from simple ingredients." },
    { id: "pdf-merge", cat: "docs", icon: "⧉", name: "Merge PDF", desc: "Combine several PDFs into one, in your order, without uploading them." },
    { id: "pdf-split", cat: "docs", icon: "✄", name: "Split / Extract PDF Pages", desc: "Pull out the pages you need, like 1, 3-5, 8, into a new PDF." },
    { id: "images-pdf", cat: "docs", icon: "▣", name: "Images to PDF", desc: "Turn JPG and PNG images into a clean multi-page PDF." },
    { id: "pdf-metadata", cat: "docs", icon: "⚿", name: "PDF Metadata Editor", desc: "View, edit or wipe a PDF's title, author, creator and producer fields." },
    { id: "markdown", cat: "docs", icon: "M↓", name: "Markdown Preview", desc: "Write Markdown, see it rendered, copy the HTML or print to PDF." },
    { id: "word-counter", cat: "docs", icon: "¶", name: "Word Counter", desc: "Words, characters, sentences and reading time, updated as you type." },
    { id: "json", cat: "dev", icon: "{ }", name: "JSON Formatter", desc: "Format, validate and minify JSON with clear error messages." },
    { id: "base64", cat: "dev", icon: "64", name: "Base64 Encode / Decode", desc: "Convert text to and from Base64, Unicode-safe." },
    { id: "url", cat: "dev", icon: "%", name: "URL Encode / Decode", desc: "Percent-encode links and query strings, or decode them back." },
    { id: "jwt", cat: "dev", icon: "⚷", name: "JWT Decoder", desc: "Read a token's header and payload locally. Nothing is sent to a server." },
    { id: "uuid", cat: "dev", icon: "⧗", name: "UUID Generator", desc: "Generate random UUID v4 values in bulk." },
    { id: "hash", cat: "dev", icon: "#", name: "Hash Generator", desc: "SHA-1, SHA-256, SHA-384 and SHA-512 hashes for text or a file." },
    { id: "regex", cat: "dev", icon: ".*", name: "Regex Tester", desc: "Test a regular expression against sample text and see every match." },
    { id: "timestamp", cat: "dev", icon: "◷", name: "Timestamp Converter", desc: "Convert between Unix timestamps and human dates, both ways." },
    { id: "diff", cat: "dev", icon: "±", name: "Diff Checker", desc: "Compare two blocks of text line by line." },
    { id: "gst", cat: "everyday", icon: "₹", name: "GST Calculator", desc: "Add or remove GST with CGST/SGST or IGST split for Indian invoices." },
    { id: "emi", cat: "everyday", icon: "▤", name: "EMI Calculator", desc: "Monthly loan payment, total interest and total payable." },
    { id: "qr", cat: "everyday", icon: "▦", name: "QR Code Generator", desc: "Make a QR code for a link, UPI ID or any text. Download as PNG." },
    { id: "password", cat: "everyday", icon: "⚿", name: "Password Generator", desc: "Strong random passwords from your browser's secure generator." },
    { id: "palette", cat: "everyday", icon: "◐", name: "Color Palette", desc: "Generate harmonious color palettes and copy hex codes." },
    { id: "image-resize", cat: "everyday", icon: "⤢", name: "Image Resizer & Compressor", desc: "Resize and compress images to a smaller file, locally." },
    { id: "case", cat: "everyday", icon: "Aa", name: "Case Converter", desc: "UPPER, lower, Title, camelCase, snake_case and more." },
    { id: "lorem", cat: "everyday", icon: "≋", name: "Lorem Ipsum Generator", desc: "Placeholder paragraphs for designs and mockups." },
  ];

  /* ---------- state ---------- */
  const store = {
    get(key, fallback) { try { return JSON.parse(localStorage.getItem("localbench:" + key)) || fallback; } catch (e) { return fallback; } },
    set(key, value) { try { localStorage.setItem("localbench:" + key, JSON.stringify(value)); } catch (e) { /* private mode */ } },
  };
  let favorites = store.get("favorites", []);
  let recents = store.get("recents", []);
  let activeCategory = "all";
  let currentTool = null;
  let pendingFile = null;

  function toast(message) {
    const el = $("#toast");
    el.textContent = message;
    el.classList.add("show");
    clearTimeout(toast.timer);
    toast.timer = setTimeout(() => el.classList.remove("show"), 2400);
  }
  async function copyText(text, label) {
    try { await navigator.clipboard.writeText(text); toast((label || "Copied") + " ✓"); }
    catch (e) { toast("Copy failed — select and copy manually"); }
  }
  function download(blob, filename) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = filename;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
  }
  const fmtBytes = (n) => n < 1024 ? n + " B" : n < 1048576 ? (n / 1024).toFixed(1) + " KB" : (n / 1048576).toFixed(2) + " MB";
  const money = (n) => "₹" + Number(n).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

  function loadScript(src) {
    return new Promise((resolve, reject) => {
      if (document.querySelector('script[src="' + src + '"]')) return resolve();
      const s = document.createElement("script");
      s.src = src; s.onload = resolve;
      s.onerror = () => reject(new Error("Could not load a helper library. Check your connection and try again."));
      document.head.appendChild(s);
    });
  }
  const loadPdfLib = () => loadScript("https://cdn.jsdelivr.net/npm/pdf-lib@1.17.1/dist/pdf-lib.min.js").then(() => window.PDFLib);
  const loadQr = () => loadScript("https://cdn.jsdelivr.net/npm/qrcode@1.5.3/build/qrcode.min.js").then(() => window.QRCode);

  /* ---------- home ---------- */
  function toolCard(tool) {
    const fav = favorites.includes(tool.id);
    return '<article class="card" data-tool="' + tool.id + '" tabindex="0" role="button" aria-label="Open ' + esc(tool.name) + '">' +
      '<button class="fav' + (fav ? " on" : "") + '" data-fav="' + tool.id + '" aria-label="Save ' + esc(tool.name) + ' to favorites">' + (fav ? "★" : "☆") + "</button>" +
      '<div class="icon" style="color:' + catColor(tool.cat) + '">' + esc(tool.icon) + "</div>" +
      "<h3>" + esc(tool.name) + "</h3><p>" + esc(tool.desc) + "</p>" +
      '<span class="tag" style="color:' + catColor(tool.cat) + '">' + esc(catName(tool.cat)) + "</span></article>";
  }

  function renderRail() {
    const items = [{ id: "all", name: "All tools", count: TOOLS.length }]
      .concat(CATEGORIES.map((c) => ({ id: c.id, name: c.name, count: TOOLS.filter((t) => t.cat === c.id).length })))
      .concat([{ id: "favorites", name: "★ Saved", count: favorites.length }]);
    $("#railNav").innerHTML = items.map((i) =>
      '<button type="button" data-cat="' + i.id + '" class="' + (activeCategory === i.id ? "active" : "") + '">' + esc(i.name) + '<span class="count">' + i.count + "</span></button>").join("");
    $("#categoryChips").innerHTML = items.map((i) =>
      '<button type="button" role="tab" data-cat="' + i.id + '" class="' + (activeCategory === i.id ? "active" : "") + '">' + esc(i.name) + "</button>").join("");
  }

  function renderGrid() {
    let list = TOOLS;
    if (activeCategory === "favorites") list = TOOLS.filter((t) => favorites.includes(t.id));
    else if (activeCategory !== "all") list = TOOLS.filter((t) => t.cat === activeCategory);
    $("#toolGrid").innerHTML = list.map(toolCard).join("");
    $("#gridEmpty").hidden = list.length > 0;
    $("#gridEmpty").textContent = activeCategory === "favorites" ? "No saved tools yet — tap ☆ on any tool to keep it here." : "No tools match that filter yet.";
  }

  function renderWorkspace() {
    const mini = (ids, empty) => {
      const tools = ids.map((id) => TOOLS.find((t) => t.id === id)).filter(Boolean);
      if (!tools.length) return '<p class="strip-empty">' + empty + "</p>";
      return '<div class="mini">' + tools.map((t) => '<button type="button" data-open-tool="' + t.id + '">' + esc(t.icon) + " " + esc(t.name) + "</button>").join("") + "</div>";
    };
    $("#workspaceStrip").innerHTML =
      '<div class="strip-card"><h3>Recently used</h3>' + mini(recents, "Tools you open will appear here, only in this browser.") + "</div>" +
      '<div class="strip-card"><h3>★ Saved tools</h3>' + mini(favorites, "Tap ☆ on any tool to pin it here for quick access.") + "</div>";
  }

  function renderHome() { renderRail(); renderGrid(); renderWorkspace(); }

  function setCategory(id) {
    activeCategory = id;
    showHome();
    renderHome();
    $("#allTools").scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function toggleFavorite(id) {
    favorites = favorites.includes(id) ? favorites.filter((f) => f !== id) : favorites.concat(id);
    store.set("favorites", favorites);
    toast(favorites.includes(id) ? "Saved to favorites ★" : "Removed from favorites");
    renderHome();
    if (currentTool === id) syncToolFav();
  }
  function syncToolFav() {
    const btn = $("#toolFav");
    const on = favorites.includes(currentTool);
    btn.textContent = on ? "★" : "☆";
    btn.classList.toggle("on", on);
  }

  function showHome() {
    currentTool = null;
    $("#toolView").hidden = true;
    $("#homeView").hidden = false;
    $$(".bottom-nav button").forEach((b) => b.classList.toggle("active", b.dataset.nav === "home"));
  }

  function openTool(id, file) {
    const tool = TOOLS.find((t) => t.id === id);
    if (!tool) return;
    currentTool = id;
    pendingFile = file || null;
    recents = [id].concat(recents.filter((r) => r !== id)).slice(0, 6);
    store.set("recents", recents);
    $("#homeView").hidden = true;
    $("#toolView").hidden = false;
    $("#toolCategory").textContent = "// " + catName(tool.cat).toUpperCase();
    $("#toolCategory").style.color = catColor(tool.cat);
    $("#toolTitle").textContent = tool.name;
    $("#toolDesc").textContent = tool.desc;
    syncToolFav();
    window.scrollTo({ top: 0 });
    (RENDERERS[id] || (() => {}))($("#toolPanel"));
    renderWorkspace();
  }

  /* ---------- shared tool helpers ---------- */
  const field = (label, inner) => '<div class="field"><label>' + label + "</label>" + inner + "</div>";
  const textArea = (id, placeholder, plain) => '<textarea id="' + id + '" placeholder="' + esc(placeholder) + '"' + (plain ? ' class="plain"' : "") + "></textarea>";
  const actions = (buttons) => '<div class="actions">' + buttons + "</div>";
  const btn = (id, label, primary) => '<button type="button" class="btn btn-small' + (primary ? " btn-primary" : "") + '" id="' + id + '">' + label + "</button>";
  const outputBox = (id, plain) => '<div class="output' + (plain ? " plain" : "") + '" id="' + id + '" aria-live="polite"></div>';

  function fileDrop(panel, accept, multiple, onFiles, label) {
    panel.insertAdjacentHTML("beforeend",
      '<div class="file-drop" tabindex="0" role="button"><strong>' + esc(label || "Drop files here or click to choose") + '</strong><br><span class="note">Processed on this device. Nothing is uploaded.</span></div>' +
      '<input type="file" hidden accept="' + accept + '"' + (multiple ? " multiple" : "") + ">");
    const zone = $(".file-drop", panel), input = $('input[type=file]', panel);
    zone.addEventListener("click", () => input.click());
    zone.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); input.click(); } });
    ["dragover", "dragenter"].forEach((ev) => zone.addEventListener(ev, (e) => { e.preventDefault(); zone.classList.add("drag"); }));
    ["dragleave", "drop"].forEach((ev) => zone.addEventListener(ev, (e) => { e.preventDefault(); zone.classList.remove("drag"); }));
    zone.addEventListener("drop", (e) => onFiles([...e.dataTransfer.files]));
    input.addEventListener("change", () => { onFiles([...input.files]); input.value = ""; });
    return { zone, input };
  }

  function readImage(file) {
    return new Promise((resolve, reject) => {
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => resolve({ img, url });
      img.onerror = () => reject(new Error("That image could not be read. Try JPG, PNG or WebP."));
      img.src = url;
    });
  }

  /* Basic metadata reader: JPEG APPn segments + EXIF TIFF tags, PNG text chunks. */
  async function readMetadata(file) {
    const buf = new Uint8Array(await file.arrayBuffer());
    const found = [];
    const text = (bytes) => new TextDecoder("latin1").decode(bytes).replace(/\0/g, "").trim();
    if (buf[0] === 0xFF && buf[1] === 0xD8) {
      let i = 2;
      while (i + 4 < buf.length && buf[i] === 0xFF) {
        const marker = buf[i + 1];
        if (marker === 0xDA) break;
        const len = (buf[i + 2] << 8) + buf[i + 3];
        const seg = buf.slice(i + 4, i + 2 + len);
        if (marker === 0xE1 && text(seg.slice(0, 4)) === "Exif") found.push(["EXIF block", seg.length + " bytes of camera/photo data"]);
        else if (marker === 0xE1 && text(seg.slice(0, 28)).includes("xmp")) found.push(["XMP metadata", "Adobe XMP packet (may include AI generation info)"]);
        else if (marker === 0xED) found.push(["IPTC / Photoshop data", seg.length + " bytes"]);
        else if (marker === 0xFE) found.push(["JPEG comment", text(seg).slice(0, 120)]);
        else if (marker >= 0xE0 && marker <= 0xEF && marker !== 0xE0) found.push(["APP" + (marker - 0xE0) + " segment", seg.length + " bytes"]);
        i += 2 + len;
      }
      const exif = parseExif(buf);
      exif.forEach(([k, v]) => found.push([k, v]));
    } else if (buf[0] === 0x89 && buf[1] === 0x50) {
      let i = 8;
      while (i + 8 < buf.length) {
        const len = (buf[i] << 24) + (buf[i + 1] << 16) + (buf[i + 2] << 8) + buf[i + 3];
        const type = text(buf.slice(i + 4, i + 8));
        if (["tEXt", "iTXt", "zTXt"].includes(type)) {
          const body = text(buf.slice(i + 8, i + 8 + Math.min(len, 300)));
          found.push(["PNG " + type, body.slice(0, 160)]);
        }
        if (type === "eXIf") found.push(["PNG eXIf", len + " bytes of EXIF data"]);
        if (type === "IEND") break;
        i += 12 + len;
      }
    } else if (text(buf.slice(0, 4)) === "RIFF") {
      if (text(buf).includes("EXIF")) found.push(["WebP EXIF", "EXIF chunk present"]);
      if (text(buf).includes("XMP ")) found.push(["WebP XMP", "XMP chunk present"]);
    }
    return found;
  }

  function parseExif(buf) {
    const out = [];
    try {
      let i = 2;
      while (i + 4 < buf.length && buf[i] === 0xFF) {
        const marker = buf[i + 1];
        const len = (buf[i + 2] << 8) + buf[i + 3];
        if (marker === 0xE1 && new TextDecoder("latin1").decode(buf.slice(i + 4, i + 8)) === "Exif") {
          const tiff = i + 10;
          const le = buf[tiff] === 0x49;
          const u16 = (o) => le ? buf[o] + (buf[o + 1] << 8) : (buf[o] << 8) + buf[o + 1];
          const u32 = (o) => le ? (buf[o] + (buf[o + 1] << 8) + (buf[o + 2] << 16) + buf[o + 3] * 16777216) : (buf[o] * 16777216 + (buf[o + 1] << 16) + (buf[o + 2] << 8) + buf[o + 3]);
          const names = { 0x010F: "Camera make", 0x0110: "Camera model", 0x0131: "Software", 0x0132: "Date/time", 0x9003: "Date taken", 0x829A: "Exposure", 0x8827: "ISO", 0xA002: "Width", 0xA003: "Height" };
          const readIfd = (offset, depth) => {
            if (depth > 3 || offset <= 0 || tiff + offset + 2 > buf.length) return;
            const count = u16(tiff + offset);
            for (let e = 0; e < count; e += 1) {
              const entry = tiff + offset + 2 + e * 12;
              if (entry + 12 > buf.length) break;
              const tag = u16(entry), type = u16(entry + 2), num = u32(entry + 4);
              const valueOffset = entry + 8;
              if (tag === 0x8769 || tag === 0x8825) {
                if (tag === 0x8825) out.push(["GPS location", "Present — this photo may reveal where it was taken"]);
                readIfd(u32(valueOffset), depth + 1);
                continue;
              }
              if (!names[tag]) continue;
              let value = "";
              if (type === 2) {
                const start = num <= 4 ? valueOffset : tiff + u32(valueOffset);
                value = new TextDecoder("latin1").decode(buf.slice(start, start + Math.min(num, 80))).replace(/\0/g, "").trim();
              } else if (type === 3) value = String(u16(valueOffset));
              else if (type === 4) value = String(u32(valueOffset));
              else if (type === 5) { const o = tiff + u32(valueOffset); value = u32(o) + "/" + u32(o + 4); }
              if (value) out.push([names[tag], value]);
            }
          };
          readIfd(u32(tiff + 4), 0);
          break;
        }
        if (marker === 0xDA) break;
        i += 2 + len;
      }
    } catch (e) { /* partial metadata is fine */ }
    return out;
  }

  const metaTable = (rows) => rows.length
    ? '<table class="meta-table">' + rows.map(([k, v]) => "<tr><td>" + esc(k) + "</td><td>" + esc(v) + "</td></tr>").join("") + "</table>"
    : '<p class="success">No embedded metadata found in this file. ✓</p>';

  /* ---------- tool renderers ---------- */
  const RENDERERS = {
    "metadata-remover": (panel) => {
      panel.innerHTML = '<p class="note">Re-encoding an image from its pixels drops EXIF, GPS, camera, XMP/IPTC and AI-generation tags. PDFs get their document fields wiped. The cleaned file is created on this device.</p><div id="mrBody"></div>';
      const body = $("#mrBody", panel);
      const handle = async (files) => {
        const file = files[0];
        if (!file) return;
        body.innerHTML = '<p class="note">Reading ' + esc(file.name) + " (" + fmtBytes(file.size) + ")…</p>";
        try {
          if (file.type === "application/pdf" || /\.pdf$/i.test(file.name)) {
            const { PDFDocument } = await loadPdfLib();
            const doc = await PDFDocument.load(await file.arrayBuffer());
            const before = [["Title", doc.getTitle() || "—"], ["Author", doc.getAuthor() || "—"], ["Creator", doc.getCreator() || "—"], ["Producer", doc.getProducer() || "—"], ["Pages", String(doc.getPageCount())]];
            doc.setTitle(""); doc.setAuthor(""); doc.setCreator(""); doc.setProducer(""); doc.setSubject(""); doc.setKeywords([]);
            const bytes = await doc.save();
            body.innerHTML = "<h3>Metadata found</h3>" + metaTable(before) +
              '<p class="success">Cleaned PDF ready — document fields wiped. (' + fmtBytes(bytes.length) + ")</p>" +
              actions(btn("mrDownload", "Download cleaned PDF", true));
            $("#mrDownload", body).onclick = () => download(new Blob([bytes], { type: "application/pdf" }), file.name.replace(/\.pdf$/i, "") + "-clean.pdf");
            return;
          }
          const before = await readMetadata(file);
          const { img } = await readImage(file);
          const canvas = document.createElement("canvas");
          canvas.width = img.naturalWidth; canvas.height = img.naturalHeight;
          canvas.getContext("2d").drawImage(img, 0, 0);
          const isPng = /png/i.test(file.type);
          const blob = await new Promise((res) => canvas.toBlob(res, isPng ? "image/png" : "image/jpeg", 0.92));
          if (!blob) throw new Error("Could not re-encode that image.");
          const after = await readMetadata(new File([blob], "clean", { type: blob.type }));
          body.innerHTML = "<h3>Metadata found in your file</h3>" + metaTable(before) +
            '<p class="success">Cleaned copy ready — ' + (after.length ? after.length + " tag(s) remain" : "no metadata remains") + ". " + fmtBytes(file.size) + " → " + fmtBytes(blob.size) + "</p>" +
            '<img class="preview-img" alt="Cleaned image preview" src="' + URL.createObjectURL(blob) + '">' +
            actions(btn("mrDownload", "Download cleaned image", true));
          $("#mrDownload", body).onclick = () => download(blob, file.name.replace(/\.[^.]+$/, "") + "-clean." + (isPng ? "png" : "jpg"));
        } catch (e) { body.innerHTML = '<p class="error">' + esc(e.message) + "</p>"; }
      };
      fileDrop(panel, "image/*,.pdf", false, handle, "Drop a photo or PDF to clean it");
      if (pendingFile) handle([pendingFile]);
    },

    "metadata-viewer": (panel) => {
      panel.innerHTML = '<p class="note">Read-only: this shows embedded tags without changing your file.</p><div id="mvBody"></div>';
      const body = $("#mvBody", panel);
      const handle = async (files) => {
        const file = files[0]; if (!file) return;
        body.innerHTML = '<p class="note">Reading ' + esc(file.name) + "…</p>";
        try {
          if (/pdf$/i.test(file.name) || file.type === "application/pdf") {
            const { PDFDocument } = await loadPdfLib();
            const doc = await PDFDocument.load(await file.arrayBuffer());
            body.innerHTML = metaTable([["File", file.name + " (" + fmtBytes(file.size) + ")"], ["Pages", String(doc.getPageCount())], ["Title", doc.getTitle() || "—"], ["Author", doc.getAuthor() || "—"], ["Creator", doc.getCreator() || "—"], ["Producer", doc.getProducer() || "—"]]);
            return;
          }
          const rows = await readMetadata(file);
          const { img } = await readImage(file).catch(() => ({ img: null }));
          if (img) rows.unshift(["Dimensions", img.naturalWidth + " × " + img.naturalHeight + " px"]);
          rows.unshift(["File", file.name + " (" + fmtBytes(file.size) + ")"]);
          body.innerHTML = metaTable(rows) + actions(btn("mvClean", "Clean this file →", true));
          $("#mvClean", body).onclick = () => openTool("metadata-remover", file);
        } catch (e) { body.innerHTML = '<p class="error">' + esc(e.message) + "</p>"; }
      };
      fileDrop(panel, "image/*,.pdf", false, handle, "Drop a photo or PDF to inspect it");
      if (pendingFile) handle([pendingFile]);
    },

    "prompt-builder": (panel) => {
      panel.innerHTML =
        '<div class="row">' + field("AI should act as", '<input type="text" id="pbRole" placeholder="a senior copywriter">') +
        field("Audience", '<input type="text" id="pbAudience" placeholder="small business owners">') + "</div>" +
        field("Task", textArea("pbTask", "Write a landing page headline and sub-headline for…", true)) +
        field("Context", textArea("pbContext", "Background, facts, links, constraints from your side…", true)) +
        '<div class="row">' + field("Tone", '<input type="text" id="pbTone" placeholder="friendly, direct, no hype">') +
        field("Output format", '<input type="text" id="pbFormat" placeholder="5 options, each under 12 words">') + "</div>" +
        field("Constraints", '<input type="text" id="pbConstraints" placeholder="No emojis. Indian English. Mention free trial.">') +
        actions(btn("pbBuild", "Build prompt", true) + btn("pbCopy", "Copy prompt")) + outputBox("pbOut", true);
      const build = () => {
        const out = L.buildPrompt({ role: $("#pbRole", panel).value, task: $("#pbTask", panel).value, context: $("#pbContext", panel).value, audience: $("#pbAudience", panel).value, tone: $("#pbTone", panel).value, format: $("#pbFormat", panel).value, constraints: $("#pbConstraints", panel).value });
        $("#pbOut", panel).textContent = out;
        return out;
      };
      $("#pbBuild", panel).onclick = build;
      $("#pbCopy", panel).onclick = () => copyText(build(), "Prompt copied");
      $$("input,textarea", panel).forEach((el) => el.addEventListener("input", build));
      build();
    },

    "token-counter": (panel) => {
      panel.innerHTML = field("Your text", textArea("tcIn", "Paste a prompt, document or chat history…", true)) +
        '<div class="stat-row" id="tcStats"></div>' +
        '<p class="note">Estimate only — real tokenizers differ by model. English averages roughly 4 characters per token; code and non-English text usually use more.</p>';
      const update = () => {
        const r = L.estimateTokens($("#tcIn", panel).value);
        $("#tcStats", panel).innerHTML =
          '<div class="stat"><strong>' + r.tokens.toLocaleString() + '</strong><span>estimated tokens</span></div>' +
          '<div class="stat"><strong>' + r.words.toLocaleString() + '</strong><span>words</span></div>' +
          '<div class="stat"><strong>' + r.characters.toLocaleString() + '</strong><span>characters</span></div>' +
          '<div class="stat"><strong>' + (r.charsPerToken || "—") + '</strong><span>chars / token</span></div>';
      };
      $("#tcIn", panel).addEventListener("input", update);
      update();
    },

    "text-cleaner": (panel) => {
      panel.innerHTML = field("AI draft", textArea("txIn", "Paste text that sounds stiff or padded…", true)) +
        actions(btn("txClean", "Clean it up", true) + btn("txCopy", "Copy cleaned text")) +
        '<p class="note" id="txNote">Rule-based cleanup: filler phrases, stiff words and formatting. It does not rewrite meaning, and it cannot make text “undetectable”.</p>' +
        outputBox("txOut", true);
      const clean = () => {
        const r = L.cleanAiText($("#txIn", panel).value);
        $("#txOut", panel).textContent = r.text;
        $("#txNote", panel).textContent = r.changes + " filler/stiff phrase(s) simplified. Rule-based cleanup — always read it once before sending.";
        return r.text;
      };
      $("#txClean", panel).onclick = clean;
      $("#txCopy", panel).onclick = () => copyText(clean(), "Cleaned text copied");
    },

    "image-prompt": (panel) => {
      panel.innerHTML =
        field("Subject", '<input type="text" id="ipSubject" placeholder="a small tea stall at dawn in Ahmedabad">') +
        '<div class="row">' + field("Setting", '<input type="text" id="ipSetting" placeholder="old city lane, steam rising">') +
        field("Style", '<input type="text" id="ipStyle" placeholder="cinematic photo, shallow depth of field">') + "</div>" +
        '<div class="row">' + field("Lighting", '<input type="text" id="ipLight" placeholder="golden hour, soft shadows">') +
        field("Camera", '<input type="text" id="ipCamera" placeholder="35mm lens, eye level">') + "</div>" +
        '<div class="row">' + field("Mood", '<input type="text" id="ipMood" placeholder="warm, nostalgic">') +
        field("Colors", '<input type="text" id="ipColors" placeholder="amber, teal, cream">') + "</div>" +
        '<div class="row">' + field("Avoid", '<input type="text" id="ipNegative" placeholder="text, watermark, extra fingers">') +
        field("Aspect ratio", '<select id="ipRatio"><option>1:1</option><option>16:9</option><option>9:16</option><option>4:5</option><option>3:2</option></select>') + "</div>" +
        actions(btn("ipCopy", "Copy image prompt", true)) + outputBox("ipOut", true);
      const build = () => {
        const out = L.buildImagePrompt({ subject: $("#ipSubject", panel).value, setting: $("#ipSetting", panel).value, style: $("#ipStyle", panel).value, lighting: $("#ipLight", panel).value, camera: $("#ipCamera", panel).value, mood: $("#ipMood", panel).value, colors: $("#ipColors", panel).value, negative: $("#ipNegative", panel).value, ratio: $("#ipRatio", panel).value });
        $("#ipOut", panel).textContent = out || "Fill in the subject to start building your prompt.";
        return out;
      };
      $$("input,select", panel).forEach((el) => el.addEventListener("input", build));
      $("#ipCopy", panel).onclick = () => copyText(build(), "Image prompt copied");
      build();
    },

    "pdf-merge": (panel) => {
      let files = [];
      panel.innerHTML = '<div id="pmBody"></div>';
      const body = $("#pmBody", panel);
      const render = () => {
        body.innerHTML = (files.length
          ? '<ul class="file-list">' + files.map((f, i) => "<li><span>" + (i + 1) + ". " + esc(f.name) + " (" + fmtBytes(f.size) + ')</span><button type="button" class="btn btn-small" data-remove="' + i + '">Remove</button></li>').join("") + "</ul>"
          : '<p class="note">Add two or more PDFs. They merge in the order listed.</p>') +
          actions(btn("pmMerge", "Merge PDFs", true) + btn("pmClear", "Clear")) + '<div id="pmMsg"></div>';
        $$("[data-remove]", body).forEach((b) => b.onclick = () => { files.splice(Number(b.dataset.remove), 1); render(); });
        $("#pmClear", body).onclick = () => { files = []; render(); };
        $("#pmMerge", body).onclick = async () => {
          const msg = $("#pmMsg", body);
          if (files.length < 2) { msg.innerHTML = '<p class="error">Add at least two PDFs first.</p>'; return; }
          msg.innerHTML = '<p class="note">Merging on this device…</p>';
          try {
            const { PDFDocument } = await loadPdfLib();
            const out = await PDFDocument.create();
            for (const file of files) {
              const src = await PDFDocument.load(await file.arrayBuffer());
              const pages = await out.copyPages(src, src.getPageIndices());
              pages.forEach((p) => out.addPage(p));
            }
            const bytes = await out.save();
            download(new Blob([bytes], { type: "application/pdf" }), "merged.pdf");
            msg.innerHTML = '<p class="success">Done — ' + out.getPageCount() + " pages, " + fmtBytes(bytes.length) + ". Download started.</p>";
          } catch (e) { msg.innerHTML = '<p class="error">' + esc(e.message) + "</p>"; }
        };
      };
      fileDrop(panel, ".pdf,application/pdf", true, (added) => { files = files.concat(added.filter((f) => /pdf$/i.test(f.name))); render(); }, "Drop PDFs here or click to choose");
      render();
      if (pendingFile) { files = [pendingFile]; render(); }
    },

    "pdf-split": (panel) => {
      let file = null, total = 0;
      panel.innerHTML = '<div id="psBody"></div>';
      const body = $("#psBody", panel);
      const handle = async (files) => {
        file = files[0]; if (!file) return;
        try {
          const { PDFDocument } = await loadPdfLib();
          const doc = await PDFDocument.load(await file.arrayBuffer());
          total = doc.getPageCount();
          body.innerHTML = '<p class="success">' + esc(file.name) + " — " + total + " pages.</p>" +
            field("Pages to extract", '<input type="text" id="psRange" placeholder="1, 3-5, 8  (or “all”)">') +
            actions(btn("psGo", "Extract pages", true)) + '<div id="psMsg"></div>';
          $("#psGo", body).onclick = async () => {
            const msg = $("#psMsg", body);
            try {
              const indices = L.parsePageRange($("#psRange", body).value, total);
              const src = await PDFDocument.load(await file.arrayBuffer());
              const out = await PDFDocument.create();
              const pages = await out.copyPages(src, indices);
              pages.forEach((p) => out.addPage(p));
              const bytes = await out.save();
              download(new Blob([bytes], { type: "application/pdf" }), file.name.replace(/\.pdf$/i, "") + "-pages.pdf");
              msg.innerHTML = '<p class="success">Done — extracted ' + indices.length + " page(s). Download started.</p>";
            } catch (e) { msg.innerHTML = '<p class="error">' + esc(e.message) + "</p>"; }
          };
        } catch (e) { body.innerHTML = '<p class="error">' + esc(e.message) + "</p>"; }
      };
      fileDrop(panel, ".pdf,application/pdf", false, handle, "Drop a PDF to split it");
      if (pendingFile) handle([pendingFile]);
    },

    "images-pdf": (panel) => {
      let files = [];
      panel.innerHTML = '<div id="ipBody"></div>';
      const body = $("#ipBody", panel);
      const render = () => {
        body.innerHTML = (files.length
          ? '<ul class="file-list">' + files.map((f, i) => "<li><span>" + (i + 1) + ". " + esc(f.name) + " (" + fmtBytes(f.size) + ')</span><button type="button" class="btn btn-small" data-remove="' + i + '">Remove</button></li>').join("") + "</ul>"
          : '<p class="note">Add JPG or PNG images. Each becomes one page, sized to the image.</p>') +
          actions(btn("ipGo", "Create PDF", true) + btn("ipClear", "Clear")) + '<div id="ipMsg"></div>';
        $$("[data-remove]", body).forEach((b) => b.onclick = () => { files.splice(Number(b.dataset.remove), 1); render(); });
        $("#ipClear", body).onclick = () => { files = []; render(); };
        $("#ipGo", body).onclick = async () => {
          const msg = $("#ipMsg", body);
          if (!files.length) { msg.innerHTML = '<p class="error">Add at least one image first.</p>'; return; }
          msg.innerHTML = '<p class="note">Building PDF on this device…</p>';
          try {
            const { PDFDocument } = await loadPdfLib();
            const doc = await PDFDocument.create();
            for (const file of files) {
              const bytes = await file.arrayBuffer();
              let embedded;
              if (/png/i.test(file.type) || /\.png$/i.test(file.name)) embedded = await doc.embedPng(bytes);
              else if (/jpe?g/i.test(file.type) || /\.jpe?g$/i.test(file.name)) embedded = await doc.embedJpg(bytes);
              else {
                const { img } = await readImage(file);
                const canvas = document.createElement("canvas");
                canvas.width = img.naturalWidth; canvas.height = img.naturalHeight;
                canvas.getContext("2d").drawImage(img, 0, 0);
                const blob = await new Promise((res) => canvas.toBlob(res, "image/png"));
                embedded = await doc.embedPng(await blob.arrayBuffer());
              }
              const page = doc.addPage([embedded.width, embedded.height]);
              page.drawImage(embedded, { x: 0, y: 0, width: embedded.width, height: embedded.height });
            }
            const out = await doc.save();
            download(new Blob([out], { type: "application/pdf" }), "images.pdf");
            msg.innerHTML = '<p class="success">Done — ' + doc.getPageCount() + " page(s), " + fmtBytes(out.length) + ". Download started.</p>";
          } catch (e) { msg.innerHTML = '<p class="error">' + esc(e.message) + "</p>"; }
        };
      };
      fileDrop(panel, "image/*", true, (added) => { files = files.concat(added.filter((f) => f.type.startsWith("image/"))); render(); }, "Drop images here or click to choose");
      render();
    },

    "pdf-metadata": (panel) => {
      panel.innerHTML = '<div id="pdBody"></div>';
      const body = $("#pdBody", panel);
      const handle = async (files) => {
        const file = files[0]; if (!file) return;
        try {
          const { PDFDocument } = await loadPdfLib();
          const doc = await PDFDocument.load(await file.arrayBuffer());
          body.innerHTML = '<p class="success">' + esc(file.name) + " — " + doc.getPageCount() + " pages.</p>" +
            field("Title", '<input type="text" id="pdTitle" value="' + esc(doc.getTitle() || "") + '">') +
            field("Author", '<input type="text" id="pdAuthor" value="' + esc(doc.getAuthor() || "") + '">') +
            '<div class="row">' + field("Creator", '<input type="text" id="pdCreator" value="' + esc(doc.getCreator() || "") + '">') +
            field("Producer", '<input type="text" id="pdProducer" value="' + esc(doc.getProducer() || "") + '">') + "</div>" +
            actions(btn("pdSave", "Save with these fields", true) + btn("pdWipe", "Wipe all metadata")) + '<div id="pdMsg"></div>';
          const save = async (wipe) => {
            const fresh = await PDFDocument.load(await file.arrayBuffer());
            fresh.setTitle(wipe ? "" : $("#pdTitle", body).value);
            fresh.setAuthor(wipe ? "" : $("#pdAuthor", body).value);
            fresh.setCreator(wipe ? "" : $("#pdCreator", body).value);
            fresh.setProducer(wipe ? "" : $("#pdProducer", body).value);
            if (wipe) { fresh.setSubject(""); fresh.setKeywords([]); }
            const bytes = await fresh.save();
            download(new Blob([bytes], { type: "application/pdf" }), file.name.replace(/\.pdf$/i, "") + (wipe ? "-clean.pdf" : "-updated.pdf"));
            $("#pdMsg", body).innerHTML = '<p class="success">Done. Download started.</p>';
          };
          $("#pdSave", body).onclick = () => save(false);
          $("#pdWipe", body).onclick = () => save(true);
        } catch (e) { body.innerHTML = '<p class="error">' + esc(e.message) + "</p>"; }
      };
      fileDrop(panel, ".pdf,application/pdf", false, handle, "Drop a PDF to edit its metadata");
      if (pendingFile) handle([pendingFile]);
    },

    "markdown": (panel) => {
      panel.innerHTML = field("Markdown", textArea("mdIn", "# Hello\n\nWrite **bold**, *italic*, `code`, [links](https://devbysaif.in) and lists:\n\n- one\n- two")) +
        actions(btn("mdCopyHtml", "Copy HTML") + btn("mdPrint", "Print / Save as PDF", true)) +
        field("Preview", '<div class="md-preview" id="mdPreview"></div>');
      const update = () => { $("#mdPreview", panel).innerHTML = L.markdownToHtml($("#mdIn", panel).value); };
      $("#mdIn", panel).addEventListener("input", update);
      $("#mdCopyHtml", panel).onclick = () => copyText(L.markdownToHtml($("#mdIn", panel).value), "HTML copied");
      $("#mdPrint", panel).onclick = () => {
        const win = window.open("", "_blank");
        if (!win) { toast("Allow pop-ups to print"); return; }
        win.document.write("<title>Document</title><style>body{font-family:Georgia,serif;max-width:720px;margin:40px auto;padding:0 20px;line-height:1.6}code{background:#eee;padding:1px 5px;border-radius:4px}pre{background:#f4f4f4;padding:14px;overflow:auto}</style>" + L.markdownToHtml($("#mdIn", panel).value));
        win.document.close(); win.focus(); win.print();
      };
      if (pendingFile) pendingFile.text().then((t) => { $("#mdIn", panel).value = t; update(); });
      update();
    },

    "word-counter": (panel) => {
      panel.innerHTML = field("Your text", textArea("wcIn", "Start typing or paste your text…", true)) + '<div class="stat-row" id="wcStats"></div>';
      const update = () => {
        const s = L.wordStats($("#wcIn", panel).value);
        $("#wcStats", panel).innerHTML =
          '<div class="stat"><strong>' + s.words + '</strong><span>words</span></div>' +
          '<div class="stat"><strong>' + s.characters + '</strong><span>characters</span></div>' +
          '<div class="stat"><strong>' + s.charactersNoSpaces + '</strong><span>without spaces</span></div>' +
          '<div class="stat"><strong>' + s.sentences + '</strong><span>sentences</span></div>' +
          '<div class="stat"><strong>' + s.paragraphs + '</strong><span>paragraphs</span></div>' +
          '<div class="stat"><strong>' + s.readingMinutes + ' min</strong><span>reading time</span></div>';
      };
      $("#wcIn", panel).addEventListener("input", update);
      if (pendingFile) pendingFile.text().then((t) => { $("#wcIn", panel).value = t; update(); });
      update();
    },

    "json": (panel) => {
      panel.innerHTML = field("JSON input", textArea("jsIn", '{"name":"LocalBench","local":true,"tools":28}')) +
        actions(btn("jsFormat", "Format", true) + btn("jsMinify", "Minify") + btn("jsSample", "Load sample") + btn("jsCopy", "Copy result")) +
        '<div id="jsMsg"></div>' + outputBox("jsOut");
      const run = (indent) => {
        try {
          const out = L.formatJson($("#jsIn", panel).value, indent);
          $("#jsOut", panel).textContent = out;
          $("#jsMsg", panel).innerHTML = '<p class="success">Valid JSON ✓</p>';
          return out;
        } catch (e) {
          $("#jsOut", panel).textContent = "";
          $("#jsMsg", panel).innerHTML = '<p class="error">Invalid JSON: ' + esc(e.message) + "</p>";
          return "";
        }
      };
      $("#jsFormat", panel).onclick = () => run(2);
      $("#jsMinify", panel).onclick = () => run(0);
      $("#jsSample", panel).onclick = () => { $("#jsIn", panel).value = '{"name":"LocalBench","local":true,"tools":28,"categories":["AI & Privacy","Documents","Developer","Everyday"]}'; run(2); };
      $("#jsCopy", panel).onclick = () => { const out = run(2); if (out) copyText(out, "JSON copied"); };
      if (pendingFile) pendingFile.text().then((t) => { $("#jsIn", panel).value = t; run(2); });
    },

    "base64": (panel) => {
      panel.innerHTML = field("Text", textArea("b64In", "Type or paste text…", true)) +
        actions(btn("b64Enc", "Encode →", true) + btn("b64Dec", "← Decode") + btn("b64Copy", "Copy result")) +
        '<div id="b64Msg"></div>' + outputBox("b64Out");
      const run = (encode) => {
        try {
          const out = encode ? L.base64Encode($("#b64In", panel).value) : L.base64Decode($("#b64In", panel).value);
          $("#b64Out", panel).textContent = out;
          $("#b64Msg", panel).innerHTML = "";
          return out;
        } catch (e) {
          $("#b64Msg", panel).innerHTML = '<p class="error">That does not look like valid Base64.</p>';
          return "";
        }
      };
      $("#b64Enc", panel).onclick = () => run(true);
      $("#b64Dec", panel).onclick = () => run(false);
      $("#b64Copy", panel).onclick = () => { const out = $("#b64Out", panel).textContent; if (out) copyText(out, "Copied"); };
    },

    "url": (panel) => {
      panel.innerHTML = field("URL or text", textArea("urlIn", "https://example.com/search?q=hello world&lang=en", true)) +
        actions(btn("urlEnc", "Encode", true) + btn("urlDec", "Decode") + btn("urlCopy", "Copy result")) +
        '<div id="urlMsg"></div>' + outputBox("urlOut");
      const run = (encode) => {
        try {
          const value = $("#urlIn", panel).value;
          const out = encode ? encodeURIComponent(value) : decodeURIComponent(value);
          $("#urlOut", panel).textContent = out;
          $("#urlMsg", panel).innerHTML = "";
        } catch (e) { $("#urlMsg", panel).innerHTML = '<p class="error">That string cannot be decoded — check the % sequences.</p>'; }
      };
      $("#urlEnc", panel).onclick = () => run(true);
      $("#urlDec", panel).onclick = () => run(false);
      $("#urlCopy", panel).onclick = () => { const out = $("#urlOut", panel).textContent; if (out) copyText(out, "Copied"); };
    },

    "jwt": (panel) => {
      panel.innerHTML = field("JWT token", textArea("jwtIn", "eyJhbGciOi…")) +
        actions(btn("jwtGo", "Decode token", true)) +
        '<p class="note">Decoding only reads the token. It does not verify the signature, and the token never leaves this tab.</p><div id="jwtOut"></div>';
      $("#jwtGo", panel).onclick = () => {
        try {
          const r = L.decodeJwt($("#jwtIn", panel).value);
          let extra = "";
          if (r.payload.exp) extra = '<p class="note">Expires: ' + esc(new Date(r.payload.exp * 1000).toLocaleString()) + (Date.now() > r.payload.exp * 1000 ? " (expired)" : "") + "</p>";
          $("#jwtOut", panel).innerHTML = "<h3>Header</h3>" + '<div class="output">' + esc(JSON.stringify(r.header, null, 2)) + "</div>" +
            "<h3>Payload</h3>" + '<div class="output">' + esc(JSON.stringify(r.payload, null, 2)) + "</div>" + extra;
        } catch (e) { $("#jwtOut", panel).innerHTML = '<p class="error">' + esc(e.message) + "</p>"; }
      };
    },

    "uuid": (panel) => {
      panel.innerHTML = '<div class="row">' + field("How many", '<input type="number" id="uuCount" value="5" min="1" max="100">') + "</div>" +
        actions(btn("uuGo", "Generate UUIDs", true) + btn("uuCopy", "Copy all")) + outputBox("uuOut");
      const gen = () => {
        const n = Math.min(100, Math.max(1, Number($("#uuCount", panel).value) || 1));
        const list = Array.from({ length: n }, () => crypto.randomUUID());
        $("#uuOut", panel).textContent = list.join("\n");
        return list.join("\n");
      };
      $("#uuGo", panel).onclick = gen;
      $("#uuCopy", panel).onclick = () => copyText(gen(), "UUIDs copied");
      gen();
    },

    "hash": (panel) => {
      panel.innerHTML = field("Text to hash", textArea("hsIn", "Type or paste text…", true)) +
        actions(btn("hsGo", "Generate hashes", true)) + '<div id="hsOut"></div><div id="hsFile"></div>';
      const hex = (buf) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
      const hashAll = async (bytes) => {
        const rows = [];
        for (const algo of ["SHA-1", "SHA-256", "SHA-384", "SHA-512"]) {
          rows.push([algo, hex(await crypto.subtle.digest(algo, bytes))]);
        }
        return rows;
      };
      $("#hsGo", panel).onclick = async () => {
        const rows = await hashAll(new TextEncoder().encode($("#hsIn", panel).value));
        $("#hsOut", panel).innerHTML = metaTable(rows);
      };
      fileDrop($("#hsFile", panel), "*", false, async (files) => {
        const file = files[0]; if (!file) return;
        $("#hsOut", panel).innerHTML = '<p class="note">Hashing ' + esc(file.name) + "…</p>";
        const rows = await hashAll(await file.arrayBuffer());
        $("#hsOut", panel).innerHTML = "<h3>" + esc(file.name) + " (" + fmtBytes(file.size) + ")</h3>" + metaTable(rows);
      }, "…or drop a file to hash it");
    },

    "regex": (panel) => {
      panel.innerHTML = '<div class="row">' + field("Pattern", '<input type="text" id="rxPattern" placeholder="\\b\\w+@\\w+\\.\\w+\\b">') +
        field("Flags", '<input type="text" id="rxFlags" value="gi">') + "</div>" +
        field("Test text", textArea("rxText", "Contact saifmodan000@gmail.com or visit devbysaif.in", true)) +
        '<div id="rxOut"></div>';
      const update = () => {
        const out = $("#rxOut", panel);
        try {
          const flags = $("#rxFlags", panel).value.replace(/[^dgimsuvy]/g, "");
          const re = new RegExp($("#rxPattern", panel).value, flags.includes("g") ? flags : flags + "g");
          const matches = [...$("#rxText", panel).value.matchAll(re)];
          out.innerHTML = '<p class="' + (matches.length ? "success" : "note") + '">' + matches.length + " match(es)</p>" +
            (matches.length ? '<div class="output">' + matches.map((m, i) => (i + 1) + ". " + esc(m[0]) + "  (index " + m.index + ")").join("\n") + "</div>" : "");
        } catch (e) { out.innerHTML = '<p class="error">Invalid pattern: ' + esc(e.message) + "</p>"; }
      };
      $$("input,textarea", panel).forEach((el) => el.addEventListener("input", update));
      update();
    },

    "timestamp": (panel) => {
      const now = Math.floor(Date.now() / 1000);
      panel.innerHTML = '<div class="row">' + field("Unix timestamp (seconds or ms)", '<input type="text" id="tsIn" value="' + now + '">') +
        field("Date & time", '<input type="text" id="tsDate" placeholder="2026-12-30 19:40">') + "</div>" +
        actions(btn("tsNow", "Use current time", true)) + '<div id="tsOut"></div>';
      const show = (ms) => {
        const d = new Date(ms);
        $("#tsOut", panel).innerHTML = metaTable([
          ["Unix seconds", String(Math.floor(ms / 1000))],
          ["Unix milliseconds", String(ms)],
          ["Local time", d.toLocaleString()],
          ["UTC / ISO", d.toISOString()],
        ]);
      };
      const fromTs = () => {
        let v = Number($("#tsIn", panel).value.trim());
        if (!Number.isFinite(v)) { $("#tsOut", panel).innerHTML = '<p class="error">Enter a numeric timestamp.</p>'; return; }
        if (Math.abs(v) < 1e12) v *= 1000;
        show(v);
      };
      $("#tsIn", panel).addEventListener("input", fromTs);
      $("#tsDate", panel).addEventListener("input", () => {
        const ms = Date.parse($("#tsDate", panel).value);
        if (Number.isFinite(ms)) { $("#tsIn", panel).value = Math.floor(ms / 1000); show(ms); }
      });
      $("#tsNow", panel).onclick = () => { $("#tsIn", panel).value = Math.floor(Date.now() / 1000); fromTs(); };
      fromTs();
    },

    "diff": (panel) => {
      panel.innerHTML = '<div class="row">' + field("Original", textArea("dfA", "First version…", true)) +
        field("Changed", textArea("dfB", "Second version…", true)) + "</div>" +
        actions(btn("dfGo", "Compare", true)) + '<div id="dfOut"></div>';
      const run = () => {
        const rows = L.diffLines($("#dfA", panel).value, $("#dfB", panel).value);
        const added = rows.filter((r) => r.type === "add").length;
        const removed = rows.filter((r) => r.type === "remove").length;
        $("#dfOut", panel).innerHTML = '<p class="note">' + added + " line(s) added · " + removed + " removed</p>" +
          '<div class="output">' + rows.map((r) =>
            '<span class="diff-' + r.type + '">' + (r.type === "add" ? "+ " : r.type === "remove" ? "- " : "  ") + esc(r.text) + "</span>").join("\n") + "</div>";
      };
      $("#dfGo", panel).onclick = run;
      $$("textarea", panel).forEach((el) => el.addEventListener("input", run));
    },

    "gst": (panel) => {
      panel.innerHTML = '<div class="row">' + field("Amount (₹)", '<input type="number" id="gstAmt" value="10000" min="0">') +
        field("GST rate %", '<select id="gstRate"><option>0</option><option>5</option><option>12</option><option selected>18</option><option>28</option></select>') + "</div>" +
        '<div class="row">' + field("Mode", '<select id="gstMode"><option value="add">Add GST to amount</option><option value="remove">Amount already includes GST</option></select>') +
        field("Sale type", '<select id="gstType"><option value="intra">Within state (CGST + SGST)</option><option value="inter">Inter-state (IGST)</option></select>') + "</div>" +
        '<div id="gstOut"></div>';
      const update = () => {
        try {
          const r = L.gstCalc($("#gstAmt", panel).value, $("#gstRate", panel).value, $("#gstMode", panel).value, $("#gstType", panel).value === "inter");
          $("#gstOut", panel).innerHTML = '<div class="stat-row">' +
            '<div class="stat"><strong>' + money(r.base) + '</strong><span>base amount</span></div>' +
            '<div class="stat"><strong>' + money(r.tax) + '</strong><span>total GST</span></div>' +
            (r.igst ? '<div class="stat"><strong>' + money(r.igst) + '</strong><span>IGST</span></div>'
              : '<div class="stat"><strong>' + money(r.cgst) + '</strong><span>CGST</span></div><div class="stat"><strong>' + money(r.sgst) + '</strong><span>SGST</span></div>') +
            '<div class="stat"><strong>' + money(r.total) + '</strong><span>invoice total</span></div></div>';
        } catch (e) { $("#gstOut", panel).innerHTML = '<p class="error">' + esc(e.message) + "</p>"; }
      };
      $$("input,select", panel).forEach((el) => el.addEventListener("input", update));
      update();
    },

    "emi": (panel) => {
      panel.innerHTML = '<div class="row">' + field("Loan amount (₹)", '<input type="number" id="emiP" value="500000" min="0">') +
        field("Interest rate % / year", '<input type="number" id="emiR" value="9" min="0" step="0.1">') +
        field("Tenure (months)", '<input type="number" id="emiN" value="60" min="1">') + "</div>" +
        '<div id="emiOut"></div>';
      const update = () => {
        try {
          const r = L.emiCalc($("#emiP", panel).value, $("#emiR", panel).value, $("#emiN", panel).value);
          $("#emiOut", panel).innerHTML = '<div class="stat-row">' +
            '<div class="stat"><strong>' + money(r.emi) + '</strong><span>monthly EMI</span></div>' +
            '<div class="stat"><strong>' + money(r.totalInterest) + '</strong><span>total interest</span></div>' +
            '<div class="stat"><strong>' + money(r.totalPayable) + '</strong><span>total payable</span></div></div>';
        } catch (e) { $("#emiOut", panel).innerHTML = '<p class="error">' + esc(e.message) + "</p>"; }
      };
      $$("input", panel).forEach((el) => el.addEventListener("input", update));
      update();
    },

    "qr": (panel) => {
      panel.innerHTML = field("Text, link or UPI ID", '<input type="text" id="qrIn" placeholder="https://devbysaif.in">') +
        '<div class="row">' + field("Size", '<select id="qrSize"><option value="256">256 px</option><option value="512" selected>512 px</option><option value="1024">1024 px</option></select>') + "</div>" +
        actions(btn("qrGo", "Generate QR code", true) + btn("qrDownload", "Download PNG")) +
        '<div id="qrOut"></div>';
      let canvas = null;
      const gen = async () => {
        const value = $("#qrIn", panel).value.trim();
        const out = $("#qrOut", panel);
        if (!value) { out.innerHTML = '<p class="error">Enter text or a link first.</p>'; return; }
        try {
          const QRCode = await loadQr();
          canvas = document.createElement("canvas");
          await QRCode.toCanvas(canvas, value, { width: Number($("#qrSize", panel).value), margin: 2, color: { dark: "#0b0f14", light: "#ffffff" } });
          canvas.className = "preview-img";
          out.innerHTML = "";
          out.appendChild(canvas);
        } catch (e) { out.innerHTML = '<p class="error">' + esc(e.message || "Could not generate that QR code.") + "</p>"; }
      };
      $("#qrGo", panel).onclick = gen;
      $("#qrDownload", panel).onclick = () => {
        if (!canvas) { toast("Generate a QR code first"); return; }
        canvas.toBlob((blob) => download(blob, "qr-code.png"), "image/png");
      };
    },

    "password": (panel) => {
      panel.innerHTML = field("Length: <span id=\"pwLenLabel\">16</span>", '<input type="range" id="pwLen" min="8" max="64" value="16">') +
        '<div class="row">' +
        '<label class="check"><input type="checkbox" id="pwUpper" checked> A–Z</label>' +
        '<label class="check"><input type="checkbox" id="pwLower" checked> a–z</label>' +
        '<label class="check"><input type="checkbox" id="pwDigits" checked> 0–9</label>' +
        '<label class="check"><input type="checkbox" id="pwSymbols" checked> Symbols</label></div>' +
        actions(btn("pwGo", "Generate password", true) + btn("pwCopy", "Copy password")) +
        outputBox("pwOut") + '<p class="note" id="pwStrength"></p>';
      const gen = () => {
        let pool = "";
        if ($("#pwUpper", panel).checked) pool += "ABCDEFGHJKLMNPQRSTUVWXYZ";
        if ($("#pwLower", panel).checked) pool += "abcdefghijkmnpqrstuvwxyz";
        if ($("#pwDigits", panel).checked) pool += "23456789";
        if ($("#pwSymbols", panel).checked) pool += "!@#$%^&*()-_=+[]{};:,.?";
        const len = Number($("#pwLen", panel).value);
        $("#pwLenLabel", panel).textContent = len;
        if (!pool) { $("#pwOut", panel).textContent = "Pick at least one character type."; return ""; }
        const rand = new Uint32Array(len);
        crypto.getRandomValues(rand);
        const password = [...rand].map((n) => pool[n % pool.length]).join("");
        $("#pwOut", panel).textContent = password;
        const bits = Math.round(len * Math.log2(pool.length));
        $("#pwStrength", panel).textContent = "About " + bits + " bits of entropy — " + (bits >= 90 ? "very strong." : bits >= 60 ? "strong." : "consider a longer password.");
        return password;
      };
      $("#pwGo", panel).onclick = gen;
      $("#pwCopy", panel).onclick = () => { const p = $("#pwOut", panel).textContent; if (p) copyText(p, "Password copied"); };
      $$("input", panel).forEach((el) => el.addEventListener("input", gen));
      gen();
    },

    "palette": (panel) => {
      panel.innerHTML = '<div class="row">' + field("Base hue", '<input type="range" id="palHue" min="0" max="360" value="150">') +
        field("Harmony", '<select id="palMode"><option value="analogous">Analogous</option><option value="complementary">Complementary</option><option value="triadic">Triadic</option><option value="mono">Monochrome</option></select>') + "</div>" +
        actions(btn("palRandom", "Random palette", true) + btn("palCopy", "Copy all hex codes")) +
        '<div class="swatches" id="palOut"></div><p class="note">Click any swatch to copy its hex code.</p>';
      const render = () => {
        const colors = L.palette(Number($("#palHue", panel).value), $("#palMode", panel).value);
        $("#palOut", panel).innerHTML = colors.map((c) =>
          '<button type="button" class="swatch" data-hex="' + c + '" style="background:' + c + ';color:#0b0f14">' + c + "</button>").join("");
        $$(".swatch", panel).forEach((s) => s.onclick = () => copyText(s.dataset.hex, s.dataset.hex + " copied"));
        return colors;
      };
      $$("input,select", panel).forEach((el) => el.addEventListener("input", render));
      $("#palRandom", panel).onclick = () => { $("#palHue", panel).value = Math.floor(Math.random() * 361); render(); };
      $("#palCopy", panel).onclick = () => copyText(render().join(", "), "Palette copied");
      render();
    },

    "image-resize": (panel) => {
      let source = null;
      panel.innerHTML = '<div id="irBody"></div>';
      const body = $("#irBody", panel);
      const handle = async (files) => {
        const file = files[0]; if (!file) return;
        try {
          const { img } = await readImage(file);
          source = { file, img };
          body.innerHTML = '<p class="success">' + esc(file.name) + " — " + img.naturalWidth + " × " + img.naturalHeight + " px, " + fmtBytes(file.size) + "</p>" +
            '<div class="row">' + field("Width (px)", '<input type="number" id="irW" value="' + img.naturalWidth + '" min="1">') +
            field("Height (px)", '<input type="number" id="irH" value="' + img.naturalHeight + '" min="1">') +
            field("Format", '<select id="irFormat"><option value="image/jpeg">JPG</option><option value="image/png">PNG</option><option value="image/webp">WebP</option></select>') + "</div>" +
            field('Quality: <span id="irQLabel">82</span>%', '<input type="range" id="irQ" min="10" max="100" value="82">') +
            actions(btn("irGo", "Resize & download", true)) + '<div id="irMsg"></div>';
          const ratio = img.naturalWidth / img.naturalHeight;
          $("#irW", body).addEventListener("input", (e) => { $("#irH", body).value = Math.max(1, Math.round(Number(e.target.value) / ratio)); });
          $("#irH", body).addEventListener("input", (e) => { $("#irW", body).value = Math.max(1, Math.round(Number(e.target.value) * ratio)); });
          $("#irQ", body).addEventListener("input", (e) => { $("#irQLabel", body).textContent = e.target.value; });
          $("#irGo", body).onclick = () => {
            const canvas = document.createElement("canvas");
            canvas.width = Math.max(1, Number($("#irW", body).value));
            canvas.height = Math.max(1, Number($("#irH", body).value));
            const ctx = canvas.getContext("2d");
            if ($("#irFormat", body).value === "image/jpeg") { ctx.fillStyle = "#ffffff"; ctx.fillRect(0, 0, canvas.width, canvas.height); }
            ctx.drawImage(source.img, 0, 0, canvas.width, canvas.height);
            const type = $("#irFormat", body).value;
            canvas.toBlob((blob) => {
              if (!blob) { $("#irMsg", body).innerHTML = '<p class="error">That format is not supported by this browser.</p>'; return; }
              const ext = type.split("/")[1].replace("jpeg", "jpg");
              download(blob, source.file.name.replace(/\.[^.]+$/, "") + "-" + canvas.width + "x" + canvas.height + "." + ext);
              $("#irMsg", body).innerHTML = '<p class="success">Done — ' + fmtBytes(source.file.size) + " → " + fmtBytes(blob.size) + ". Download started. Metadata is stripped too.</p>";
            }, type, Number($("#irQ", body).value) / 100);
          };
        } catch (e) { body.innerHTML = '<p class="error">' + esc(e.message) + "</p>"; }
      };
      fileDrop(panel, "image/*", false, handle, "Drop an image to resize or compress it");
      if (pendingFile) handle([pendingFile]);
    },

    "case": (panel) => {
      panel.innerHTML = field("Your text", textArea("csIn", "the quick brown fox jumps over the lazy dog", true)) +
        '<div class="actions">' + ["upper|UPPERCASE", "lower|lowercase", "title|Title Case", "sentence|Sentence case", "camel|camelCase", "snake|snake_case", "kebab|kebab-case"]
          .map((m) => { const [mode, label] = m.split("|"); return '<button type="button" class="btn btn-small" data-case="' + mode + '">' + label + "</button>"; }).join("") +
        btn("csCopy", "Copy result", true) + "</div>" + outputBox("csOut", true);
      let mode = "title";
      const update = () => { $("#csOut", panel).textContent = L.convertCase($("#csIn", panel).value, mode); };
      $$("[data-case]", panel).forEach((b) => b.onclick = () => { mode = b.dataset.case; update(); });
      $("#csIn", panel).addEventListener("input", update);
      $("#csCopy", panel).onclick = () => copyText($("#csOut", panel).textContent, "Copied");
      update();
    },

    "lorem": (panel) => {
      panel.innerHTML = '<div class="row">' + field("Paragraphs", '<input type="number" id="loP" value="3" min="1" max="20">') +
        field("Words per paragraph", '<input type="number" id="loW" value="50" min="5" max="300">') + "</div>" +
        actions(btn("loGo", "Generate", true) + btn("loCopy", "Copy text")) + outputBox("loOut", true);
      const gen = () => {
        const text = L.lorem(Math.min(20, Math.max(1, Number($("#loP", panel).value) || 1)), Math.min(300, Math.max(5, Number($("#loW", panel).value) || 50)));
        $("#loOut", panel).textContent = text;
        return text;
      };
      $("#loGo", panel).onclick = gen;
      $("#loCopy", panel).onclick = () => copyText($("#loOut", panel).textContent, "Lorem ipsum copied");
      gen();
    },
  };

  /* ---------- search palette ---------- */
  function openPalette() {
    $("#palette").hidden = false;
    $("#paletteInput").value = "";
    renderPalette("");
    setTimeout(() => $("#paletteInput").focus(), 30);
  }
  function closePalette() { $("#palette").hidden = true; }
  function renderPalette(query) {
    const q = query.trim().toLowerCase();
    const list = TOOLS.filter((t) => !q || (t.name + " " + t.desc + " " + catName(t.cat)).toLowerCase().includes(q)).slice(0, 9);
    $("#paletteResults").innerHTML = list.length
      ? list.map((t) => '<button type="button" data-open-tool="' + t.id + '"><span>' + esc(t.icon) + " " + esc(t.name) + "</span><small>" + esc(catName(t.cat)) + "</small></button>").join("")
      : '<p class="note" style="padding:10px">No tools match “' + esc(query) + '”.</p>';
  }

  /* ---------- global events ---------- */
  document.addEventListener("click", (e) => {
    const fav = e.target.closest("[data-fav]");
    if (fav) { e.stopPropagation(); toggleFavorite(fav.dataset.fav); return; }
    const opener = e.target.closest("[data-open-tool]");
    if (opener) { closePalette(); openTool(opener.dataset.openTool); return; }
    const card = e.target.closest(".card[data-tool]");
    if (card) { openTool(card.dataset.tool); return; }
    const cat = e.target.closest("[data-cat]");
    if (cat) { setCategory(cat.dataset.cat); return; }
    const scroller = e.target.closest("[data-scroll-to]");
    if (scroller) { document.getElementById(scroller.dataset.scrollTo).scrollIntoView({ behavior: "smooth" }); }
  });
  document.addEventListener("keydown", (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") { e.preventDefault(); openPalette(); }
    if (e.key === "Escape") closePalette();
    if (e.key === "Enter" && !$("#palette").hidden && document.activeElement === $("#paletteInput")) {
      const first = $("#paletteResults [data-open-tool]");
      if (first) { closePalette(); openTool(first.dataset.openTool); }
    }
    const card = e.target.closest && e.target.closest(".card[data-tool]");
    if (card && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); openTool(card.dataset.tool); }
  });
  $("#searchLaunch").addEventListener("click", openPalette);
  $("#paletteInput").addEventListener("input", (e) => renderPalette(e.target.value));
  $("#palette").addEventListener("click", (e) => { if (e.target === e.currentTarget) closePalette(); });
  $("#backBtn").addEventListener("click", () => { showHome(); renderHome(); });
  $("#toolFav").addEventListener("click", () => { if (currentTool) toggleFavorite(currentTool); });
  $("#brandHome").addEventListener("click", (e) => { e.preventDefault(); activeCategory = "all"; showHome(); renderHome(); window.scrollTo({ top: 0, behavior: "smooth" }); });
  $$(".bottom-nav button").forEach((b) => b.addEventListener("click", () => {
    const nav = b.dataset.nav;
    $$(".bottom-nav button").forEach((x) => x.classList.toggle("active", x === b));
    if (nav === "search") openPalette();
    else if (nav === "home") { activeCategory = "all"; showHome(); renderHome(); window.scrollTo({ top: 0, behavior: "smooth" }); }
    else if (nav === "browse") setCategory("all");
    else if (nav === "favorites") setCategory("favorites");
    else if (nav === "recent") { showHome(); renderHome(); $("#workspaceStrip").scrollIntoView({ behavior: "smooth" }); }
  }));

  /* hero drop zone routing */
  const dropzone = $("#dropzone"), dropInput = $("#dropInput");
  function routeFile(file) {
    if (!file) return;
    const name = file.name.toLowerCase();
    if (file.type.startsWith("image/")) openTool("metadata-remover", file);
    else if (name.endsWith(".pdf")) openTool("pdf-merge", file);
    else if (name.endsWith(".json")) openTool("json", file);
    else if (name.endsWith(".md") || name.endsWith(".markdown")) openTool("markdown", file);
    else if (name.endsWith(".txt")) openTool("word-counter", file);
    else toast("That file type is not supported yet — try a photo, PDF, JSON or text file");
  }
  dropzone.addEventListener("click", () => dropInput.click());
  dropzone.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); dropInput.click(); } });
  ["dragover", "dragenter"].forEach((ev) => dropzone.addEventListener(ev, (e) => { e.preventDefault(); dropzone.classList.add("drag"); }));
  ["dragleave", "drop"].forEach((ev) => dropzone.addEventListener(ev, (e) => { e.preventDefault(); dropzone.classList.remove("drag"); }));
  dropzone.addEventListener("drop", (e) => routeFile(e.dataTransfer.files[0]));
  dropInput.addEventListener("change", () => { routeFile(dropInput.files[0]); dropInput.value = ""; });

  renderHome();
})();
