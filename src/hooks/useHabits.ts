import { useMutation, useQuery, useQueryClient, type QueryClient } from '@tanstack/react-query'
import { currentUserId, supabase } from '../lib/supabase'
import { todayISO } from '../lib/dates'
import type { Category, Habit, TrackerType } from '../lib/types'

const HABITS_KEY = ['habits'] as const
const CATEGORIES_KEY = ['categories'] as const

/** True when the database refused a duplicate name. */
export function isDuplicate(error: unknown): boolean {
  return (error as { code?: string } | null)?.code === '23505'
}

/** A short message that is safe to show to the user. */
export function errorText(error: unknown): string {
  if (error instanceof Error && error.message) return error.message
  return 'Something went wrong. Please try again.'
}

async function fetchCategories(): Promise<Category[]> {
  const { data, error } = await supabase
    .from('categories')
    .select('id, name, created_at')
    .order('name', { ascending: true })
  if (error) throw error
  return data as Category[]
}

async function fetchHabits(): Promise<Habit[]> {
  const { data, error } = await supabase
    .from('habits')
    .select(
      'id, category_id, name, start_date, archived_on, tracker_type, tracker_interval_days, parent_id, sort_order, created_at',
    )
    .order('sort_order', { ascending: true })
    .order('created_at', { ascending: true })
  if (error) throw error
  return data as Habit[]
}

export function useCategories() {
  return useQuery({ queryKey: CATEGORIES_KEY, queryFn: fetchCategories })
}

export function useHabits() {
  return useQuery({ queryKey: HABITS_KEY, queryFn: fetchHabits })
}

/** The earliest day a habit has been ticked, or null when it has no ticks. */
export function useEarliestTickDate(habitId: string | null) {
  return useQuery({
    queryKey: ['earliest-tick', habitId],
    enabled: habitId !== null,
    queryFn: async (): Promise<string | null> => {
      const { data, error } = await supabase
        .from('ticks')
        .select('date')
        .eq('habit_id', habitId)
        .order('date', { ascending: true })
        .limit(1)
      if (error) throw error
      return (data?.[0]?.date as string | undefined) ?? null
    },
  })
}

/** One sub-item as it appears in the dialog: a saved one has an id, a new one has null. */
export type SubItemInput = { id: string | null; name: string }

export type HabitInput = {
  name: string
  categoryId: string | null
  startDate: string
  /** Daily, weekly, monthly, or every N days. */
  trackerType: TrackerType
  /** Only used when trackerType is 'custom'. */
  trackerIntervalDays: number
  /** The optional list under the habit. Only a Daily habit can have them. */
  subItems: SubItemInput[]
}

/** The next free sort position, so a new habit lands at the end of its group. */
function nextSortOrder(client: QueryClient): number {
  const habits = client.getQueryData<Habit[]>(HABITS_KEY) ?? []
  return habits.reduce((max, habit) => Math.max(max, habit.sort_order), -1) + 1
}

/** One sub-item row, saved against the habit it belongs to. */
function subItemRow(
  parentId: string,
  userId: string,
  startDate: string,
  name: string,
  index: number,
) {
  return {
    user_id: userId,
    parent_id: parentId,
    name,
    start_date: startDate,
    tracker_type: 'daily',
    tracker_interval_days: 1,
    sort_order: index,
  }
}

/**
 * Makes the saved sub-items match the list from the dialog: new ones are added,
 * renames and reordering are saved, and any that were removed are deleted along
 * with their ticks.
 */
async function syncSubItems(client: QueryClient, parentId: string, input: HabitInput) {
  const habits = client.getQueryData<Habit[]>(HABITS_KEY) ?? []
  const saved = habits.filter((habit) => habit.parent_id === parentId)
  const wantedIds = new Set(
    input.subItems.map((item) => item.id).filter((value): value is string => value !== null),
  )

  const removed = saved.filter((item) => !wantedIds.has(item.id)).map((item) => item.id)
  if (removed.length > 0) {
    const { error } = await supabase.from('habits').delete().in('id', removed)
    if (error) throw error
  }

  const userId = await currentUserId()
  for (let index = 0; index < input.subItems.length; index += 1) {
    const item = input.subItems[index]
    if (item.id === null) {
      const { error } = await supabase
        .from('habits')
        .insert(subItemRow(parentId, userId, input.startDate, item.name, index))
      if (error) throw error
    } else {
      const { error } = await supabase
        .from('habits')
        .update({ name: item.name, sort_order: index })
        .eq('id', item.id)
      if (error) throw error
    }
  }
}

