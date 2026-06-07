import { View, Text, StyleSheet } from "react-native"
import { colors } from "../theme"

const config: Record<string, { label: string; bg: string; color: string }> = {
  tinggi: { label: "Tinggi", ...colors.priorityTinggi },
  sedang: { label: "Sedang", ...colors.prioritySedang },
  rendah: { label: "Rendah", ...colors.priorityRendah },
}

export default function PriorityBadge({ priority }: { priority: string }) {
  const p = config[priority] ?? config.rendah
  return (
    <View style={[styles.badge, { backgroundColor: p.bg }]}>
      <Text style={[styles.text, { color: p.color }]}>{p.label}</Text>
    </View>
  )
}

const styles = StyleSheet.create({
  badge: { paddingHorizontal: 10, paddingVertical: 3, borderRadius: 20 },
  text: { fontSize: 11, fontWeight: "600" },
})
