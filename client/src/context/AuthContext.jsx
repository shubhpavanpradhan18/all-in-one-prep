import { createContext, useContext, useEffect, useState } from 'react'
import api, { TOKEN_KEY, USER_KEY } from '../api/client'

const AuthContext = createContext(null)

function readStoredUser() {
  try {
    const raw = localStorage.getItem(USER_KEY)
    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
}

// Holds who is logged in. The token lives in localStorage so a refresh
// keeps the student signed in; the axios client attaches it to requests.
export function AuthProvider({ children }) {
  const [user, setUser] = useState(readStoredUser)

  function saveSession({ token, user }) {
    localStorage.setItem(TOKEN_KEY, token)
    localStorage.setItem(USER_KEY, JSON.stringify(user))
    setUser(user)
  }

  async function login(email, password) {
    const { data } = await api.post('/auth/login', { email, password })
    saveSession(data)
  }

  async function register(details) {
    const { data } = await api.post('/auth/register', details)
    saveSession(data)
  }

  // Keep the stored account in step with the server: an admin may have
  // changed this user's role, or the user may have edited their details.
  function updateUser(next) {
    localStorage.setItem(USER_KEY, JSON.stringify(next))
    setUser(next)
  }
  const signedIn = !!user
  useEffect(() => {
    if (!signedIn) return
    api.get('/auth/me').then(({ data }) => { if (data?.id && data?.name) updateUser(data) }).catch(() => {})
  }, [signedIn])

  function logout() {
    localStorage.removeItem(TOKEN_KEY)
    localStorage.removeItem(USER_KEY)
    setUser(null)
  }

  return (
    <AuthContext.Provider value={{ user, login, register, logout, updateUser }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  return useContext(AuthContext)
}
