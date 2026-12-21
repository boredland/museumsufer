/**
 * pdf.js marks line ends on text items; joining on those keeps one visual
 * line per array entry. unpdf is imported lazily because this package's index
 * is also pulled into the app Workers, which never scrape; a static import
 * would make every Worker initialise pdf.js at module load.
 */
export async function pdfLines(data: Uint8Array): Promise<string[]> {
  const { getDocumentProxy } = await import("unpdf");
  const doc = await getDocumentProxy(data);
  const lines: string[] = [];
  for (let p = 1; p <= doc.numPages; p++) {
    const content = await (await doc.getPage(p)).getTextContent();
    let current = "";
    for (const item of content.items) {
      if (!("str" in item)) continue;
      current += item.str;
      if (item.hasEOL) {
        lines.push(current);
        current = "";
      }
    }
    if (current) lines.push(current);
  }
  return lines.map((l) => l.replace(/\s+/g, " ").trim()).filter(Boolean);
}