export function useCreateHabit() {
  const client = useQueryClient()
  return useMutation({
    mutationFn: async (input: HabitInput) => {
      const userId = await currentUserId()
      const { data, error } = await supabase
        .from('habits')
        .insert({
          user_id: userId,
          name: input.name.trim(),
          category_id: input.categoryId,
          start_date: input.startDate,
          tracker_type: input.trackerType,
          // Only a custom tracker needs a gap; the others are one period long.
          tracker_interval_days: input.trackerType === 'custom' ? input.trackerIntervalDays : 1,
          sort_order: nextSortOrder(client),
        })
        .select('id')
        .single()
      if (error) throw error

      const parentId = data.id as string
      if (input.subItems.length > 0) {
        const { error: childError } = await supabase
          .from('habits')
          .insert(input.subItems.map((item, index) => subItemRow(parentId, userId, input.startDate, item.name, index)))
        if (childError) {
          // Don't leave a half-made habit behind.
          await supabase.from('habits').delete().eq('id', parentId)
          throw childError
        }
      }
    },
    onSuccess: () => void client.invalidateQueries({ queryKey: HABITS_KEY }),
  })
}

export function useUpdateHabit() {
  const client = useQueryClient()
  return useMutation({
    mutationFn: async ({ id, input }: { id: string; input: HabitInput }) => {
      const habits = client.getQueryData<Habit[]>(HABITS_KEY) ?? []
      const existing = habits.find((habit) => habit.id === id)
      const patch: Record<string, unknown> = {
        name: input.name.trim(),
        category_id: input.categoryId,
        start_date: input.startDate,
        tracker_type: input.trackerType,
        // Only a custom tracker needs a gap; the others are one period long.
        tracker_interval_days: input.trackerType === 'custom' ? input.trackerIntervalDays : 1,
      }
      // Moving between categories puts the habit at the end of the new group.
      if (existing && existing.category_id !== input.categoryId) {
        patch.sort_order = nextSortOrder(client)
      }
      const { error } = await supabase.from('habits').update(patch).eq('id', id)
      if (error) throw error

      await syncSubItems(client, id, input)
    },
    onSuccess: () => void client.invalidateQueries({ queryKey: HABITS_KEY }),
  })
}

export function useArchiveHabit() {
  const client = useQueryClient()
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from('habits')
        .update({ archived_on: todayISO() })
        .eq('id', id)
      if (error) throw error
    },
    onSuccess: () => void client.invalidateQueries({ queryKey: HABITS_KEY }),
  })
}

export function useRestoreHabit() {
  const client = useQueryClient()
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('habits').update({ archived_on: null }).eq('id', id)
      if (error) throw error
    },
    onSuccess: () => void client.invalidateQueries({ queryKey: HABITS_KEY }),
  })
}

export function useDeleteHabit() {
  const client = useQueryClient()
  return useMutation({
    mutationFn: async (id: string) => {
      // Ticks are removed by the database (on delete cascade).
      const { error } = await supabase.from('habits').delete().eq('id', id)
      if (error) throw error
    },
    onSuccess: () => void client.invalidateQueries({ queryKey: HABITS_KEY }),
  })
}

/** Saves a whole group's new order as 0, 1, 2 … so it survives a refresh. */
export function useReorderHabits() {
  const client = useQueryClient()
  return useMutation({
    mutationFn: async (orderedIds: string[]) => {
      await Promise.all(
        orderedIds.map(async (id, index) => {
          const { error } = await supabase.from('habits').update({ sort_order: index }).eq('id', id)
          if (error) throw error
        }),
      )
    },
    onSuccess: () => void client.invalidateQueries({ queryKey: HABITS_KEY }),
  })
}

export function useCreateCategory() {
  const client = useQueryClient()
  return useMutation({
    mutationFn: async (name: string) => {
      const { data, error } = await supabase
        .from('categories')
        .insert({ user_id: await currentUserId(), name: name.trim() })
        .select('id')
        .single()
      if (error) throw error
      return data.id as string
    },
    onSuccess: () => void client.invalidateQueries({ queryKey: CATEGORIES_KEY }),
  })
}

export function useRenameCategory() {
  const client = useQueryClient()
  return useMutation({
    mutationFn: async ({ id, name }: { id: string; name: string }) => {
      const { error } = await supabase.from('categories').update({ name: name.trim() }).eq('id', id)
      if (error) throw error
    },
    onSuccess: () => void client.invalidateQueries({ queryKey: CATEGORIES_KEY }),
  })
}

export function useDeleteCategory() {
  const client = useQueryClient()
  return useMutation({
    mutationFn: async (id: string) => {
      // Habits survive: the database sets their category_id to null.
      const { error } = await supabase.from('categories').delete().eq('id', id)
      if (error) throw error
    },
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: CATEGORIES_KEY })
      void client.invalidateQueries({ queryKey: HABITS_KEY })
    },
  })
}
