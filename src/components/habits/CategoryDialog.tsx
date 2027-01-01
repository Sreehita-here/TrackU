import { useEffect, useState, type FormEvent } from 'react'
import Dialog from '../Dialog'
import type { Category } from '../../lib/types'
import {
  errorText,
  isDuplicate,
  useCategories,
  useCreateCategory,
  useRenameCategory,
} from '../../hooks/useHabits'

type CategoryDialogProps = {
  open: boolean
  /** The category being renamed, or null when creating a new one. */
  category: Category | null
  onClose: () => void
}

export default function CategoryDialog({ open, category, onClose }: CategoryDialogProps) {
  const { data: categories } = useCategories()
  const createCategory = useCreateCategory()
  const renameCategory = useRenameCategory()

  const [name, setName] = useState('')
  const [message, setMessage] = useState('')

  useEffect(() => {
    if (!open) return
    setName(category?.name ?? '')
    setMessage('')
  }, [open, category])

  const busy = createCategory.isPending || renameCategory.isPending

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    const trimmed = name.trim()

    if (!trimmed) {
      setMessage('Enter a name.')
      return
    }
    if (trimmed.length > 30) {
      setMessage('Names can be up to 30 characters.')
      return
    }
    const takenNames = (categories ?? [])
      .filter((item) => item.id !== category?.id)
      .map((item) => item.name.trim().toLowerCase())
    if (takenNames.includes(trimmed.toLowerCase())) {
      setMessage('A category with that name already exists.')
      return
    }

    try {
      if (category) {
        await renameCategory.mutateAsync({ id: category.id, name: trimmed })
      } else {
        await createCategory.mutateAsync(trimmed)
      }
      onClose()
    } catch (error) {
      setMessage(
        isDuplicate(error) ? 'A category with that name already exists.' : errorText(error),
      )
    }
  }

  return (
    <Dialog open={open} onClose={onClose} title={category ? 'Rename category' : 'New category'}>
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <label className="flex flex-col gap-1.5 text-13 text-muted">
          Name
          <input
            autoFocus
            value={name}
            maxLength={30}
            onChange={(event) => setName(event.target.value)}
            className="rounded-md border border-line bg-canvas px-3 py-2 text-15 text-ink"
          />
        </label>

        {message && (
          <p role="alert" className="text-13 text-ink">
            {message}
          </p>
        )}

        <div className="flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-md border border-line px-3 py-1.5 text-13 text-muted transition-colors duration-150 hover:text-ink"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={busy}
            className="rounded-md bg-accent px-3 py-1.5 text-13 font-medium text-canvas transition-opacity duration-150 disabled:opacity-50"
          >
            {busy ? 'Saving…' : 'Save'}
          </button>
        </div>
      </form>
    </Dialog>
  )
}
