import { useQuery, type QueryClient } from '@tanstack/react-query'
import { supabase } from '../lib/supabase'
import { isBlank } from '../lib/notes'

export const NOTES_KEY = ['notes'] as const

/** Supabase returns at most this many rows per request, so notes page as well. */
const PAGE_SIZE = 1000

/** One day's note as it lives in the database. */
export type Note = { date: string; body: string; updated_at: string }

async function fetchNotes(): Promise<Note[]> {
  const notes: Note[] = []
  for (let from = 0; ; from += PAGE_SIZE) {
    const { data, error } = await supabase
      .from('notes')
      .select('date, body, updated_at')
      .order('date', { ascending: false })
      .range(from, from + PAGE_SIZE - 1)
    if (error) throw error
    const rows = (data ?? []) as Note[]
    notes.push(...rows)
    if (rows.length < PAGE_SIZE) break
  }
  return notes
}

/**
 * Every note I own, newest first. The list, the search and the 1-second
 * autosave check all read from this one query (section 10).
 */
export function useNotes() {
  return useQuery({ queryKey: NOTES_KEY, queryFn: fetchNotes })
}

/** The note for one day as the database holds it right now. */
async function fetchNote(date: string): Promise<Note | null> {
  const { data, error } = await supabase
    .from('notes')
    .select('date, body, updated_at')
    .eq('date', date)
    .maybeSingle()
  if (error) throw error
  return (data as Note | null) ?? null
}

/** How a save attempt ended. */
export type WriteResult =
  | { conflict: false; note: Note | null }
  | { conflict: true; theirs: Note | null }

type WriteArgs = {
  userId: string
  date: string
  body: string
  /** The updated_at of the version on screen; null when the day had no note. */
  baseUpdatedAt: string | null
}

/**
 * Saves one day's note, but only while the database still holds the version
 * that was on screen. If another device changed it meanwhile nothing is written
 * and the caller asks which version to keep, so a note is never overwritten
 * silently (section 10).
 */
export async function writeNote({
  userId,
  date,
  body,
  baseUpdatedAt,
}: WriteArgs): Promise<WriteResult> {
  const current = await fetchNote(date)
  if ((current?.updated_at ?? null) !== baseUpdatedAt) {
    return { conflict: true, theirs: current }
  }

  // An emptied note is deleted rather than stored as a blank row.
  if (isBlank(body)) {
    if (current === null) return { conflict: false, note: null }
    const { error } = await supabase.from('notes').delete().eq('date', date)
    if (error) throw error
    return { conflict: false, note: null }
  }

  if (current === null) {
    const { data, error } = await supabase
      .from('notes')
      .insert({ user_id: userId, date, body })
      .select('date, body, updated_at')
      .single()
    if (error) throw error
    return { conflict: false, note: data as Note }
  }

  const { data, error } = await supabase
    .from('notes')
    .update({ body })
    .eq('date', date)
    .select('date, body, updated_at')
    .single()
  if (error) throw error
  return { conflict: false, note: data as Note }
}

/**
 * Writes whatever the database holds, replacing it. Only used after the user
 * has been shown both versions and chosen this one.
 */
export async function overwriteNote(
  userId: string,
  date: string,
  body: string,
): Promise<Note | null> {
  if (isBlank(body)) {
    const { error } = await supabase.from('notes').delete().eq('date', date)
    if (error) throw error
    return null
  }
  const { data, error } = await supabase
    .from('notes')
    .upsert({ user_id: userId, date, body }, { onConflict: 'user_id,date' })
    .select('date, body, updated_at')
    .single()
  if (error) throw error
  return data as Note
}

/** Keeps the list and the search in step after a save, without a refetch. */
export function putNoteInCache(client: QueryClient, date: string, note: Note | null): void {
  client.setQueryData<Note[]>(NOTES_KEY, (old) => {
    const others = (old ?? []).filter((row) => row.date !== date)
    if (note === null) return others
    return [note, ...others].sort((a, b) => b.date.localeCompare(a.date))
  })
}
