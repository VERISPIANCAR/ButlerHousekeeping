
import { useCallback, useEffect, useState } from 'react'
import { getRooms } from './services/api'
import RoomDetails from './components/rooms/RoomDetails'
import GuestRequests from './components/requests/GuestRequests'

const statusConfig = {
  occupied: {
    title: 'Occupied',
    description: 'Guests currently staying',
    dot: 'bg-sky-500',
    badge: 'bg-sky-50 text-sky-700',
    accent: 'border-t-sky-500',
  },
  dirty: {
    title: 'Needs cleaning',
    description: 'Housekeeping required',
    dot: 'bg-amber-500',
    badge: 'bg-amber-50 text-amber-700',
    accent: 'border-t-amber-500',
  },
  ready: {
    title: 'Ready',
    description: 'Prepared for guests',
    dot: 'bg-emerald-500',
    badge: 'bg-emerald-50 text-emerald-700',
    accent: 'border-t-emerald-500',
  },
}

// Lightweight inline SVG icon set. No external dependency required.
function Icon({ name, size = 18, className = '' }) {
  const common = {
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.7,
    strokeLinecap: 'round',
    strokeLinejoin: 'round',
  }

  const paths = {
    grid: (
      <>
        <rect x="3" y="3" width="7" height="7" rx="1" />
        <rect x="14" y="3" width="7" height="7" rx="1" />
        <rect x="3" y="14" width="7" height="7" rx="1" />
        <rect x="14" y="14" width="7" height="7" rx="1" />
      </>
    ),
    rooms: (
      <>
        <path d="M3 21V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v16" />
        <path d="M3 10h18M9 21v-5h6v5" />
        <path d="M8 7h.01M16 7h.01" />
      </>
    ),
    message: (
      <>
        <path d="M21 11.5a8.4 8.4 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.4 8.4 0 0 1-3.8-.9L3 21l1.9-5.7a8.4 8.4 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.4 8.4 0 0 1 3.8-.9h.5a8.5 8.5 0 0 1 8 8v.5Z" />
      </>
    ),
    menu: (
      <>
        <path d="M4 6h16M4 12h16M4 18h16" />
      </>
    ),
    close: (
      <>
        <path d="m18 6-12 12M6 6l12 12" />
      </>
    ),
    refresh: (
      <>
        <path d="M20 7v5h-5" />
        <path d="M4 17v-5h5" />
        <path d="M5.6 9a7 7 0 0 1 11.5-2L20 12M4 12l2.9 5a7 7 0 0 0 11.5-2" />
      </>
    ),
    building: (
      <>
        <path d="M3 21h18M5 21V7l8-4v18M19 21V11l-6-4" />
        <path d="M9 9h.01M9 13h.01M9 17h.01M15 13h.01M15 17h.01" />
      </>
    ),
    users: (
      <>
        <path d="M16 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
        <circle cx="10" cy="7" r="4" />
        <path d="M20 21v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8" />
      </>
    ),
    check: (
      <>
        <path d="m5 12 4 4L19 6" />
      </>
    ),
    sparkle: (
      <>
        <path d="m12 3 1.9 5.8L20 11l-6.1 2.2L12 19l-1.9-5.8L4 11l6.1-2.2L12 3Z" />
        <path d="m19 14 1.2 2.8L23 18l-2.8 1.2L19 22l-1.2-2.8L15 18l2.8-1.2L19 14Z" />
      </>
    ),
  }

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      className={className}
      aria-hidden="true"
      {...common}
    >
      {paths[name] || null}
    </svg>
  )
}

