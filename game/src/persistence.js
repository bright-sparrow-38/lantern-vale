// Persistence: save storage only — keys, checksum envelope, dual-copy
// write and verified read. Called by main.js, which owns the state
// shape and validation; this module never interprets progress data,
// so storage can change without touching gameplay (9-point round).
export const SAVE_KEY = 'lantern-vale-save-v1';
export const SAVE_BACKUP_KEY = 'lantern-vale-save-backup-v1';

// FNV-1a: tiny, deterministic, plenty to catch a torn or tampered write.
export function checksum(text) {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h.toString(16).padStart(8, '0');
}

// Write one payload as a checksummed envelope to both copies, backup
// first: a crash between the two still leaves one whole copy, and the
// loader picks the newer savedAt.
export function writeSaveCopies(payload) {
  const envelope = JSON.stringify({ sum: checksum(payload), payload });
  localStorage.setItem(SAVE_BACKUP_KEY, envelope);
  localStorage.setItem(SAVE_KEY, envelope);
}

// Read one stored copy: envelopes must pass their checksum; legacy
// raw saves (no envelope) still load so old journeys survive.
export function readSaveCopy(key) {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed.payload === 'string') {
      if (parsed.sum !== checksum(parsed.payload)) return null;
      return JSON.parse(parsed.payload);
    }
    return parsed;
  } catch {
    return null;
  }
}

// Newest valid copy wins; a corrupted primary heals from the backup
// instead of dropping the journey to zero.
export function readNewestSave() {
  const primary = readSaveCopy(SAVE_KEY);
  const backup = readSaveCopy(SAVE_BACKUP_KEY);
  return [primary, backup]
    .filter(Boolean)
    .sort((a, b) => (b.savedAt || 0) - (a.savedAt || 0))[0] || null;
}
