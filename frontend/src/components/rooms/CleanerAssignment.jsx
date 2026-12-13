
import { useEffect, useState } from 'react'
import { getCleaners, assignTask } from '../../services/api'

export default function CleanerAssignment({ task, onAssigned }) {
  const [cleaners, setCleaners] = useState([])
  const [selectedCleaner, setSelectedCleaner] = useState(
    task.cleaner_id ? String(task.cleaner_id) : ''
  )
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  useEffect(() => {
    async function fetchCleaners() {
      try {
        const response = await getCleaners()
        setCleaners(response.data)

        // Keep the currently assigned cleaner selected,
        // even if they are no longer available for new tasks.
        if (task.cleaner_id) {
          setSelectedCleaner(String(task.cleaner_id))
        }
      } catch (err) {
        console.error('Failed to load cleaners:', err)
        setError('Unable to load cleaners.')
      } finally {
        setLoading(false)
      }
    }

    fetchCleaners()
  }, [task.cleaner_id])

  const assignedCleaner = cleaners.find(
    cleaner => cleaner.id === task.cleaner_id
  )

  const availableCleaners = cleaners.filter(
    cleaner => cleaner.is_available || cleaner.id === task.cleaner_id
  )

  async function handleAssign() {
    if (!selectedCleaner) return

    setSaving(true)
    setError('')
    setSuccess('')

    try {
      await assignTask(task.id, Number(selectedCleaner))

      const cleaner = cleaners.find(
        item => item.id === Number(selectedCleaner)
      )

      setSuccess(`Successfully assigned to ${cleaner?.name || 'cleaner'}.`)

      await onAssigned()
    } catch (err) {
      console.error('Assignment failed:', err)
      setError(
        err.response?.data?.detail || 'Could not assign cleaner.'
      )
    } finally {
      setSaving(false)
    }
  }

  if (task.status === 'completed') return null

  return (
    <div className="mt-4 border-t border-[#EAE7DF] pt-4">
      <div className="mb-3 flex items-center justify-between">
        <p className="text-xs font-medium text-[#777D78]">
          Cleaner assignment
        </p>

        {assignedCleaner && (
          <span className="rounded-full bg-[#E7F0E9] px-3 py-1 text-xs font-medium text-[#426B53]">
            Assigned
          </span>
        )}
      </div>

      {assignedCleaner && (
        <div className="mb-3 flex items-center gap-2 rounded-lg bg-[#F2F5F1] p-3">
          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#527568] text-sm font-semibold text-white">
            {assignedCleaner.name.charAt(0)}
          </span>

          <div>
            <p className="text-sm font-medium text-[#252B29]">
              {assignedCleaner.name}
            </p>
            <p className="text-xs text-[#777D78]">
              Currently assigned
            </p>
          </div>
        </div>
      )}

      {loading ? (
        <p className="text-sm text-[#777D78]">
          Loading cleaners...
        </p>
      ) : availableCleaners.length === 0 ? (
        <p className="text-sm text-[#936A28]">
          No available cleaners.
        </p>
      ) : (
        <div className="flex flex-col gap-2 sm:flex-row">
          <select
            value={selectedCleaner}
            onChange={event => {
              setSelectedCleaner(event.target.value)
              setSuccess('')
              setError('')
            }}
            className="min-h-11 flex-1 rounded-lg border border-[#E5E1D8] bg-white px-3 text-sm"
          >
            <option value="">Choose a cleaner</option>

            {availableCleaners.map(cleaner => (
              <option key={cleaner.id} value={cleaner.id}>
                {cleaner.name}
                {cleaner.id === task.cleaner_id ? ' (Current)' : ''}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={handleAssign}
            disabled={
              !selectedCleaner ||
              saving ||
              Number(selectedCleaner) === task.cleaner_id
            }
            className="min-h-11 rounded-lg bg-[#527568] px-4 text-sm font-medium text-white transition hover:bg-[#426356] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {saving
              ? 'Saving...'
              : task.cleaner_id
                ? 'Reassign'
                : 'Assign'}
          </button>
        </div>
      )}

      {success && (
        <p className="mt-3 rounded-lg bg-[#E7F0E9] p-3 text-sm text-[#426B53]">
          ✓ {success}
        </p>
      )}

      {error && (
        <p className="mt-3 rounded-lg bg-red-50 p-3 text-sm text-red-700">
          {error}
        </p>
      )}
    </div>
  )
}
