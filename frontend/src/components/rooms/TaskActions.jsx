
import { useState } from 'react'
import { startTask, completeTask } from '../../services/api'

export default function TaskActions({ task, onUpdated }) {
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  async function handleAction(action) {
    setSaving(true)
    setError('')
    setSuccess('')

    try {
      if (action === 'start') {
        await startTask(task.id)
        setSuccess('Task started successfully.')
      }

      if (action === 'complete') {
        await completeTask(task.id)
        setSuccess('Task completed successfully.')
      }

      await onUpdated()
    } catch (err) {
      console.error('Task action failed:', err)
      setError(
        err.response?.data?.detail || 'Unable to update this task.'
      )
    } finally {
      setSaving(false)
    }
  }

  if (task.status === 'completed') {
    return (
      <div className="mt-3 rounded-lg bg-[#E7F0E9] p-3 text-sm text-[#426B53]">
        ✓ This task has been completed.
      </div>
    )
  }

  return (
    <div className="mt-3">
      {task.status === 'pending' && (
        task.cleaner_id ? (
          <button
            type="button"
            onClick={() => handleAction('start')}
            disabled={saving}
            className="min-h-11 w-full rounded-lg bg-[#527568] px-4 py-2 text-sm font-medium text-white transition hover:bg-[#426356] disabled:opacity-50"
          >
            {saving ? 'Updating...' : 'Start Task'}
          </button>
        ) : (
          <p className="rounded-lg bg-[#F7EEDC] p-3 text-sm text-[#936A28]">
            Assign a cleaner before starting this task.
          </p>
        )
      )}

      {task.status === 'in_progress' && (
        <button
          type="button"
          onClick={() => handleAction('complete')}
          disabled={saving}
          className="min-h-11 w-full rounded-lg bg-[#527568] px-4 py-2 text-sm font-medium text-white transition hover:bg-[#426356] disabled:opacity-50"
        >
          {saving ? 'Updating...' : 'Complete Task'}
        </button>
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
