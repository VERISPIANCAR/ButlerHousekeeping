
import { useCallback, useEffect, useState } from 'react'
import { getRooms } from './services/api'
import RoomDetails from './components/rooms/RoomDetails'
import GuestRequests from './components/requests/GuestRequests'

const statusConfig = {
  occupied: {
    title: 'Occupied',
    description: 'Guests currently staying',
    color: 'bg-[#E8EFF6] text-[#365A7A]',
    dot: 'bg-[#527FA5]',
  },
  dirty: {
    title: 'Dirty',
    description: 'Cleaning required',
    color: 'bg-[#F7EEDC] text-[#936A28]',
    dot: 'bg-[#D5A75C]',
  },
  ready: {
    title: 'Ready',
    description: 'Prepared for guests',
    color: 'bg-[#E7F0E9] text-[#426B53]',
    dot: 'bg-[#527568]',
  },
}

function RoomCard({ room, onClick }) {
  const config = statusConfig[room.status]

  return (
    <button
      type="button"
      onClick={onClick}
      className="w-full rounded-xl border border-[#EAE7DF] bg-white p-4 text-left shadow-sm transition hover:-translate-y-0.5 hover:shadow-md focus:outline-none focus:ring-2 focus:ring-[#527568]"
    >
      <div className="flex items-center justify-between gap-2">
        <h4 className="text-lg font-semibold">
          Room {room.room_number}
        </h4>

        <span
          className={`rounded-full px-3 py-1 text-xs font-medium ${config.color}`}
        >
          {config.title}
        </span>
      </div>

      <p className="mt-3 text-sm text-[#777D78]">
        {room.guest_name || 'No current guest'}
      </p>

      <p className="mt-3 text-xs font-medium text-[#527568]">
        View room details →
      </p>
    </button>
  )
}

function RoomSection({ status, rooms, onRoomClick }) {
  const config = statusConfig[status]

  return (
    <section className="min-w-0">
      <div className="mb-4 flex items-center justify-between">
        <div>
          <div className="flex items-center gap-2">
            <span className={`h-2.5 w-2.5 rounded-full ${config.dot}`} />

            <h3 className="text-lg font-semibold">
              {config.title}
            </h3>
          </div>

          <p className="mt-1 text-xs text-[#898E88]">
            {config.description}
          </p>
        </div>

        <span className="rounded-lg bg-white px-3 py-1.5 text-sm font-semibold">
          {rooms.length}
        </span>
      </div>

      <div className="space-y-3">
        {rooms.length > 0 ? (
          rooms.map((room) => (
            <RoomCard
              key={room.id}
              room={room}
              onClick={() => onRoomClick(room.id)}
            />
          ))
        ) : (
          <div className="rounded-xl border border-dashed border-[#DAD6CC] p-5 text-center text-sm text-[#898E88]">
            No rooms in this category.
          </div>
        )}
      </div>
    </section>
  )
}

function App() {
  const [rooms, setRooms] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [selectedRoomId, setSelectedRoomId] = useState(null)

  // Fetch rooms from the backend.
  const fetchRooms = useCallback(async () => {
    try {
      const response = await getRooms()
      setRooms(response.data)
      setError('')
    } catch (err) {
      console.error('Failed to fetch rooms:', err)
      setError('Unable to load rooms. Check your backend connection.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchRooms()
  }, [fetchRooms])

  // Group rooms by status.
  const occupiedRooms = rooms.filter(
    (room) => room.status === 'occupied'
  )

  const dirtyRooms = rooms.filter(
    (room) => room.status === 'dirty'
  )

  const readyRooms = rooms.filter(
    (room) => room.status === 'ready'
  )

  const summaries = [
    { label: 'Total Rooms', count: rooms.length },
    { label: 'Occupied', count: occupiedRooms.length },
    { label: 'Dirty', count: dirtyRooms.length },
    { label: 'Ready', count: readyRooms.length },
  ]

  return (
    <div className="min-h-screen bg-[#F5F3EE] text-[#252B29]">
      {/* Application Header */}
      <header className="border-b border-[#E5E1D8] bg-white px-5 py-5 sm:px-8">
        <div className="mx-auto max-w-7xl">
          <h1 className="text-2xl font-semibold tracking-tight">
            Butler
          </h1>

          <p className="mt-1 text-sm text-[#777D78]">
            Housekeeping Operations
          </p>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-5 py-8 sm:px-8">
        {/* Dashboard Heading */}
        <div>
          <p className="text-sm font-medium text-[#527568]">
            HOTEL OPERATIONS
          </p>

          <h2 className="mt-2 text-3xl font-semibold tracking-tight">
            Room Overview
          </h2>

          <p className="mt-2 text-sm text-[#777D78]">
            Monitor room statuses and housekeeping activity.
          </p>
        </div>

        {/* Loading State */}
        {loading && (
          <p className="mt-8 text-[#777D78]">
            Loading room information...
          </p>
        )}

        {/* Error State */}
        {error && (
          <div className="mt-8 rounded-xl bg-red-50 p-4 text-red-700">
            {error}

            <button
              type="button"
              onClick={fetchRooms}
              className="ml-2 underline"
            >
              Retry
            </button>
          </div>
        )}

        {/* Dashboard Content */}
        {!loading && !error && (
          <>
            {/* Room Summary */}
            <div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-4">
              {summaries.map((item) => (
                <div
                  key={item.label}
                  className="rounded-xl border border-[#EAE7DF] bg-white p-4 sm:p-5"
                >
                  <p className="text-sm text-[#777D78]">
                    {item.label}
                  </p>

                  <p className="mt-2 text-2xl font-semibold">
                    {item.count}
                  </p>
                </div>
              ))}
            </div>

            {/* Three-Column Room Board */}
            <div className="mt-10 grid grid-cols-1 gap-8 lg:grid-cols-3">
              <RoomSection
                status="occupied"
                rooms={occupiedRooms}
                onRoomClick={setSelectedRoomId}
              />

              <RoomSection
                status="dirty"
                rooms={dirtyRooms}
                onRoomClick={setSelectedRoomId}
              />

              <RoomSection
                status="ready"
                rooms={readyRooms}
                onRoomClick={setSelectedRoomId}
              />
            </div>

            {/* Guest Request Interface */}
            <GuestRequests rooms={rooms} />
          </>
        )}
      </main>

      {/* Room Details Drawer / Mobile Full-Screen Panel */}
      {selectedRoomId !== null && (
        <RoomDetails
          roomId={selectedRoomId}
          onClose={() => setSelectedRoomId(null)}
          onRoomUpdated={fetchRooms}
        />
      )}
    </div>
  )
}

export default App
