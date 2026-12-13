
import { useCallback, useEffect, useState } from 'react'
import {
  createGuestRequest,
  getGuestRequests,
  getRequestsForReview,
  processGuestRequest,
} from '../../services/api'

// Lightweight inline SVG icons. No external dependency required.
function Icon({ name, size = 18, className = '' }) {
  const paths = {
    message: (
      <>
        <path d="M21 11.5a8.4 8.4 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.4 8.4 0 0 1-3.8-.9L3 21l1.9-5.7a8.4 8.4 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.4 8.4 0 0 1 3.8-.9h.5a8.5 8.5 0 0 1 8 8v.5Z" />
      </>
    ),
    alert: (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="M12 8v4M12 16h.01" />
      </>
    ),
    check: (
      <>
        <path d="m5 12 4 4L19 6" />
      </>
    ),
    checkCircle: (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="m8 12 2.5 2.5L16 9" />
      </>
    ),
    sparkle: (
      <>
        <path d="m12 3 1.9 5.8L20 11l-6.1 2.2L12 19l-1.9-5.8L4 11l6.1-2.2L12 3Z" />
        <path d="m19 14 1.2 2.8L23 18l-2.8 1.2L19 22l-1.2-2.8L15 18l2.8-1.2L19 14Z" />
      </>
    ),
    refresh: (
      <>
        <path d="M20 7v5h-5" />
        <path d="M4 17v-5h5" />
        <path d="M5.6 9a7 7 0 0 1 11.5-2L20 12M4 12l2.9 5a7 7 0 0 0 11.5-2" />
      </>
    ),
    arrow: (
      <>
        <path d="M5 12h14M12 5l7 7-7 7" />
      </>
    ),
  }

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      {paths[name] || null}
    </svg>
  )
}

