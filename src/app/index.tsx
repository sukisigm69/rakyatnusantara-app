import { useEffect } from "react"
import { useRouter } from "expo-router"
import { useAuth } from "../context/AuthContext"
import { ActivityIndicator, View } from "react-native"

export default function Index() {
  const { user, loading } = useAuth()
  const router = useRouter()

  useEffect(() => {
    if (loading) return
    if (user) {
      router.replace("/(tabs)")
    } else {
      router.replace("/(auth)/login")
    }
  }, [user, loading])

  return (
    <View style={{ flex: 1, backgroundColor: "#0f172a", justifyContent: "center", alignItems: "center" }}>
      <ActivityIndicator color="#1a56db" size="large" />
    </View>
  )
}
