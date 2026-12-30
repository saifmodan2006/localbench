# LocalBench

**53 free browser tools that never upload your files.** Strip AI and photo metadata, merge PDFs, format JSON, convert units, make invoices, generate QR codes — everything runs locally in your browser tab. No sign-up, no server, no tracking of what you type.

Live site: https://saifmodan2006.github.io/localbench/

Built by [Saif Modan](https://devbysaif.in/), Full Stack AI Engineer, Ahmedabad, India. Contact: saifmodan000@gmail.com

## Why LocalBench exists

Most "free online tools" upload your photos and documents to a server you know nothing about. LocalBench takes the opposite approach: every tool runs with browser APIs on your own device. Close the tab and your data is gone. The code is open source so you can verify that claim yourself.

## Tools

### AI & Privacy
- **AI Metadata Remover** — strip EXIF, GPS, camera, XMP/IPTC and AI-generation metadata from photos; wipe PDF document fields
- **Metadata Viewer** — inspect what a photo or PDF is hiding before you share it
- **AI Prompt Builder** — turn a rough idea into a structured prompt
- **Token Counter** — estimate token usage before pasting into an AI model
- **AI Text Cleaner** — rule-based removal of filler phrases and stiff formatting (honest limits stated in the tool)
- **Image Prompt Generator** — build detailed AI image prompts from simple ingredients
- **Text to Speech** — listen to text read aloud by your browser

### Documents
- **Merge PDF** · **Split / Extract PDF Pages** · **Images to PDF**
- **PDF Metadata Editor** — view, edit or wipe title/author/creator/producer
- **Markdown Preview** — render, copy HTML, print to PDF
- **Word Counter** — words, characters, sentences, reading time
- **Line Tools** — dedupe, sort, reverse, trim, number lines
- **Find & Replace** — plain or regex, with replacement count
- **Invoice Generator** — GST invoice with items, totals and amount in words; print/PDF
- **Signature Maker** — draw and download a transparent PNG

### Developer
- **JSON Formatter** · **Base64** · **URL Encode/Decode** · **JWT Decoder**
- **UUID Generator** · **Hash Generator** (SHA-1/256/384/512, text or file)
- **Regex Tester** · **Timestamp Converter** · **Diff Checker**
- **CSV ⇄ JSON** · **SQL Formatter** · **Cron Explainer**
- **Chmod Calculator** · **IP Subnet Calculator** · **Favicon Generator**
- **Color Converter** · **CSS Gradient Generator** · **Meta Tag Generator**
- **UTM Link Builder** · **Slug Generator**

### Everyday & Business
- **GST Calculator** (CGST/SGST or IGST) · **EMI Calculator**
- **QR Code Generator** · **Password Generator** · **Color Palette**
- **Image Resizer & Compressor** · **Image Format Converter** (JPG/PNG/WebP)
- **Unit Converter** · **Percentage** · **Age** · **Date Difference** · **BMI** calculators
- **Number to Words (Indian lakh/crore)** · **Timer / Stopwatch / Pomodoro**
- **Case Converter** · **Lorem Ipsum Generator**

Plus: drag-and-drop file routing, Ctrl/Cmd-K search, favorites and recents kept only in your browser, and a mobile bottom navigation.

## Privacy promise

- Files are read and processed on your device. Nothing is uploaded.
- No account, no analytics on your inputs, no history after the tab closes.
- Favorites/recents use `localStorage` in your browser only.
- Fonts (Fraunces, Outfit, JetBrains Mono) and two small libraries (pdf-lib for PDFs, qrcode for QR codes) load from a CDN the first time you open those tools. Your files still never leave the device.

## Run it locally

No build step. Clone and open `index.html`, or serve the folder:

```bash
git clone https://github.com/saifmodan2006/localbench.git
cd localbench
python3 -m http.server 8000
# open http://localhost:8000
```

## Tests

Pure logic (calculators, converters, parsers) lives in `js/logic.js` and is covered by Node tests:

```bash
node tests/logic.test.js
```

## Project structure

```
index.html        page shell
css/styles.css    light, colorful textured UI
js/logic.js       pure, tested tool logic (browser + Node)
js/app.js         tool registry, rendering, file handling
tests/            Node tests for the logic layer
docs/             research notes
```

## Contributing

Issues and pull requests are welcome — see [CONTRIBUTING.md](CONTRIBUTING.md). New tools must run fully client-side and state their limits honestly.

## License

[MIT](LICENSE) © 2026 Saif Modan

## Originality note

LocalBench is an original project: its own name, UI, copy and code. It was inspired by the general idea of private, local-first browser utilities. No text, code, design assets or branding were copied from any other website.
