import path from 'node:path';

export interface BundledMediaVaultEntry {
  filename: string;
  publicPath: string;
  byteLength: number;
  contentType: string;
}

const VAULT_MASK_KEY = Buffer.from(
  '6f3a9c18d4e27b0591a83f42c6d07e94b28a51f0e39d6c2748b0a1d5e9f37284',
  'hex',
);

const BUNDLED_MEDIA_VAULT: Record<string, BundledMediaVaultEntry> = {
  'ai-animation-free-hindi.mp4': {
    filename: 'ai-animation-free-hindi.mp4',
    publicPath: '/assets/vault/ai-animation-free-hindi.cxv',
    byteLength: 37197488,
    contentType: 'video/mp4',
  },
};

export function getBundledMediaVaultEntry(unsafeFilename: string): BundledMediaVaultEntry | null {
  const cleanName = path.basename((unsafeFilename || '').trim());
  if (!cleanName) return null;
  return BUNDLED_MEDIA_VAULT[cleanName] || null;
}

export function hasBundledMediaFallback(unsafeFilename: string): boolean {
  return Boolean(getBundledMediaVaultEntry(unsafeFilename));
}

export function unmaskVaultBuffer(chunk: Uint8Array, startOffset: number): Buffer {
  const out = Buffer.allocUnsafe(chunk.length);
  const keyLen = VAULT_MASK_KEY.length;
  const base = Math.max(0, Math.floor(startOffset));
  for (let i = 0; i < chunk.length; i++) {
    out[i] = chunk[i] ^ VAULT_MASK_KEY[(base + i) % keyLen];
  }
  return out;
}
