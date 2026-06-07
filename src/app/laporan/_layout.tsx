import { Stack } from "expo-router"
import { colors } from "../../theme"

export default function LaporanLayout() {
  return (
    <Stack screenOptions={{
      headerStyle: { backgroundColor: colors.surface },
      headerTintColor: colors.primary,
      headerTitleStyle: { fontWeight: "700", color: colors.textPrimary },
      contentStyle: { backgroundColor: colors.bg },
    }}>
      <Stack.Screen name="buat" options={{ title: "Buat Laporan" }} />
      <Stack.Screen name="[id]" options={{ title: "Detail Laporan" }} />
      <Stack.Screen name="edit/[id]" options={{ title: "Edit Laporan" }} />
    </Stack>
  )
}
