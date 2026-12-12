import { fileToDataUrl, type Img } from "./sikk";

export type TextAttachment = { name: string; text: string };
export type Attachment = { kind: "image"; image: Img } | { kind: "text"; file: TextAttachment };

export async function readAttachment(file: File): Promise<Attachment> {
  if (file.size > 20 * 1024 * 1024) throw new Error(`${file.name}: o limite é 20 MB por arquivo.`);
  if (file.type.startsWith("image/") || /\.(png|jpe?g|webp|gif|bmp|svg|avif)$/i.test(file.name)) {
    return { kind: "image", image: { name: file.name, url: await fileToDataUrl(file, 1600) } };
  }
  let text: string;
  if (/\.pdf$/i.test(file.name)) {
    const pdfjs = await import("pdfjs-dist");
    const worker = await import("pdfjs-dist/build/pdf.worker.min.mjs?url");
    pdfjs.GlobalWorkerOptions.workerSrc = worker.default;
    const task = pdfjs.getDocument({ data: await file.arrayBuffer() });
    const pdf = await task.promise;
    try {
      const pages: string[] = [];
      for (let i = 1; i <= pdf.numPages; i++) {
        const page = await pdf.getPage(i);
        const content = await page.getTextContent();
        pages.push(content.items.map((item) => "str" in item ? item.str : "").join(" "));
      }
      text = pages.join("\n\n");
    } finally { await task.destroy(); }
    if (!text.trim()) throw new Error(`${file.name}: este PDF não tem texto selecionável. Envie as páginas como imagens.`);
  } else if (/\.docx$/i.test(file.name)) {
    const mammoth = await import("mammoth");
    text = (await mammoth.extractRawText({ arrayBuffer: await file.arrayBuffer() })).value;
  } else {
    if (/\.(zip|rar|7z|exe|mp[34]|mov|wav|doc|xls[x]?|ppt[x]?)$/i.test(file.name)) {
      throw new Error(`${file.name}: formato não suportado. Envie texto, código, PDF, DOCX ou imagem.`);
    }
    text = await file.text();
    if (text.includes("\u0000") || text.includes("\ufffd")) throw new Error(`${file.name}: não consegui ler como texto. Envie em UTF-8, PDF ou DOCX.`);
  }
  if (!text.trim()) throw new Error(`${file.name}: arquivo vazio.`);
  if (text.length > 100000) throw new Error(`${file.name}: o texto excede 100 mil caracteres. Divida o documento antes de enviar.`);
  return { kind: "text", file: { name: file.name, text } };
}