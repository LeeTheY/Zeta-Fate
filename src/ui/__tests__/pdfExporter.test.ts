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
  });
});
