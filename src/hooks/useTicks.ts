import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { currentUserId, supabase } from '../lib/supabase'
import { tickKey } from '../lib/ticks'

export const TICKS_KEY = ['ticks'] as const

/** Supabase returns at most this many rows per request, so long histories page. */
const PAGE_SIZE = 1000

type TickRow = { habit_id: string; date: string }

/**
 * Every tick I own, as a set of "habitId|date" keys. A tick row existing means
 * that day is done. Fetched 1000 rows at a time so a multi-year history still
 * loads completely (section 12).
 */
async function fetchAllTicks(): Promise<Set<string>> {
  const keys = new Set<string>()
  for (let from = 0; ; from += PAGE_SIZE) {
    const { data, error } = await supabase
      .from('ticks')
      .select('habit_id, date')
      .order('habit_id', { ascending: true })
      .order('date', { ascending: true })
      .range(from, from + PAGE_SIZE - 1)
    if (error) throw error
    const rows = (data ?? []) as TickRow[]
    for (const row of rows) keys.add(tickKey(row.habit_id, row.date))
    if (rows.length < PAGE_SIZE) break
  }
  return keys
}

export function useTicks() {
  return useQuery({ queryKey: TICKS_KEY, queryFn: fetchAllTicks })
}

export type TickChange = {
  habitId: string
  date: string
  /** The state I want after this change: true adds a tick, false removes it. */
  done: boolean
}

export function useToggleTick() {
  const client = useQueryClient()

  return useMutation({
    // Everything in one scope runs in the order I tapped, so the last tap is
    // what the database keeps, even when taps come faster than the saves.
    scope: { id: 'ticks' },
    mutationFn: async (changes: TickChange[]) => {
      const userId = await currentUserId()
      for (const { habitId, date, done } of changes) {
        if (done) {
          const { error } = await supabase.from('ticks').upsert(
            { habit_id: habitId, user_id: userId, date },
            { onConflict: 'habit_id,date', ignoreDuplicates: true },
          )
          if (error) throw error
        } else {
          const { error } = await supabase
            .from('ticks')
            .delete()
            .eq('habit_id', habitId)
            .eq('date', date)
          if (error) throw error
        }
      }
    },
    onMutate: async (changes) => {
      await client.cancelQueries({ queryKey: TICKS_KEY })
      const previous = client.getQueryData<Set<string>>(TICKS_KEY)
      client.setQueryData<Set<string>>(TICKS_KEY, (old) => {
        const next = new Set(old ?? [])
        for (const { habitId, date, done } of changes) {
          if (done) next.add(tickKey(habitId, date))
          else next.delete(tickKey(habitId, date))
        }
        return next
      })
      return { previous }
    },
    onError: (_error, _changes, context) => {
      // Put the box back the way it was; the page offers a Retry.
      if (context?.previous) client.setQueryData(TICKS_KEY, context.previous)
    },
  })
}
