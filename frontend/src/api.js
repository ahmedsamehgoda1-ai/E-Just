// All calls to the Spring Boot backend live here, so the rest of the app never repeats the URL.
const API_URL = 'http://localhost:8085/api'

// The token and email are kept in localStorage so the user stays logged in after a page refresh.
export const getToken = () => localStorage.getItem('token')
export const getEmail = () => localStorage.getItem('email')

export function saveLogin({ token, email }) {
  localStorage.setItem('token', token)
  localStorage.setItem('email', email)
}

// Tells the backend to forget the token, then removes it from the browser.
export async function logout() {
  try {
    await request('/auth/logout', 'POST')
  } catch {
    // Even if the server cannot be reached, the user is still logged out in this browser.
  } finally {
    localStorage.removeItem('token')
    localStorage.removeItem('email')
  }
}

// Sends a JSON request. If the backend answers with an error, we throw its "message"
// (the backend always sends errors as { status, error, message }).
async function request(path, method, body) {
  const headers = { 'Content-Type': 'application/json' }
  if (getToken()) headers.Authorization = `Bearer ${getToken()}`

  let response
  try {
    response = await fetch(API_URL + path, {
      method,
      headers,
      body: body ? JSON.stringify(body) : undefined,
    })
  } catch {
    throw new Error('Cannot reach the server. Is the backend running?')
  }

  const data = await response.json().catch(() => ({}))
  if (!response.ok) throw new Error(data.message || 'Something went wrong.')
  return data
}

export const register = (email, password) => request('/auth/register', 'POST', { email, password })
export const login = (email, password) => request('/auth/login', 'POST', { email, password })
export const getMe = () => request('/me', 'GET')

// Favourite simulations (need the logged-in token)
export const getFavorites = () => request('/favorites', 'GET')
export const addFavorite = (simulationCode) => request(`/favorites/${simulationCode}`, 'PUT')
export const removeFavorite = (simulationCode) => request(`/favorites/${simulationCode}`, 'DELETE')

// History CRUD (all need the logged-in token, which request() adds automatically)
export const createHistory = (simulationCode, parameters) => request('/history', 'POST', { simulationCode, parameters })
export const getHistory = (limit = 10) => request(`/history?limit=${limit}`, 'GET')
export const updateHistory = (id, parameters) => request(`/history/${id}`, 'PUT', { parameters })
export const deleteHistory = (id) => request(`/history/${id}`, 'DELETE')
