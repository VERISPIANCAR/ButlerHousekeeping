
import { useEffect, useState, useCallback } from 'react'
import {
  getRoomDetails,
  checkoutRoom,
} from '../../services/api'
import CleanerAssignment from './CleanerAssignment'
import TaskActions from './TaskActions'

const statusStyles = {
  occupied: 'bg-[#E8EFF6] text-[#365A7A]',
  dirty: 'bg-[#F7EEDC] text-[#936A28]',
  ready: 'bg-[#E7F0E9] text-[#426B53]',
}

const taskStatusStyles = {
  pending: 'bg-[#F7EEDC] text-[#936A28]',
  in_progress: 'bg-[#E8EFF6] text-[#365A7A]',
  completed: 'bg-[#E7F0E9] text-[#426B53]',
}

export default function RoomDetails({
  roomId,
  onClose,
  onRoomUpdated,
}) {
  const [room, setRoom] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [checkingOut, setCheckingOut] = useState(false)
  const [checkoutMessage, setCheckoutMessage] = useState('')
  const [checkoutError, setCheckoutError] = useState('')
  const [confirmCheckout, setConfirmCheckout] = useState(false)

  const fetchDetails = useCallback(async () => {
    try {
      const response = await getRoomDetails(roomId)
      setRoom(response.data)
      setError('')
    } catch (err) {
      console.error('Failed to fetch room details:', err)
      setError('Unable to load room details.')
    } finally {
      setLoading(false)
    }
  }, [roomId])

  useEffect(() => {
    setLoading(true)
    fetchDetails()
  }, [fetchDetails])

  // Refresh room details and the main dashboard after task updates.
  const handleTaskUpdated = useCallback(async () => {
    await fetchDetails()
    await onRoomUpdated?.()
  }, [fetchDetails, onRoomUpdated])

  async function handleCheckout() {
    setCheckingOut(true)
    setCheckoutError('')
    setCheckoutMessage('')

    try {
      await checkoutRoom(roomId)

      setConfirmCheckout(false)
      setCheckoutMessage('Guest checked out. Cleaning task created.')

      await fetchDetails()
      await onRoomUpdated?.()
    } catch (err) {
      console.error('Checkout failed:', err)
      setCheckoutError(
        err.response?.data?.detail || 'Unable to check out this guest.'
      )
    } finally {
      setCheckingOut(false)
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/40"
      onClick={onClose}
    >
      <aside
        role="dialog"
        aria-modal="true"
        aria-label={`Room ${roomId} details`}
        className="h-full w-full overflow-y-auto bg-[#F9F8F4] shadow-2xl sm:max-w-md"
        onClick={event => event.stopPropagation()}
      >
        <header className="sticky top-0 z-10 flex items-center justify-between border-b border-[#E5E1D8] bg-white px-6 py-5">
          <div>
            <p className="text-xs font-medium uppercase tracking-wider text-[#527568]">
              Room information
            </p>

            <h2 className="mt-1 text-xl font-semibold">
              Room {room?.room_number || roomId}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close room details"
            className="flex h-11 w-11 items-center justify-center rounded-full text-xl hover:bg-[#F0EEE8]"
          >
            ×
          </button>
        </header>

        <div className="space-y-6 p-6">
          {loading && (
            <p className="text-sm text-[#777D78]">
              Loading room information...
            </p>
          )}

          {error && (
            <div className="rounded-xl bg-red-50 p-4 text-sm text-red-700">
              {error}

              <button
                type="button"
                onClick={fetchDetails}
                className="ml-2 underline"
              >
                Retry
              </button>
            </div>
          )}

          {!loading && !error && room && (
            <>
              <section className="rounded-2xl border border-[#EAE7DF] bg-white p-5">
                <p className="text-sm text-[#777D78]">
                  Current status
                </p>

                <span
                  className={`mt-3 inline-flex rounded-full px-4 py-2 text-sm font-medium capitalize ${
                    statusStyles[room.status] || 'bg-gray-100 text-gray-700'
                  }`}
                >
                  {room.status}
                </span>
              </section>

              <section className="rounded-2xl border border-[#EAE7DF] bg-white p-5">
                <h3 className="font-semibold">
                  Guest information
                </h3>

                <p className="mt-3 text-sm text-[#777D78]">
                  {room.guest_name || 'No current guest assigned.'}
                </p>

                {room.status === 'occupied' && (
                  <div className="mt-5">
                    {!confirmCheckout ? (
                      <button
                        type="button"
                        onClick={() => {
                          setConfirmCheckout(true)
                          setCheckoutError('')
                        }}
                        className="min-h-11 w-full rounded-lg bg-[#936A28] px-4 py-2 text-sm font-medium text-white hover:bg-[#7D5922]"
                      >
                        Check Out Guest
                      </button>
                    ) : (
                      <div className="rounded-xl border border-[#E5D5B8] bg-[#FBF6EB] p-4">
                        <p className="text-sm font-medium">
                          Confirm guest checkout?
                        </p>

                        <p className="mt-2 text-xs text-[#777D78]">
                          The room will become Dirty and a cleaning task
                          will be created automatically.
                        </p>

                        <div className="mt-4 flex gap-2">
                          <button
                            type="button"
                            onClick={() => setConfirmCheckout(false)}
                            disabled={checkingOut}
                            className="min-h-11 flex-1 rounded-lg border border-[#E5E1D8] bg-white px-3 text-sm"
                          >
                            Cancel
                          </button>

                          <button
                            type="button"
                            onClick={handleCheckout}
                            disabled={checkingOut}
                            className="min-h-11 flex-1 rounded-lg bg-[#936A28] px-3 text-sm font-medium text-white disabled:opacity-50"
                          >
                            {checkingOut ? 'Checking out...' : 'Confirm'}
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {checkoutMessage && (
                  <p className="mt-3 rounded-lg bg-[#E7F0E9] p-3 text-sm text-[#426B53]">
                    ✓ {checkoutMessage}
                  </p>
                )}

                {checkoutError && (
                  <p className="mt-3 rounded-lg bg-red-50 p-3 text-sm text-red-700">
                    {checkoutError}
                  </p>
                )}
              </section>

              <section>
                <div className="mb-3 flex items-center justify-between">
                  <h3 className="font-semibold">
                    Housekeeping tasks
                  </h3>

                  <span className="rounded-lg bg-white px-3 py-1 text-sm">
                    {room.tasks?.length || 0}
                  </span>
                </div>

                {room.tasks?.length > 0 ? (
                  <div className="space-y-3">
                    {room.tasks.map(task => (
                      <div
                        key={task.id}
                        className="rounded-xl border border-[#EAE7DF] bg-white p-4"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="font-medium capitalize">
                              {task.task_type.replace('_', ' ')}
                            </p>

                            {task.is_arrival_priority && (
                              <span className="rounded-full bg-[#F7EEDC] px-3 py-1 text-xs font-semibold text-[#936A28]">
                                ↑ Priority Arrival
                              </span>
                            )}
                          </div>

                          <span
                            className={`rounded-full px-3 py-1 text-xs capitalize ${
                              taskStatusStyles[task.status] ||
                              'bg-gray-100 text-gray-700'
                            }`}
                          >
                            {task.status.replace('_', ' ')}
                          </span>
                        </div>

                        <p className="mt-2 text-sm text-[#777D78]">
                          {task.description}
                        </p>

                        <CleanerAssignment
                          task={task}
                          onAssigned={handleTaskUpdated}
                        />

                        <TaskActions
                          task={task}
                          onUpdated={handleTaskUpdated}
                        />
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="rounded-xl border border-dashed border-[#DAD6CC] p-5 text-center text-sm text-[#898E88]">
                    No housekeeping tasks for this room.
                  </div>
                )}
              </section>
            </>
          )}
        </div>
      </aside>
    </div>
  )
}
