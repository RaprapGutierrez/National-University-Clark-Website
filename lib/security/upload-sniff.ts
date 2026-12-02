/** Minimal magic-byte sniff so MIME spoofing is harder. */

const SIGNATURES: Array<{ mime: string; test: (b: Uint8Array) => boolean }> = [
  {
    mime: "image/jpeg",
    test: (b) => b.length > 2 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff,
  },
  {
    mime: "image/png",
    test: (b) =>
      b.length > 7 &&
      b[0] === 0x89 &&
      b[1] === 0x50 &&
      b[2] === 0x4e &&
      b[3] === 0x47 &&
      b[4] === 0x0d &&
      b[5] === 0x0a &&
      b[6] === 0x1a &&
      b[7] === 0x0a,
  },
  {
    mime: "image/gif",
    test: (b) =>
      b.length > 5 &&
      b[0] === 0x47 &&
      b[1] === 0x49 &&
      b[2] === 0x46 &&
      b[3] === 0x38 &&
      (b[4] === 0x37 || b[4] === 0x39) &&
      b[5] === 0x61,
  },
  {
    mime: "image/webp",
    test: (b) =>
      b.length > 11 &&
      b[0] === 0x52 &&
      b[1] === 0x49 &&
      b[2] === 0x46 &&
      b[3] === 0x46 &&
      b[8] === 0x57 &&
      b[9] === 0x45 &&
      b[10] === 0x42 &&
      b[11] === 0x50,
  },
  {
    // ftyp....avif / avis
    mime: "image/avif",
    test: (b) => {
      if (b.length < 12) return false;
      if (!(b[4] === 0x66 && b[5] === 0x74 && b[6] === 0x79 && b[7] === 0x70)) {
        return false;
      }
      const brand = String.fromCharCode(b[8]!, b[9]!, b[10]!, b[11]!);
      return brand === "avif" || brand === "avis" || brand === "mif1";
    },
  },
  {
    mime: "application/pdf",
    test: (b) =>
      b.length > 4 &&
      b[0] === 0x25 &&
      b[1] === 0x50 &&
      b[2] === 0x44 &&
      b[3] === 0x46,
  },
  {
    mime: "video/mp4",
    test: (b) => {
      if (b.length < 12) return false;
      return b[4] === 0x66 && b[5] === 0x74 && b[6] === 0x79 && b[7] === 0x70;
    },
  },
  {
    mime: "video/webm",
    test: (b) =>
      b.length > 3 &&
      b[0] === 0x1a &&
      b[1] === 0x45 &&
      b[2] === 0xdf &&
      b[3] === 0xa3,
  },
];

export function sniffMime(bytes: Uint8Array, claimed: string): string | null {
  const match = SIGNATURES.find((s) => s.test(bytes));
  if (!match) return null;
  // Allow claimed webp/avif/mp4 family mismatches only when sniff agrees on family.
  if (claimed === match.mime) return match.mime;
  if (claimed === "image/avif" && match.mime === "image/avif") return claimed;
  if (claimed === "video/mp4" && match.mime === "video/mp4") return claimed;
  // Some AVIF files sniff as ftyp mif1 — already handled.
  // Reject when sniffed type disagrees with claim.
  if (match.mime.startsWith("image/") && claimed.startsWith("image/")) {
    // jpeg/png/gif/webp must match exactly
    return match.mime === claimed ? claimed : null;
  }
  return match.mime === claimed ? claimed : null;
}
