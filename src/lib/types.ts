export type Category = {
  id: string
  name: string
  created_at: string
}

/** How often a habit is meant to be ticked. */
export type TrackerType = 'daily' | 'weekly' | 'monthly' | 'custom'

export type Habit = {
  id: string
  category_id: string | null
  name: string
  /** First day the habit counts, as YYYY-MM-DD. */
  start_date: string
  /** Set the day the habit was archived; null while it is active. */
  archived_on: string | null
  /** Daily, weekly, monthly, or every N days. */
  tracker_type: TrackerType
  /** Days between periods when tracker_type is 'custom'; 1 otherwise. */
  tracker_interval_days: number
  /** The habit this one is a sub-item of, or null for a habit of its own. */
  parent_id: string | null
  sort_order: number
  created_at: string
}
