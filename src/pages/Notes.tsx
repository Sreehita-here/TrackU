import { useEffect, useMemo, useRef, useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { List, PenLine, WifiOff } from 'lucide-react'
import PageHeader from '../components/layout/PageHeader'
import ConfirmDialog from '../components/ConfirmDialog'
import ConflictDialog from '../components/notes/ConflictDialog'
import NoteEditor, { type SaveStatus } from '../components/notes/NoteEditor'
import NotesList from '../components/notes/NotesList'
import { clearDraft, readDraft, writeDraft } from '../lib/notes'
import { useAuth } from '../hooks/useAuth'
import { errorText } from '../hooks/useHabits'
import { useMediaQuery } from '../hooks/useMediaQuery'
import { useNotes, overwriteNote, putNoteInCache, writeNote, type Note } from '../hooks/useNotes'
import { useOnline } from '../hooks/useOnline'
import { useToday } from '../hooks/useToday'

export default function Notes() {
  const today = useToday()
  const online = useOnline()
  const wide = useMediaQuery('(min-width: 900px)')
  const { session } = useAuth()
  const userId = session?.user.id ?? ''
  const client = useQueryClient()
  const notesQuery = useNotes()

  const notes = useMemo(() => notesQuery.data ?? [], [notesQuery.data])

  const [date, setDate] = useState(today)
  const [body, setBody] = useState('')
  const [editing, setEditing] = useState(false)
  const [status, setStatus] = useState<SaveStatus>('idle')
  const [conflict, setConflict] = useState<{ theirs: Note | null } | null>(null)
  const [search, setSearch] = useState('')
  const [showList, setShowList] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)

  const saved = useMemo(() => notes.find((note) => note.date === date) ?? null, [notes, date])
  const savedBody = saved?.body ?? ''

  /** The updated_at the text on screen came from; a save is refused if it moved. */
  const baseRef = useRef<string | null>(null)
  /** The date whose note is currently in the editor. */
  const loadedRef = useRef<string | null>(null)
  const dateRef = useRef(date)
  dateRef.current = date

  // Opening a date loads the stored note, today opens ready to type, and text
  // left here unsaved opens ready to save again (section 10).
  useEffect(() => {
    if (userId === '' || notesQuery.data === undefined) return
    if (loadedRef.current === date) return
    loadedRef.current = date
    const stored = notes.find((note) => note.date === date) ?? null
    const draft = readDraft(userId, date)
    baseRef.current = stored?.updated_at ?? null
    setConflict(null)
    if (draft !== null && draft.body !== (stored?.body ?? '')) {
      setBody(draft.body)
      setEditing(true)
      setStatus('error')
    } else {
      setBody(stored?.body ?? '')
      setEditing(date === today)
      setStatus('idle')
    }
  }, [date, userId, notesQuery.data, notes, today])

  function openDate(next: string) {
    if (next === date) {
      setShowList(false)
      return
    }
    // Anything typed but not saved is already kept on this device as a draft.
    setDate(next)
    setShowList(false)
  }

  function changeBody(next: string) {
    setBody(next)
    if (next === savedBody) clearDraft(userId, date)
    else writeDraft(userId, date, next)
  }

  /**
   * Writes one version of the note, but only while the database still holds the
   * version it started from. A clash is reported instead of written over.
   * Returns true when the database now matches the text (section 10).
   */
  async function commit(nextBody: string): Promise<boolean> {
    const target = date
    setStatus('saving')
    try {
      const result = await writeNote({
        userId,
        date: target,
        body: nextBody,
        baseUpdatedAt: baseRef.current,
      })
      if (result.conflict) {
        if (nextBody.trim() !== '') writeDraft(userId, target, nextBody)
        setConflict({ theirs: result.theirs })
        setStatus('error')
        return false
      }
      clearDraft(userId, target)
      putNoteInCache(client, target, result.note)
      if (dateRef.current === target) {
        baseRef.current = result.note?.updated_at ?? null
        setStatus(result.note === null ? 'idle' : 'saved')
      }
      return true
    } catch {
      if (nextBody.trim() !== '') writeDraft(userId, target, nextBody)
      setStatus('error')
      return false
    }
  }

  function save() {
    if (body === savedBody) {
      setEditing(false)
      return
    }
    void commit(body).then((done) => {
      if (done) setEditing(false)
    })
  }

  function removeNote() {
    setConfirmDelete(false)
    setBody('')
    void commit('').then((done) => {
      if (done) setEditing(false)
    })
  }

  function keepMine() {
    const mine = body
    setConflict(null)
    void (async () => {
      setStatus('saving')
      try {
        const note = await overwriteNote(userId, date, mine)
        baseRef.current = note?.updated_at ?? null
        putNoteInCache(client, date, note)
        clearDraft(userId, date)
        setStatus(note === null ? 'idle' : 'saved')
        setEditing(false)
      } catch {
        if (mine.trim() !== '') writeDraft(userId, date, mine)
        setStatus('error')
      }
    })()
  }

  function keepTheirs() {
    const theirs = conflict?.theirs ?? null
    setConflict(null)
    clearDraft(userId, date)
    baseRef.current = theirs?.updated_at ?? null
    putNoteInCache(client, date, theirs)
    setBody(theirs?.body ?? '')
    setStatus('idle')
    setEditing(false)
  }

  if (notesQuery.isPending) {
    return (
      <div className="flex flex-col gap-6">
        <PageHeader title="Daily Notes" />
        <p className="text-15 text-muted">Loading…</p>
      </div>
    )
  }

  if (notesQuery.isError && notesQuery.data === undefined) {
    return (
      <div className="flex flex-col gap-6">
        <PageHeader title="Daily Notes" />
        <p className="text-15 text-ink">{errorText(notesQuery.error)}</p>
        <button
          type="button"
          onClick={() => void notesQuery.refetch()}
          className="w-fit rounded-md border border-line px-3 py-1.5 text-13 text-muted transition-colors duration-150 hover:text-ink"
        >
          Retry
        </button>
      </div>
    )
  }

  const list = (
    <NotesList
      notes={notes}
      date={date}
      today={today}
      search={search}
      onSearch={setSearch}
      onOpen={openDate}
    />
  )

  const editor = (
    <NoteEditor
      date={date}
      today={today}
      body={body}
      status={status}
      editing={editing}
      hasNote={saved !== null}
      canDelete={saved !== null || body.trim() !== ''}
      onChange={changeBody}
      onEdit={() => setEditing(true)}
      onSave={save}
      onDelete={() => setConfirmDelete(true)}
    />
  )

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Daily Notes">
        {!wide && (
          <button
            type="button"
            onClick={() => setShowList((previous) => !previous)}
            className="flex items-center gap-1.5 rounded-md border border-line px-2.5 py-1 text-13 text-muted transition-colors duration-150 hover:border-accent hover:text-accent"
          >
            {showList ? (
              <PenLine aria-hidden="true" size={15} strokeWidth={1.5} />
            ) : (
              <List aria-hidden="true" size={15} strokeWidth={1.5} />
            )}
            {showList ? 'Write' : 'Notes'}
          </button>
        )}
      </PageHeader>

      {!online && (
        <div className="flex items-center gap-2 rounded-md border border-line bg-surface px-3 py-2 text-13 text-muted">
          <WifiOff aria-hidden="true" size={15} strokeWidth={1.5} />
          You are offline. Notes are kept on this device until you are back.
        </div>
      )}

      {wide ? (
        <div className="grid gap-4 wide:grid-cols-[20rem_1fr]">
          {list}
          {editor}
        </div>
      ) : showList ? (
        list
      ) : (
        editor
      )}

      <ConflictDialog
        open={conflict !== null}
        date={date}
        theirs={conflict?.theirs ?? null}
        mine={body}
        onKeepMine={keepMine}
        onKeepTheirs={keepTheirs}
        onClose={() => setConflict(null)}
      />

      <ConfirmDialog
        open={confirmDelete}
        title="Delete this note"
        message="The note for this day will be deleted. This cannot be undone."
        confirmLabel="Delete"
        onConfirm={removeNote}
        onClose={() => setConfirmDelete(false)}
      />
    </div>
  )
}
