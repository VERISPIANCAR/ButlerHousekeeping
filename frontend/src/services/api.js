
import axios from 'axios'

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8000'

const api = axios.create({
  baseURL: `${API_BASE_URL.replace(/\/+$/, '')}/api`,
  headers: { 'Content-Type': 'application/json' },
  timeout: 10000,
})

// Rooms
export const getRooms = (status) =>
  api.get('/rooms/', { params: status ? { status } : {} })

export const getRoomDetails = (roomId) =>
  api.get(`/rooms/${roomId}`)

// Cleaners
export const getCleaners = (available) =>
  api.get('/cleaners/', {
    params: available === undefined ? {} : { available },
  })

// Tasks
export const getTasks = (filters = {}) =>
  api.get('/tasks/', { params: filters })

export const assignTask = (taskId, cleanerId) =>
  api.patch(`/tasks/${taskId}/assign`, { cleaner_id: cleanerId })

export const startTask = (taskId) =>
  api.patch(`/tasks/${taskId}/start`)

export const completeTask = (taskId) =>
  api.patch(`/tasks/${taskId}/complete`)

// Checkout
export const checkoutRoom = (roomId) =>
  api.patch(`/rooms/${roomId}/checkout`)

// Guest requests
export const getGuestRequests = (status) =>
  api.get('/guest-requests/', {
    params: status ? { status } : {},
  })

export const getRequestsForReview = () =>
  api.get('/guest-requests/review')

export const createGuestRequest = (requestData) =>
  api.post('/guest-requests/', requestData)

export const processGuestRequest = (requestId) =>
  api.post(
    `/guest-requests/${requestId}/process`,
    {},
    { timeout: 120000 }
  )

export default api
