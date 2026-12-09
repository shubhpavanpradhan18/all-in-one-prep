import axios from 'axios'

const TOKEN_KEY = 'aiop_token'
const USER_KEY = 'aiop_user'

// One axios instance for the whole app. Every request automatically
// carries the login token, so pages never handle it themselves.
const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
})

// If any request is still waiting after 4 seconds, tell the page so it can
// explain that a sleeping free server is waking up (see ServerWake).
let pending = 0
let slowTimer = null
const announce = (slow) => window.dispatchEvent(new CustomEvent('aiop-server-slow', { detail: slow }))
function settled() {
  pending = Math.max(0, pending - 1)
  if (pending === 0) { clearTimeout(slowTimer); slowTimer = null; announce(false) }
}

api.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_KEY)
  if (token) config.headers.Authorization = `Bearer ${token}`
  // AI replies and code runs are slow on purpose; only plain requests count.
  if (!config.slowOk) {
    pending++
    config.countsForWake = true
    if (!slowTimer) slowTimer = setTimeout(() => { if (pending) announce(true) }, 4000)
  }
  return config
})

// If the token has expired or is invalid, the server answers 401. Clear the
// stale login and send the student back to the login page.
api.interceptors.response.use(
  (res) => {
    if (res.config?.countsForWake) settled()
    // A web page where data was expected means the request reached the
    // website instead of the server (usually VITE_API_URL is missing or
    // wrong after deploying). Treat it as an error so pages show a message
    // instead of breaking on data they can't read.
    if (res.config?.responseType !== 'blob' && /text\/html/i.test(res.headers?.['content-type'] || '')) {
      const err = new Error('Expected data from the server but got a web page.')
      err.config = res.config
      err.response = { status: 502, data: { message: "The app can't reach its server right now. If this keeps happening, tell the admin." } }
      return Promise.reject(err)
    }
    return res
  },
  (err) => {
    if (err.config?.countsForWake) settled()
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
