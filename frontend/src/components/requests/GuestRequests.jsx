
import { useCallback, useEffect, useState } from 'react'
import {
  createGuestRequest,
  getGuestRequests,
  getRequestsForReview,
  processGuestRequest,
} from '../../services/api'

const statusStyles = {
  received: 'bg-blue-50 text-blue-700',
  processed: 'bg-green-50 text-green-700',
  needs_review: 'bg-amber-50 text-amber-800',
  failed: 'bg-red-50 text-red-700',
}

const statusLabels = {
  received: 'Received',
  processed: 'Processed',
  needs_review: 'Needs review',
  failed: 'Processing failed',
}

function StatusBadge({ status }) {
  return (
    <span
      className={`inline-flex rounded-full px-3 py-1 text-xs font-medium ${
        statusStyles[status] || 'bg-gray-100 text-gray-700'
      }`}
    >
      {statusLabels[status] || status}
    </span>
  )
}

function GuestRequestCard({ request, rooms }) {
  const interpretation = request.interpretation

  // Convert the internal room ID into the actual room number.
  const linkedRoom = rooms.find(
    (room) => room.id === request.room_id
  )

  return (
    <article className="rounded-xl border border-[#EAE7DF] bg-white p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm font-semibold text-[#252B29]">
          Request #{request.id}
          {linkedRoom ? ` · Room ${linkedRoom.room_number}` : ''}
        </p>

        <StatusBadge status={request.status} />
      </div>

      <p className="mt-3 text-sm leading-6 text-[#555D57]">
        “{request.original_message}”
      </p>

      {request.review_reason && (
        <div className="mt-3 rounded-lg bg-amber-50 p-3">
          <p className="text-xs font-semibold uppercase tracking-wide text-amber-800">
            Staff attention required
          </p>

          <p className="mt-1 text-sm text-amber-900">
            {request.review_reason}
          </p>
        </div>
      )}

      {interpretation && (
        <div className="mt-4 space-y-3">
          {interpretation.room_number && (
            <p className="text-sm text-[#555D57]">
              Identified room:{' '}
              <span className="font-semibold text-[#252B29]">
                {interpretation.room_number}
              </span>
            </p>
          )}

          {interpretation.tasks?.length > 0 && (
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-[#777D78]">
                Interpreted tasks
              </p>

              <ul className="mt-2 space-y-2">
                {interpretation.tasks.map((task, index) => (
                  <li
                    key={`${request.id}-task-${index}`}
                    className="flex gap-2 text-sm text-[#3F5148]"
                  >
                    <span className="text-[#527568]">•</span>
                    <span>{task.description}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {interpretation.notes?.length > 0 && (
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-[#777D78]">
                Guest notes
              </p>

              <ul className="mt-2 space-y-1">
                {interpretation.notes.map((note, index) => (
                  <li
                    key={`${request.id}-note-${index}`}
                    className="text-sm text-[#555D57]"
                  >
                    • {note}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {interpretation.review_reason && !request.review_reason && (
            <p className="text-sm text-amber-800">
              {interpretation.review_reason}
            </p>
          )}
        </div>
      )}

      <p className="mt-4 text-xs text-[#92978F]">
        Submitted {new Date(request.created_at).toLocaleString()}
      </p>
    </article>
  )
}

function GuestRequests({ rooms }) {
  const [message, setMessage] = useState('')
  const [roomId, setRoomId] = useState('')
  const [requests, setRequests] = useState([])
  const [reviewRequests, setReviewRequests] = useState([])
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  const fetchRequests = useCallback(async () => {
    try {
      const [allResponse, reviewResponse] = await Promise.all([
        getGuestRequests(),
        getRequestsForReview(),
      ])

      setRequests(allResponse.data)
      setReviewRequests(reviewResponse.data)
      setError('')
    } catch (err) {
      console.error('Failed to load guest requests:', err)
      setError(
        'Unable to load guest requests. Check your backend connection.'
      )
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchRequests()
  }, [fetchRequests])

  const handleSubmit = async (event) => {
    event.preventDefault()

    const trimmedMessage = message.trim()

    if (trimmedMessage.length < 3) {
      setError('Please enter a guest request of at least 3 characters.')
      return
    }

    setSubmitting(true)
    setError('')
    setNotice('')

    try {
      // First save the original message.
      const createResponse = await createGuestRequest({
        room_id: roomId ? Number(roomId) : null,
        original_message: trimmedMessage,
      })

      const requestId = createResponse.data.id

      // Then send the saved request to Gemini for interpretation.
      try {
        const processResponse = await processGuestRequest(requestId)

        if (processResponse.data.status === 'needs_review') {
          setNotice(
            `Request #${requestId} was saved and sent for staff review.`
          )
        } else {
          setNotice(
            `Request #${requestId} was processed successfully.`
          )
        }
      } catch (processingError) {
        console.error(
          'Guest request processing failed:',
          processingError
        )

        setNotice(
          `Request #${requestId} was saved, but AI processing failed. The original message has been retained.`
        )
      }

      setMessage('')
      setRoomId('')

      // Immediately refresh request history and the review queue.
      await fetchRequests()
    } catch (err) {
      console.error('Failed to submit guest request:', err)

      setError(
        err.response?.data?.detail ||
          'Unable to save the guest request. Please try again.'
      )
    } finally {
      setSubmitting(false)
    }
  }

  const pendingRequests = requests.filter(
    (request) => request.status === 'received'
  )

  const processedRequests = requests.filter(
    (request) => request.status === 'processed'
  )

  const failedRequests = requests.filter(
    (request) => request.status === 'failed'
  )

  return (
    <section className="mt-12">
      <div>
        <p className="text-sm font-medium text-[#527568]">
          GUEST COMMUNICATION
        </p>

        <h2 className="mt-2 text-2xl font-semibold tracking-tight">
          Guest Requests
        </h2>

        <p className="mt-2 text-sm text-[#777D78]">
          Turn guest messages into actionable housekeeping tasks with AI.
        </p>
      </div>

      {/* Request submission */}
      <div className="mt-6 rounded-2xl border border-[#EAE7DF] bg-white p-5 sm:p-6">
        <h3 className="text-lg font-semibold">
          Submit a guest request
        </h3>

        <p className="mt-1 text-sm text-[#777D78]">
          Enter the guest's original message. Gemini will identify tasks and
          additional instructions.
        </p>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <label
              htmlFor="guest-room"
              className="mb-2 block text-sm font-medium text-[#454D47]"
            >
              Room (optional)
            </label>

            <select
              id="guest-room"
              value={roomId}
              onChange={(event) => setRoomId(event.target.value)}
              className="min-h-11 w-full rounded-lg border border-[#DAD6CC] bg-white px-3 py-2 text-sm outline-none focus:border-[#527568] focus:ring-2 focus:ring-[#527568]/20"
            >
              <option value="">
                Let Gemini identify the room
              </option>

              {rooms.map((room) => (
                <option key={room.id} value={room.id}>
                  Room {room.room_number}
                </option>
              ))}
            </select>

            <p className="mt-1 text-xs text-[#92978F]">
              If you select a room, it must agree with any room number in the
              guest's message.
            </p>
          </div>

          <div>
            <label
              htmlFor="guest-message"
              className="mb-2 block text-sm font-medium text-[#454D47]"
            >
              Original guest message
            </label>

            <textarea
              id="guest-message"
              value={message}
              onChange={(event) => setMessage(event.target.value)}
              rows={4}
              maxLength={2000}
              placeholder="Example: I'm in Room 103. Could you please bring me two extra pillows?"
              className="w-full resize-y rounded-lg border border-[#DAD6CC] bg-white px-3 py-3 text-sm leading-6 outline-none placeholder:text-[#A4A79F] focus:border-[#527568] focus:ring-2 focus:ring-[#527568]/20"
              required
            />

            <p className="mt-1 text-right text-xs text-[#92978F]">
              {message.length}/2000
            </p>
          </div>

          {error && (
            <div
              role="alert"
              className="rounded-lg bg-red-50 p-3 text-sm text-red-700"
            >
              {error}
            </div>
          )}

          {notice && (
            <div
              role="status"
              className="rounded-lg bg-[#E7F0E9] p-3 text-sm text-[#426B53]"
            >
              {notice}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting || message.trim().length < 3}
            className="min-h-11 w-full rounded-lg bg-[#527568] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#426457] disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
          >
            {submitting ? 'Processing request...' : 'Submit and interpret'}
          </button>
        </form>
      </div>

      {/* Request summary */}
      <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          { label: 'Total requests', value: requests.length },
          { label: 'Processed', value: processedRequests.length },
          { label: 'Needs review', value: reviewRequests.length },
          { label: 'Failed', value: failedRequests.length },
        ].map((item) => (
          <div
            key={item.label}
            className="rounded-xl border border-[#EAE7DF] bg-white p-4"
          >
            <p className="text-xs text-[#777D78]">
              {item.label}
            </p>

            <p className="mt-2 text-2xl font-semibold">
              {item.value}
            </p>
          </div>
        ))}
      </div>

      {/* Staff review queue */}
      <div className="mt-8">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-lg font-semibold">
              Staff review queue
            </h3>

            <p className="mt-1 text-sm text-[#777D78]">
              Requests Gemini could not safely interpret.
            </p>
          </div>

          <span className="rounded-full bg-amber-50 px-3 py-1 text-sm font-semibold text-amber-800">
            {reviewRequests.length} to review
          </span>
        </div>

        <div className="mt-4 space-y-3">
          {reviewRequests.length > 0 ? (
            reviewRequests.map((request) => (
              <GuestRequestCard
                key={request.id}
                request={request}
                rooms={rooms}
              />
            ))
          ) : (
            <div className="rounded-xl border border-dashed border-[#DAD6CC] p-5 text-center text-sm text-[#898E88]">
              No requests currently need review.
            </div>
          )}
        </div>
      </div>

      {/* Request history */}
      <div className="mt-8">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-lg font-semibold">
              Request history
            </h3>

            <p className="mt-1 text-sm text-[#777D78]">
              Original messages and their AI interpretations.
            </p>
          </div>

          <button
            type="button"
            onClick={fetchRequests}
            className="min-h-10 rounded-lg border border-[#DAD6CC] bg-white px-3 py-2 text-sm font-medium text-[#527568] hover:bg-[#F7F6F2]"
          >
            Refresh
          </button>
        </div>

        {loading ? (
          <p className="mt-4 text-sm text-[#777D78]">
            Loading guest requests...
          </p>
        ) : (
          <div className="mt-4 space-y-3">
            {requests.length > 0 ? (
              requests.map((request) => (
                <GuestRequestCard
                  key={request.id}
                  request={request}
                  rooms={rooms}
                />
              ))
            ) : (
              <div className="rounded-xl border border-dashed border-[#DAD6CC] p-5 text-center text-sm text-[#898E88]">
                No guest requests have been submitted yet.
              </div>
            )}
          </div>
        )}

        {pendingRequests.length > 0 && (
          <p className="mt-3 text-xs text-[#92978F]">
            {pendingRequests.length} request(s) are awaiting processing.
          </p>
        )}
      </div>
    </section>
  )
}

export default GuestRequests
