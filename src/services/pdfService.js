/**
 * Lightweight client-side PDF text extraction.
 * Supports uncompressed and FlateDecode text streams in standard text-based PDFs.
 */

const decodePdfLiteral = (raw) =>
  raw
    .replace(/\\n/g, '\n')
    .replace(/\\r/g, '\r')
    .replace(/\\t/g, '\t')
    .replace(/\\\(/g, '(')
    .replace(/\\\)/g, ')')
    .replace(/\\\\/g, '\\')
    .replace(/\\([0-7]{1,3})/g, (_, oct) => String.fromCharCode(parseInt(oct, 8)));

const extractStringsFromContentStream = (streamText) => {
  const chunks = [];
  // Match Tj and TJ text-showing operators
  const tjMatches = streamText.matchAll(/\(([^()\\]*(?:\\.[^()\\]*)*)\)\s*Tj/g);
  for (const m of tjMatches) {
    chunks.push(decodePdfLiteral(m[1]));
  }

  const tjArrayMatches = streamText.matchAll(/\[(.*?)\]\s*TJ/gs);
  for (const arrMatch of tjArrayMatches) {
    const inner = arrMatch[1].matchAll(/\(([^()\\]*(?:\\.[^()\\]*)*)\)/g);
    const line = [];
    for (const part of inner) {
      line.push(decodePdfLiteral(part[1]));
    }
    if (line.length) chunks.push(line.join(''));
  }
  return chunks.join(' ');
};

const inflateBytes = async (bytes) => {
  if (typeof DecompressionStream === 'undefined') return null;
  for (const format of ['deflate', 'deflate-raw']) {
    try {
      const ds = new DecompressionStream(format);
      const writer = ds.writable.getWriter();
      writer.write(bytes);
      writer.close();
      const buffer = await new Response(ds.readable).arrayBuffer();
      return new TextDecoder('latin1').decode(buffer);
    } catch {
      // Try next deflate format
    }
  }
  return null;
};

export const extractTextFromPdf = async (file) => {
  const buffer = await file.arrayBuffer();
  const bytes = new Uint8Array(buffer);
  const latin1 = new TextDecoder('latin1').decode(bytes);
  const fileSizeKB = Math.max(1, Math.round(file.size / 1024));

  const pageMatches = latin1.match(/\/Type\s*\/Page\b/g);
  const pageCount = pageMatches ? pageMatches.length : 1;

  const extractedSegments = [];
  const streamRegex = /stream\r?\n([\s\S]*?)\r?\nendstream/g;
  let match;

  while ((match = streamRegex.exec(latin1)) !== null) {
    const startIdx = match.index + match[0].indexOf('\n') + 1;
    const rawStream = match[1];
    const endIdx = startIdx + rawStream.length;

    const headerWindow = latin1.slice(Math.max(0, match.index - 200), match.index);
    const isFlate = /\/FlateDecode/.test(headerWindow);

    let decodedStream = rawStream;
    if (isFlate) {
      const inflated = await inflateBytes(bytes.slice(startIdx, endIdx));
      if (inflated) decodedStream = inflated;
    }

    const text = extractStringsFromContentStream(decodedStream);
    if (text.trim()) {
      extractedSegments.push(text);
    }
  }

  const combined = extractedSegments
    .join('\n')
    .replace(/[^\x20-\x7E\n]/g, ' ')
    .replace(/[ \t]{2,}/g, ' ')
    .trim();

  return {
    text: combined,
    pageCount,
    fileSizeKB,
  };
};
