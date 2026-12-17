/**
 * Real downloads for the prototype: a report as an HTML file (opens in any browser, prints to PDF) and supporting
 * files as a ZIP with one folder per item. The ZIP uses the "stored" method (no compression), so no library is needed.
 */
export function downloadBlob(name: string, blob: Blob) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);

/** A report document. `watermark` marks drafts ("Draft — not approved for submission"). */
export function reportHtml(o: { title: string; subtitle: string; watermark?: string; sections: { heading: string; body: string }[]; footer: string }) {
  return `<!doctype html><html><head><meta charset="utf-8"><title>${esc(o.title)}</title><style>
body{font:14px/1.6 system-ui,sans-serif;color:#101828;max-width:820px;margin:40px auto;padding:0 24px}
h1{font-size:24px;margin:0}h2{font-size:17px;margin:28px 0 6px;border-bottom:1px solid #e4e7ec;padding-bottom:4px}
.sub{color:#475467}.wm{position:fixed;top:40%;left:0;right:0;text-align:center;font-size:54px;font-weight:700;color:rgba(217,45,32,.12);transform:rotate(-24deg);pointer-events:none}
footer{margin-top:40px;color:#667085;font-size:12px;border-top:1px solid #e4e7ec;padding-top:8px}
</style></head><body>${o.watermark ? `<div class="wm">${esc(o.watermark)}</div>` : ''}
<h1>${esc(o.title)}</h1><p class="sub">${esc(o.subtitle)}</p>
${o.sections.map((s) => `<h2>${esc(s.heading)}</h2><p>${esc(s.body)}</p>`).join('\n')}
<footer>${esc(o.footer)}</footer></body></html>`;
}

/* ── minimal ZIP (stored) ── */
const CRC = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();
function crc32(b: Uint8Array) {
  let c = 0xffffffff;
  for (let i = 0; i < b.length; i++) c = CRC[(c ^ b[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
/** Files as `folder/name.ext` → text content. */
export function zipText(files: { path: string; text: string }[]): Blob {
  const enc = new TextEncoder();
  const parts: Uint8Array[] = [];
  const central: Uint8Array[] = [];
  let offset = 0;
  for (const f of files) {
    const name = enc.encode(f.path);
    const data = enc.encode(f.text);
    const crc = crc32(data);
    const local = new DataView(new ArrayBuffer(30));
    local.setUint32(0, 0x04034b50, true);
    local.setUint16(4, 20, true);
    local.setUint32(14, crc, true);
    local.setUint32(18, data.length, true);
    local.setUint32(22, data.length, true);
    local.setUint16(26, name.length, true);
    parts.push(new Uint8Array(local.buffer), name, data);
    const cen = new DataView(new ArrayBuffer(46));
    cen.setUint32(0, 0x02014b50, true);
    cen.setUint16(4, 20, true);
    cen.setUint16(6, 20, true);
    cen.setUint32(16, crc, true);
    cen.setUint32(20, data.length, true);
    cen.setUint32(24, data.length, true);
    cen.setUint16(28, name.length, true);
    cen.setUint32(42, offset, true);
    central.push(new Uint8Array(cen.buffer), name);
    offset += 30 + name.length + data.length;
  }
  const cenSize = central.reduce((n, p) => n + p.length, 0);
  const end = new DataView(new ArrayBuffer(22));
  end.setUint32(0, 0x06054b50, true);
  end.setUint16(8, files.length, true);
  end.setUint16(10, files.length, true);
  end.setUint32(12, cenSize, true);
  end.setUint32(16, offset, true);
  return new Blob([...parts, ...central, new Uint8Array(end.buffer)], { type: 'application/zip' });
}
