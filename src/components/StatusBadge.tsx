import { View, Text, StyleSheet } from "react-native"
import { colors } from "../theme"

const config: Record<string, { label: string; bg: string; color: string }> = {
  masuk:    { label: "Masuk",     ...colors.statusMasuk },
  pending:  { label: "Pending",   ...colors.statusPending },
  approved: { label: "Disetujui", ...colors.statusApproved },
  rejected: { label: "Ditolak",   ...colors.statusRejected },
  selesai:  { label: "Selesai",   ...colors.statusSelesai },
}

export default function StatusBadge({ status }: { status: string }) {
  const s = config[status] ?? config.pending
  return (
    <View style={[styles.badge, { backgroundColor: s.bg }]}>
      <Text style={[styles.text, { color: s.color }]}>{s.label}</Text>
    </View>
  )
}

const styles = StyleSheet.create({
  badge: { paddingHorizontal: 10, paddingVertical: 3, borderRadius: 20 },
  text: { fontSize: 11, fontWeight: "600" },
})
