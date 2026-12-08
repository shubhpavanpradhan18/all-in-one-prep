import axios from 'axios'

const TOKEN_KEY = 'aiop_token'
const USER_KEY = 'aiop_user'

// One axios instance for the whole app. Every request automatically
// carries the login token, so pages never handle it themselves.
const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
})

api.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_KEY)
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

// If the token has expired or is invalid, the server answers 401. Clear the
// stale login and send the student back to the login page.
api.interceptors.response.use(
  (res) => res,
  (err) => {
    const isAuthCall = err.config?.url?.startsWith('/auth/')
    if (err.response?.status === 401 && !isAuthCall) {
      localStorage.removeItem(TOKEN_KEY)
      localStorage.removeItem(USER_KEY)
      window.location.assign('/login')
    }
    return Promise.reject(err)
  },
)

// Pulls the server's message out of an error, with a fallback.
export function errorMessage(err, fallback = 'Something went wrong. Try again.') {
  if (!err.response) return 'Cannot reach the server. Check your connection and try again.'
  return err.response.data?.message || fallback
}

export { TOKEN_KEY, USER_KEY }
export default api
