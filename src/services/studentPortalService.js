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
  getRepairs: async () => {
    const response = await api.get('/student/repairs')
    return response.data
  },
  reportRepair: async (payload) => {
    const response = await api.post('/student/repairs', payload)
    return response.data
  },
  getLeaves: async () => {
    const response = await api.get('/student/leaves')
    return response.data
  },
  requestLeave: async (payload) => {
    const response = await api.post('/student/leaves', payload)
    return response.data
  },
  withdrawLeave: async (id) => {
    const response = await api.delete(`/student/leaves/${encodeURIComponent(id)}`)
    return response.data
  },
}

export default studentPortalService
