import { useMutation, useQuery, useQueryClient, type QueryClient } from '@tanstack/react-query'
import { currentUserId, supabase } from '../lib/supabase'

/** The board is per day, so the cache key carries the date. */
export const TODOS_KEY = (date: string) => ['todos', date] as const

/** One task on a day's board. */
export type Todo = {
  id: string
  date: string
  text: string
  done: boolean
  created_at: string
}

const COLUMNS = 'id, date, text, done, created_at'

async function fetchTodos(date: string): Promise<Todo[]> {
  const { data, error } = await supabase
    .from('todos')
    .select(COLUMNS)
    .eq('date', date)
    .order('created_at', { ascending: true })
  if (error) throw error
  return (data ?? []) as Todo[]
}

/** Today's board. Oldest task first, so new ones drop to the bottom. */
export function useTodos(date: string) {
  return useQuery({ queryKey: TODOS_KEY(date), queryFn: () => fetchTodos(date) })
}

/** Adds a task to the bottom of the board. */
export function useAddTodo(date: string) {
  const client = useQueryClient()

  return useMutation({
    mutationFn: async (text: string) => {
      const userId = await currentUserId()
      const { data, error } = await supabase
        .from('todos')
        .insert({ user_id: userId, date, text })
        .select(COLUMNS)
        .single()
      if (error) throw error
      return data as Todo
    },
    onSuccess: (todo) => {
      client.setQueryData<Todo[]>(TODOS_KEY(date), (old) => [...(old ?? []), todo])
    },
  })
}

/** Ticks a task on or off. Shown straight away, put back if the save fails. */
export function useToggleTodo(date: string) {
  const client = useQueryClient()

  return useMutation({
    mutationFn: async ({ id, done }: { id: string; done: boolean }) => {
      const { error } = await supabase.from('todos').update({ done }).eq('id', id)
      if (error) throw error
    },
    onMutate: async ({ id, done }) => {
      await client.cancelQueries({ queryKey: TODOS_KEY(date) })
      const previous = client.getQueryData<Todo[]>(TODOS_KEY(date))
      setTodo(client, date, id, (todo) => ({ ...todo, done }))
      return { previous }
    },
    onError: (_error, _vars, context) => {
      if (context?.previous) client.setQueryData(TODOS_KEY(date), context.previous)
    },
  })
}

/** Rewrites a task's words. */
export function useEditTodo(date: string) {
  const client = useQueryClient()

  return useMutation({
    mutationFn: async ({ id, text }: { id: string; text: string }) => {
      const { error } = await supabase.from('todos').update({ text }).eq('id', id)
      if (error) throw error
    },
    onMutate: async ({ id, text }) => {
      await client.cancelQueries({ queryKey: TODOS_KEY(date) })
      const previous = client.getQueryData<Todo[]>(TODOS_KEY(date))
      setTodo(client, date, id, (todo) => ({ ...todo, text }))
      return { previous }
    },
    onError: (_error, _vars, context) => {
      if (context?.previous) client.setQueryData(TODOS_KEY(date), context.previous)
    },
  })
}

/** Removes a task from the board. */
export function useDeleteTodo(date: string) {
  const client = useQueryClient()

  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('todos').delete().eq('id', id)
      if (error) throw error
    },
    onMutate: async (id) => {
      await client.cancelQueries({ queryKey: TODOS_KEY(date) })
      const previous = client.getQueryData<Todo[]>(TODOS_KEY(date))
      client.setQueryData<Todo[]>(TODOS_KEY(date), (old) =>
        (old ?? []).filter((todo) => todo.id !== id),
      )
      return { previous }
    },
    onError: (_error, _vars, context) => {
      if (context?.previous) client.setQueryData(TODOS_KEY(date), context.previous)
    },
  })
}

/** Replaces one task in the cache, leaving the rest untouched. */
function setTodo(
  client: QueryClient,
  date: string,
  id: string,
  change: (todo: Todo) => Todo,
): void {
  client.setQueryData<Todo[]>(TODOS_KEY(date), (old) =>
    (old ?? []).map((todo) => (todo.id === id ? change(todo) : todo)),
  )
}
