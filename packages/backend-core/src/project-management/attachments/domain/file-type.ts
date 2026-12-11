export const ATTACHMENT_TYPES = {
  'application/pdf': { extensions: ['.pdf'], signature: [0x25, 0x50, 0x44, 0x46, 0x2d] },
  'image/png': {
    extensions: ['.png'],
    signature: [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a],
  },
  'image/jpeg': { extensions: ['.jpg', '.jpeg'], signature: [0xff, 0xd8, 0xff] },
} as const;

export type AttachmentContentType = keyof typeof ATTACHMENT_TYPES;

export const ATTACHMENT_EXTENSIONS = Object.values(ATTACHMENT_TYPES).flatMap(
  (type) => type.extensions,
);

export function detectContentType(content: Uint8Array): AttachmentContentType | null {
  for (const [contentType, { signature }] of Object.entries(ATTACHMENT_TYPES)) {
    if (signature.every((byte, index) => content[index] === byte)) {
      return contentType as AttachmentContentType;
    }
  }
  return null;
}

export function extensionMatches(fileName: string, contentType: AttachmentContentType): boolean {
  const lower = fileName.toLowerCase();
  return ATTACHMENT_TYPES[contentType].extensions.some((extension) => lower.endsWith(extension));
}
