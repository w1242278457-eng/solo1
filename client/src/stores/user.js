import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import api from '@/utils/api'

export const useUserStore = defineStore('user', () => {
  const token = ref(localStorage.getItem('token') || '')
  const user = ref(null)

  const isLoggedIn = computed(() => !!token.value)

  function setToken(newToken) {
    token.value = newToken
    localStorage.setItem('token', newToken)
    api.defaults.headers.common['Authorization'] = `Bearer ${newToken}`
  }

  function setUser(userData) {
    user.value = userData
    localStorage.setItem('user', JSON.stringify(userData))
  }

  function initFromStorage() {
    const storedUser = localStorage.getItem('user')
    if (storedUser) {
      user.value = JSON.parse(storedUser)
    }
    if (token.value) {
      api.defaults.headers.common['Authorization'] = `Bearer ${token.value}`
    }
  }

  async function login(credentials) {
    const response = await api.post('/auth/login', credentials)
    setToken(response.data.token)
    setUser(response.data.user)
    return response.data
  }

  async function register(userData) {
    const response = await api.post('/auth/register', userData)
    return response.data
  }

  async function fetchProfile() {
    const response = await api.get('/auth/profile')
    setUser(response.data)
    return response.data
  }

  async function updateProfile(data) {
    const response = await api.put('/auth/profile', data)
    await fetchProfile()
    return response.data
  }

  async function updatePassword(data) {
    const response = await api.put('/auth/password', data)
    return response.data
  }

  function logout() {
    token.value = ''
    user.value = null
    localStorage.removeItem('token')
    localStorage.removeItem('user')
    delete api.defaults.headers.common['Authorization']
  }

  return {
    token,
    user,
    isLoggedIn,
    setToken,
    setUser,
    initFromStorage,
    login,
    register,
    fetchProfile,
    updateProfile,
    updatePassword,
    logout
  }
})
