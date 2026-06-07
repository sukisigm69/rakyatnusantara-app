import { useEffect } from "react"
import { useRouter } from "expo-router"
import { View, ActivityIndicator } from "react-native"

export default function BuatTab() {
  const router = useRouter()
  useEffect(() => {
    // Pakai push bukan replace supaya bisa back ke dashboard
    router.push("/laporan/buat")
  }, [])
  return (
    <View style={{ flex: 1, backgroundColor: "#0f172a", justifyContent: "center", alignItems: "center" }}>
      <ActivityIndicator color="#1a56db" />
    </View>
  )
}
