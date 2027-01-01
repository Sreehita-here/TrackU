/**
 * Daily Notes helpers (section 10). The first two are pure, so the list and the
 * search treat a note the same way; the rest keep unsaved text on this device
 * until it reaches the database.
 */

/** The longest body the database accepts. */
export const NOTE_MAX = 20000

/** A note of only spaces counts as empty, and an empty note is deleted. */
export function isBlank(body: string): boolean {
  return body.trim() === ''
}

/** The first line that has text, shortened, for the list (section 10). */
export function preview(body: string, limit = 80): string {
  const line = body.split('\n').find((part) => part.trim() !== '') ?? ''
  const text = line.trim()
  return text.length > limit ? `${text.slice(0, limit - 1)}…` : text
}

/** True when a note contains the search text, ignoring case. */
export function matches(body: string, needle: string): boolean {
  const text = needle.trim().toLowerCase()
  return text === '' || body.toLowerCase().includes(text)
}

/** Text typed on this device that has not reached the database yet. */
export type NoteDraft = { body: string }

const DRAFT_PREFIX = 'tracku-note-draft'

function draftKey(userId: string, date: string): string | null {
  // Drafts belong to one account, so signing in as someone else never shows them.
  return userId === '' ? null : `${DRAFT_PREFIX}:${userId}:${date}`
}

export function readDraft(userId: string, date: string): NoteDraft | null {
  const key = draftKey(userId, date)
  if (key === null) return null
  try {
    const raw = localStorage.getItem(key)
    if (raw === null) return null
    const body = (JSON.parse(raw) as { body?: unknown } | null)?.body
    return typeof body === 'string' ? { body } : null
  } catch {
    return null
  }
}

export function writeDraft(userId: string, date: string, body: string): void {
  const key = draftKey(userId, date)
  if (key === null) return
  try {
    localStorage.setItem(key, JSON.stringify({ body }))
  } catch {
    // Full or blocked storage must never stop the note from being saved.
  }
}

export function clearDraft(userId: string, date: string): void {
  const key = draftKey(userId, date)
  if (key === null) return
  try {
    localStorage.removeItem(key)
  } catch {
    // The draft is a safety net; the database is the source of truth.
  }
}
