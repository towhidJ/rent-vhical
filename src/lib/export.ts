/** Lightweight client-side exporters — CSV download + printable PDF (via window.print). */

export interface ExportColumn<T> {
  header: string;
  value: (row: T) => string | number;
}

export function exportToCsv<T>(filename: string, columns: ExportColumn<T>[], rows: T[]) {
  const escape = (v: string | number) => {
    const s = String(v ?? "");
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const header = columns.map((c) => escape(c.header)).join(",");
  const body = rows
    .map((r) => columns.map((c) => escape(c.value(r))).join(","))
    .join("\n");
  const csv = `${header}\n${body}`;
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `${filename}.csv`;
  link.click();
  URL.revokeObjectURL(url);
}

/** Opens a print window with a styled table the user can "Save as PDF". */
export function exportToPdf<T>(title: string, columns: ExportColumn<T>[], rows: T[]) {
  const win = window.open("", "_blank");
  if (!win) return;
  const head = columns.map((c) => `<th>${c.header}</th>`).join("");
  const body = rows
    .map(
      (r) =>
        `<tr>${columns.map((c) => `<td>${String(c.value(r) ?? "")}</td>`).join("")}</tr>`,
    )
    .join("");
  win.document.write(`
    <html><head><title>${title}</title>
    <style>
      body{font-family:system-ui,sans-serif;padding:24px;color:#111}
      h1{font-size:20px;margin-bottom:4px}
      .meta{color:#666;font-size:12px;margin-bottom:16px}
      table{width:100%;border-collapse:collapse;font-size:12px}
      th,td{border:1px solid #ddd;padding:6px 8px;text-align:left}
      th{background:#f3f4f6}
      tr:nth-child(even){background:#fafafa}
    </style></head><body>
    <h1>${title}</h1>
    <div class="meta">FleetRent — generated ${new Date().toLocaleString()}</div>
    <table><thead><tr>${head}</tr></thead><tbody>${body}</tbody></table>
    <script>window.onload=()=>window.print()</script>
    </body></html>`);
  win.document.close();
}