const statusStyles = {
  received: 'bg-sky-50 text-sky-700 ring-sky-100',
  processed: 'bg-emerald-50 text-emerald-700 ring-emerald-100',
  needs_review: 'bg-amber-50 text-amber-800 ring-amber-100',
  failed: 'bg-red-50 text-red-700 ring-red-100',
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
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-medium ring-1 ring-inset ${
        statusStyles[status] || 'bg-slate-50 text-slate-600 ring-slate-200'
      }`}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-current opacity-70" />
      {statusLabels[status] || status}
    </span>
  )
}

function GuestRequestCard({ request, rooms }) {
  const interpretation = request.interpretation

  const linkedRoom = rooms.find(
    (room) => room.id === request.room_id
  )

  return (
    <article className="rounded-xl border border-[#E7EBE6] bg-white p-5 transition hover:border-[#D6DFD6]">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[#929A94]">
            Guest request
          </p>
          <h4 className="mt-1 text-sm font-semibold text-[#29332C]">
            Request #{request.id}
            {linkedRoom ? ` · Room ${linkedRoom.room_number}` : ''}
          </h4>
        </div>

        <StatusBadge status={request.status} />
      </div>

      <blockquote className="mt-4 border-l-2 border-[#DCE6DC] pl-4 text-sm leading-6 text-[#58645B]">
        “{request.original_message}”
      </blockquote>

      {request.review_reason && (
        <div className="mt-4 rounded-lg border border-amber-100 bg-amber-50/70 p-4">
          <div className="flex items-center gap-2">
            <Icon name="alert" size={16} className="text-amber-700" />
            <p className="text-xs font-semibold text-amber-900">
              Staff attention required
            </p>
          </div>
          <p className="mt-2 text-sm leading-5 text-amber-800">
            {request.review_reason}
          </p>
        </div>
      )}

      {interpretation && (
        <div className="mt-5 space-y-4">
          {interpretation.room_number && (
            <div className="flex items-center gap-2 text-sm text-[#68736B]">
              <span className="text-xs text-[#929A94]">Identified room</span>
              <span className="font-semibold text-[#29332C]">
                {interpretation.room_number}
              </span>
            </div>
          )}

          {interpretation.tasks?.length > 0 && (
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.15em] text-[#87938A]">
                Interpreted tasks
              </p>
              <ul className="mt-2 space-y-2">
                {interpretation.tasks.map((task, index) => (
                  <li
                    key={`${request.id}-task-${index}`}
                    className="flex items-start gap-2.5 text-sm text-[#455449]"
                  >
                    <Icon
                      name="checkCircle"
                      size={16}
                      className="mt-0.5 shrink-0 text-[#527568]"
                    />
                    <span>{task.description}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {interpretation.notes?.length > 0 && (
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.15em] text-[#87938A]">
                Guest notes
              </p>
              <ul className="mt-2 space-y-1.5">
                {interpretation.notes.map((note, index) => (
                  <li
                    key={`${request.id}-note-${index}`}
                    className="flex gap-2 text-sm text-[#68736B]"
                  >
                    <span className="text-[#9BA69D]">•</span>
                    {note}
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

      <div className="mt-5 border-t border-[#F0F2EF] pt-3">
        <p className="text-[11px] text-[#9AA39C]">
          Submitted {new Date(request.created_at).toLocaleString()}
        </p>
      </div>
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
      const createResponse = await createGuestRequest({
        room_id: roomId ? Number(roomId) : null,
        original_message: trimmedMessage,
      })

      const requestId = createResponse.data.id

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

  const requestSummaries = [
    { label: 'Total requests', value: requests.length, icon: 'message' },
    { label: 'Processed', value: processedRequests.length, icon: 'checkCircle' },
    { label: 'Needs review', value: reviewRequests.length, icon: 'alert' },
    { label: 'Failed', value: failedRequests.length, icon: 'alert' },
  ]

  return (
    <section className="border-t border-[#E5EAE4] pt-10">
      {/* Section heading */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[#829187]">
            Guest communication
          </p>
          <h2 className="mt-2 text-2xl font-semibold tracking-tight text-[#29332C]">
            Guest requests
          </h2>
          <p className="mt-2 max-w-xl text-sm leading-6 text-[#7C877F]">
            Turn guest messages into actionable housekeeping tasks with AI.
          </p>
        </div>

        <span className="inline-flex items-center gap-2 rounded-full border border-[#E4EAE3] bg-white px-3 py-1.5 text-xs text-[#68766B]">
          <Icon name="sparkle" size={14} />
          AI-assisted workflow
        </span>
      </div>

      {/* Submission panel */}
      <div className="mt-7 overflow-hidden rounded-xl border border-[#E5EAE4] bg-white">
        <div className="border-b border-[#EEF1ED] px-5 py-4 sm:px-6">
          <h3 className="text-sm font-semibold text-[#29332C]">
            New guest request
          </h3>
          <p className="mt-1 text-xs text-[#8A958D]">
            Enter the original message for AI interpretation.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5 p-5 sm:p-6">
          <div>
            <label
              htmlFor="guest-room"
              className="mb-2 block text-xs font-semibold text-[#526057]"
            >
              Room assignment
              <span className="ml-1 font-normal text-[#9AA39C]">
                (optional)
              </span>
            </label>

            <select
              id="guest-room"
              value={roomId}
              onChange={(event) => setRoomId(event.target.value)}
              className="min-h-11 w-full rounded-lg border border-[#E0E6DF] bg-[#FBFCFA] px-3 text-sm text-[#455449] outline-none transition focus:border-[#64816C] focus:ring-2 focus:ring-[#64816C]/15"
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

            <p className="mt-2 text-[11px] leading-5 text-[#9AA39C]">
              The selected room must agree with any room number mentioned in
              the guest's message.
            </p>
          </div>

          <div>
            <div className="mb-2 flex items-center justify-between gap-2">
              <label
                htmlFor="guest-message"
                className="text-xs font-semibold text-[#526057]"
              >
                Original guest message
              </label>
              <span className="text-[11px] text-[#A0A9A1]">
                {message.length}/2000
              </span>
            </div>

            <textarea
              id="guest-message"
              value={message}
              onChange={(event) => setMessage(event.target.value)}
              rows={4}
              maxLength={2000}
              placeholder="Example: I'm in Room 103. Could you please bring me two extra pillows?"
              className="w-full resize-y rounded-lg border border-[#E0E6DF] bg-[#FBFCFA] px-4 py-3 text-sm leading-6 text-[#455449] outline-none transition placeholder:text-[#ADB5AE] focus:border-[#64816C] focus:ring-2 focus:ring-[#64816C]/15"
              required
            />
          </div>

          {error && (
            <div
              role="alert"
              className="rounded-lg border border-red-100 bg-red-50 p-3 text-sm text-red-700"
            >
              {error}
            </div>
          )}

          {notice && (
            <div
              role="status"
              className="flex items-start gap-2 rounded-lg border border-[#DCE9DD] bg-[#F0F6F0] p-3 text-sm text-[#426B53]"
            >
              <Icon name="checkCircle" size={17} className="mt-0.5 shrink-0" />
              {notice}
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#F0F2EF] pt-4">
            <p className="text-[11px] text-[#9AA39C]">
              Original messages are retained for staff reference.
            </p>

            <button
              type="submit"
              disabled={submitting || message.trim().length < 3}
              className="min-h-10 rounded-lg bg-[#294936] px-5 py-2.5 text-xs font-semibold text-white transition hover:bg-[#203C2B] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {submitting ? 'Processing request...' : 'Submit and interpret →'}
            </button>
          </div>
        </form>
      </div>

      {/* Request summary */}
      <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {requestSummaries.map((item) => (
          <div
            key={item.label}
            className="rounded-xl border border-[#E7EBE6] bg-white p-4"
          >
            <div className="flex items-center justify-between gap-2">
              <p className="text-[11px] font-medium text-[#849087]">
                {item.label}
              </p>
              <Icon name={item.icon} size={17} className="text-[#829487]" />
            </div>
            <p className="mt-2 text-2xl font-semibold tracking-tight text-[#29382E]">
              {item.value}
            </p>
          </div>
        ))}
      </div>

      {/* Staff review queue */}
      <div className="mt-9">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <Icon name="alert" size={17} className="text-amber-600" />
              <h3 className="text-base font-semibold text-[#29332C]">
                Staff review queue
              </h3>
            </div>
            <p className="mt-1 text-xs text-[#8A958D]">
              Requests Gemini could not safely interpret.
            </p>
          </div>

          <span className="rounded-full bg-amber-50 px-3 py-1.5 text-[11px] font-medium text-amber-800 ring-1 ring-inset ring-amber-100">
            {reviewRequests.length} awaiting review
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
            <div className="rounded-xl border border-dashed border-[#DDE3DC] bg-white p-7 text-center">
              <div className="mx-auto flex h-9 w-9 items-center justify-center rounded-full bg-[#EEF4EE] text-[#527568]">
                <Icon name="checkCircle" size={19} />
              </div>
              <p className="mt-3 text-sm font-medium text-[#526057]">
                All clear
              </p>
              <p className="mt-1 text-xs text-[#9AA39C]">
                No requests currently need staff review.
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Request history */}
      <div className="mt-9">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h3 className="text-base font-semibold text-[#29332C]">
              Request history
            </h3>
            <p className="mt-1 text-xs text-[#8A958D]">
              Original messages and their AI interpretations.
            </p>
          </div>

          <button
            type="button"
            onClick={fetchRequests}
            className="inline-flex min-h-9 items-center gap-2 rounded-lg border border-[#E1E7E0] bg-white px-3 py-2 text-xs font-medium text-[#526257] transition hover:bg-[#F6F8F5]"
          >
            <Icon name="refresh" size={14} />
            Refresh
          </button>
        </div>

        {loading ? (
          <div className="mt-4 rounded-xl border border-[#E7EBE6] bg-white p-6 text-sm text-[#8A958D]">
            Loading guest requests...
          </div>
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
              <div className="rounded-xl border border-dashed border-[#DDE3DC] bg-white p-7 text-center">
                <p className="text-sm font-medium text-[#526057]">
                  No guest requests yet
                </p>
                <p className="mt-1 text-xs text-[#9AA39C]">
                  Submitted guest messages will appear here.
                </p>
              </div>
            )}
          </div>
        )}

        {pendingRequests.length > 0 && (
          <p className="mt-3 text-[11px] text-[#929A94]">
            {pendingRequests.length} request(s) are awaiting processing.
          </p>
        )}
      </div>
    </section>
  )
}

export default GuestRequests
