import { Stack } from "expo-router"
import { AuthProvider } from "../context/AuthContext"
import { colors } from "../theme"

export default function RootLayout() {
  return (
    <AuthProvider>
      <Stack screenOptions={{
        headerStyle: { backgroundColor: colors.surface },
        headerTintColor: colors.primary,
        headerTitleStyle: { fontWeight: "700", color: colors.textPrimary },
        contentStyle: { backgroundColor: colors.bg },
      }}>
        <Stack.Screen name="index" options={{ headerShown: false }} />
        <Stack.Screen name="(auth)" options={{ headerShown: false }} />
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="laporan" options={{ headerShown: false }} />
      </Stack>
    </AuthProvider>
  )
}
