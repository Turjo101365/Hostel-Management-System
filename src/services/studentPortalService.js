import api from './api'

export const studentPortalService = {
  getDashboard: async () => {
    const response = await api.get('/student/dashboard')
    return response.data
  },
  getRoomChanges: async () => {
    const response = await api.get('/student/room-changes')
    return response.data
  },
  requestRoomChange: async (payload) => {
    const response = await api.post('/student/room-changes', payload)
    return response.data
  },
  cancelRoomChange: async (id) => {
    const response = await api.delete(`/student/room-changes/${encodeURIComponent(id)}`)
    return response.data
  },
}

export default studentPortalService
