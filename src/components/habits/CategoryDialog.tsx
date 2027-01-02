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
  category: Category | null
  onClose: () => void
}

const INPUT_CLASS =
  'rounded-xl border border-line bg-canvas px-3.5 py-2.5 text-14 text-ink transition-colors duration-150 focus:border-accent focus:outline-none'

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
        <label className="flex flex-col gap-1.5 text-13 font-medium text-muted">
          Name
          <input
            autoFocus
            value={name}
            maxLength={30}
            placeholder="e.g. Health, Deep Work"
            onChange={(event) => setName(event.target.value)}
            className={INPUT_CLASS}
          />
        </label>

        {message && (
          <p
            role="alert"
            className="rounded-xl border border-danger/30 bg-danger/10 px-3 py-2 text-13 text-danger"
          >
            {message}
          </p>
        )}

        <div className="flex justify-end gap-2 pt-1">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-line bg-surface px-4 py-2 text-13 font-medium text-muted transition-colors duration-150 hover:text-ink"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={busy}
            className="rounded-xl bg-accent px-4 py-2 text-13 font-semibold text-accent-contrast transition-opacity duration-150 hover:opacity-90 disabled:opacity-50"
          >
            {busy ? 'Saving…' : 'Save'}
          </button>
        </div>
      </form>
    </Dialog>
  )
}
