import { createContext, useContext, useState, useEffect, ReactNode } from "react"
import AsyncStorage from "@react-native-async-storage/async-storage"

interface User {
  id: number
  username: string
  role: string
  photo?: string
}

interface AuthContextType {
  user: User | null
  token: string | null
  loading: boolean
  login: (token: string) => Promise<void>
  logout: () => Promise<void>
}

const AuthContext = createContext<AuthContextType>({} as AuthContextType)

const decodeToken = (t: string): User | null => {
  try {
    // atob tidak ada di React Native, decode manual
    const base64Url = t.split(".")[1]
    const base64 = base64Url.replace(/-/g, "+").replace(/_/g, "/")
    const pad = base64.length % 4
    const padded = pad ? base64 + "=".repeat(4 - pad) : base64

    // Decode base64 ke string
    const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/="
    let str = ""
    let i = 0
    while (i < padded.length) {
      const enc1 = chars.indexOf(padded[i++])
      const enc2 = chars.indexOf(padded[i++])
      const enc3 = chars.indexOf(padded[i++])
      const enc4 = chars.indexOf(padded[i++])
      const chr1 = (enc1 << 2) | (enc2 >> 4)
      const chr2 = ((enc2 & 15) << 4) | (enc3 >> 2)
      const chr3 = ((enc3 & 3) << 6) | enc4
      str += String.fromCharCode(chr1)
      if (enc3 !== 64) str += String.fromCharCode(chr2)
      if (enc4 !== 64) str += String.fromCharCode(chr3)
    }
    return JSON.parse(decodeURIComponent(str.split("").map(c =>
      "%" + ("00" + c.charCodeAt(0).toString(16)).slice(-2)
    ).join("")))
  } catch { return null }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [token, setToken] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    AsyncStorage.getItem("token").then(t => {
      if (t) { setToken(t); setUser(decodeToken(t)) }
      setLoading(false)
    })
  }, [])

  const login = async (newToken: string) => {
    await AsyncStorage.setItem("token", newToken)
    setToken(newToken)
    const decoded = decodeToken(newToken)
    console.log("[AuthContext] login - decoded user:", decoded)
    setUser(decoded)
  }

  const logout = async () => {
    await AsyncStorage.removeItem("token")
    setToken(null)
    setUser(null)
  }

  return (
    <AuthContext.Provider value={{ user, token, loading, login, logout }}>
      {children}
    </AuthContext.Provider>
  )
}

export const useAuth = () => useContext(AuthContext)