function RoomCard({ room, onClick }) {
  const config = statusConfig[room.status]

  return (
    <button
      type="button"
      onClick={onClick}
      className="group w-full rounded-xl border border-[#E8E9E6] bg-white p-4 text-left transition duration-200 hover:-translate-y-0.5 hover:border-[#C9D5CD] hover:shadow-lg hover:shadow-slate-900/[0.04] focus:outline-none focus:ring-2 focus:ring-emerald-700/30"
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-[#929A94]">
            Room
          </p>
          <h4 className="mt-1 text-2xl font-semibold tracking-tight text-[#202923]">
            {room.room_number}
          </h4>
        </div>

        <span className={`mt-1 inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-medium ${config.badge}`}>
          <span className={`h-1.5 w-1.5 rounded-full ${config.dot}`} />
          {config.title}
        </span>
      </div>

      <div className="mt-5 flex items-center justify-between border-t border-[#F0F1EE] pt-3">
        <p className="truncate pr-3 text-sm text-[#68736B]">
          {room.guest_name || 'No current guest'}
        </p>
        <span className="text-sm text-[#8A958D] transition group-hover:translate-x-1 group-hover:text-[#315C43]">
          →
        </span>
      </div>
    </button>
  )
}

function RoomSection({ status, rooms, onRoomClick }) {
  const config = statusConfig[status]

  return (
    <section className={`min-w-0 overflow-hidden rounded-xl border border-[#E7EAE6] border-t-[3px] ${config.accent} bg-[#F9FAF8]`}>
      <div className="flex items-center justify-between px-4 py-4">
        <div>
          <div className="flex items-center gap-2">
            <span className={`h-2 w-2 rounded-full ${config.dot}`} />
            <h3 className="text-sm font-semibold text-[#29332C]">
              {config.title}
            </h3>
          </div>
          <p className="mt-1 text-xs text-[#8A938C]">
            {config.description}
          </p>
        </div>

        <span className="flex h-7 min-w-7 items-center justify-center rounded-lg bg-white px-2 text-xs font-semibold text-[#4D5B51] ring-1 ring-[#E8EAE6]">
          {rooms.length}
        </span>
      </div>

      <div className="space-y-2.5 px-3 pb-3">
        {rooms.length > 0 ? (
          rooms.map((room) => (
            <RoomCard
              key={room.id}
              room={room}
              onClick={() => onRoomClick(room.id)}
            />
          ))
        ) : (
          <div className="rounded-lg border border-dashed border-[#DDE2DC] bg-white/60 p-6 text-center text-xs text-[#929A94]">
            No rooms in this category.
          </div>
        )}
      </div>
    </section>
  )
}

function SidebarContent({ onNavigate }) {
  const links = [
    { label: 'Overview', href: '#overview', icon: 'grid', active: true },
    { label: 'Rooms', href: '#rooms', icon: 'rooms' },
    { label: 'Guest requests', href: '#guest-requests', icon: 'message' },
  ]

  return (
    <>
      <div className="border-b border-white/10 px-7 py-7">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#DCE8DD] text-lg font-semibold text-[#244331]">
            b.
          </div>
          <div>
            <h1 className="text-lg font-semibold tracking-tight">butler</h1>
            <p className="text-[10px] uppercase tracking-[0.2em] text-white/45">
              Operations
            </p>
          </div>
        </div>
      </div>

      <div className="px-5 pt-8">
        <p className="px-3 text-[10px] font-semibold uppercase tracking-[0.18em] text-white/35">
          Workspace
        </p>

        <nav className="mt-3 space-y-1" aria-label="Main navigation">
          {links.map((link) => (
            <a
              key={link.href}
              href={link.href}
              onClick={onNavigate}
              aria-current={link.active ? 'page' : undefined}
              className={`flex items-center gap-3 rounded-lg px-3 py-3 text-sm transition ${
                link.active
                  ? 'bg-white/10 font-medium text-white'
                  : 'text-white/65 hover:bg-white/5 hover:text-white'
              }`}
            >
              <Icon name={link.icon} size={17} />
              {link.label}
            </a>
          ))}
        </nav>
      </div>

      <div className="mt-auto border-t border-white/10 p-6">
        <p className="text-xs text-white/40">Housekeeping workspace</p>
        <p className="mt-1 text-sm font-medium text-white/85">
          Hotel operations
        </p>
        <p className="mt-4 text-[10px] text-white/30">
          BUTLER · MANAGEMENT CONSOLE
        </p>
      </div>
    </>
  )
}

function App() {
  const [rooms, setRooms] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [selectedRoomId, setSelectedRoomId] = useState(null)
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)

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

  const occupiedRooms = rooms.filter((room) => room.status === 'occupied')
  const dirtyRooms = rooms.filter((room) => room.status === 'dirty')
  const readyRooms = rooms.filter((room) => room.status === 'ready')

  const summaries = [
    { label: 'Total rooms', count: rooms.length, note: 'Across the property', icon: 'building' },
    { label: 'Occupied', count: occupiedRooms.length, note: 'Currently in use', icon: 'users' },
    { label: 'Needs cleaning', count: dirtyRooms.length, note: 'Awaiting housekeeping', icon: 'sparkle' },
    { label: 'Ready', count: readyRooms.length, note: 'Available for guests', icon: 'check' },
  ]

  const closeMobileMenu = () => setMobileMenuOpen(false)

  return (
    <div className="min-h-screen bg-[#F6F7F5] text-[#202923]">
      <div className="flex min-h-screen">
        {/* Desktop sidebar */}
        <aside className="hidden w-[248px] shrink-0 flex-col bg-[#17231C] text-white lg:flex">
          <SidebarContent />
        </aside>

        {/* Mobile navigation overlay */}
        {mobileMenuOpen && (
          <div className="fixed inset-0 z-50 lg:hidden">
            <button
              type="button"
              aria-label="Close navigation menu"
              onClick={closeMobileMenu}
              className="absolute inset-0 bg-black/40"
            />

            <aside className="relative flex h-full w-[280px] max-w-[85vw] flex-col bg-[#17231C] text-white shadow-2xl">
              <div className="absolute right-4 top-5">
                <button
                  type="button"
                  onClick={closeMobileMenu}
                  aria-label="Close menu"
                  className="flex h-9 w-9 items-center justify-center rounded-lg text-white/70 transition hover:bg-white/10 hover:text-white"
                >
                  <Icon name="close" size={20} />
                </button>
              </div>

              <SidebarContent onNavigate={closeMobileMenu} />
            </aside>
          </div>
        )}

        {/* Main workspace */}
        <div className="min-w-0 flex-1">
          <header className="sticky top-0 z-20 flex h-[68px] items-center justify-between border-b border-[#E8EBE6] bg-white/95 px-5 backdrop-blur sm:px-8">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                aria-label="Open navigation menu"
                aria-expanded={mobileMenuOpen}
                className="flex h-9 w-9 items-center justify-center rounded-lg text-[#526257] transition hover:bg-[#F0F4EF] lg:hidden"
              >
                <Icon name="menu" size={21} />
              </button>

              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#17231C] text-sm font-semibold text-white lg:hidden">
                b.
              </div>

              <div>
                <p className="text-sm font-semibold text-[#29332C]">
                  Housekeeping
                </p>
                <p className="text-[11px] text-[#929A94]">
                  Property operations
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <span className="hidden items-center gap-2 rounded-full border border-[#E7EBE6] px-3 py-1.5 text-xs text-[#68736B] sm:flex">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                Live workspace
              </span>
              <div className="flex h-8 w-8 items-center justify-center rounded-full bg-[#E5ECE5] text-xs font-semibold text-[#315C43]">
                H
              </div>
            </div>
          </header>

          <main id="overview" className="mx-auto max-w-[1500px] px-5 py-8 sm:px-8 lg:px-10">
            <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#64816C]">
                  Property overview
                </p>
                <h2 className="mt-2 text-3xl font-semibold tracking-[-0.04em] text-[#202923] sm:text-[34px]">
                  Good day, team.
                </h2>
                <p className="mt-2 text-sm text-[#7C877F]">
                  Here's what's happening across your rooms today.
                </p>
              </div>

              <button
                type="button"
                onClick={fetchRooms}
                className="inline-flex min-h-10 items-center justify-center gap-2 self-start rounded-lg border border-[#E1E6E0] bg-white px-4 text-xs font-medium text-[#526257] transition hover:bg-[#F7F9F6] sm:self-auto"
              >
                <Icon name="refresh" size={15} />
                Refresh overview
              </button>
            </div>

            {loading && (
              <div className="mt-8 rounded-xl border border-[#E7EBE6] bg-white p-6 text-sm text-[#7C877F]">
                Loading room information...
              </div>
            )}

            {error && (
              <div
                role="alert"
                className="mt-8 rounded-xl border border-red-100 bg-red-50 p-4 text-sm text-red-700"
              >
                {error}
                <button
                  type="button"
                  onClick={fetchRooms}
                  className="ml-3 font-semibold underline"
                >
                  Retry
                </button>
              </div>
            )}

            {!loading && !error && (
              <>
                {/* Summary cards */}
                <div className="mt-8 grid grid-cols-2 gap-3 xl:grid-cols-4">
                  {summaries.map((item) => (
                    <div
                      key={item.label}
                      className="rounded-xl border border-[#E7EBE6] bg-white p-4 sm:p-5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-xs font-medium text-[#7D8980]">
                          {item.label}
                        </p>
                        <Icon
                          name={item.icon}
                          size={19}
                          className="shrink-0 text-[#829487]"
                        />
                      </div>
                      <p className="mt-3 text-3xl font-semibold tracking-tight text-[#25342A]">
                        {item.count}
                      </p>
                      <p className="mt-1 text-[11px] text-[#9AA39C]">
                        {item.note}
                      </p>
                    </div>
                  ))}
                </div>

                {/* Room board */}
                <section id="rooms" className="mt-10 scroll-mt-24">
                  <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
                    <div>
                      <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[#829187]">
                        Room management
                      </p>
                      <h2 className="mt-1 text-xl font-semibold tracking-tight text-[#29332C]">
                        Room status
                      </h2>
                    </div>
                    <p className="text-xs text-[#929A94]">
                      {rooms.length} rooms in this property
                    </p>
                  </div>

                  <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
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
                </section>

                <div id="guest-requests" className="mt-12 scroll-mt-24">
                  <GuestRequests rooms={rooms} />
                </div>
              </>
            )}
          </main>

          <footer className="border-t border-[#E8EBE6] px-5 py-5 text-center text-[10px] tracking-wide text-[#9AA39C] sm:px-8">
            BUTLER HOUSEKEEPING · PROPERTY OPERATIONS
          </footer>
        </div>
      </div>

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
