import { describe, expect, it } from 'vitest';
import { buildPdfFromJpegPages } from '../pdfExporter';

describe('Client-side PDF 1.4 Report Builder', () => {
  it('generates a structurally valid multi-page PDF 1.4 binary with xref and EOF', () => {
    const fakeJpegA = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0xff, 0xd9]);
    const fakeJpegB = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0xff, 0xd9]);

    const pdfBytes = buildPdfFromJpegPages([
      { bytes: fakeJpegA, width: 1240, height: 1754 },
      { bytes: fakeJpegB, width: 1240, height: 1754 },
    ]);

    const text = new TextDecoder('latin1').decode(pdfBytes);
    expect(text.startsWith('%PDF-1.4\n')).toBe(true);
    expect(text).toContain('/Count 2');
    expect(text).toContain('/Im1');
    expect(text).toContain('/Im2');
    expect(text).toContain('/Filter /DCTDecode');
    expect(text).toContain('xref\n');
    expect(text.trimEnd().endsWith('%%EOF')).toBe(true);

    // 뷰어는 startxref → xref → 객체 순서로 위치를 따라가므로 숫자가 실제 자리와 맞아야 열린다
    const xrefAt = Number(text.match(/startxref\n(\d+)/)![1]);
    expect(text.slice(xrefAt, xrefAt + 5)).toBe('xref\n');
    const offsets = [...text.slice(xrefAt).matchAll(/^(\d{10}) 00000 n /gm)].map((m) => Number(m[1]));
    expect(offsets).toHaveLength(8);
    offsets.forEach((at, i) => expect(text.slice(at).startsWith(`${i + 1} 0 obj\n`)).toBe(true));
  });
});
