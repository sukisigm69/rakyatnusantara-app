import { useState, useEffect, useCallback } from "react"
import {
  View, Text, FlatList, TouchableOpacity, StyleSheet,
  RefreshControl, ActivityIndicator
} from "react-native"
import { useRouter } from "expo-router"
import api from "../../api/axios"
import StatusBadge from "../../components/StatusBadge"
import PriorityBadge from "../../components/PriorityBadge"
import { colors } from "../../theme"

interface Laporan {
  id: number
  title: string
  description: string
  status: string
  priority: string
  username: string
  created_at: string
}

export default function HistoryScreen() {
  const router = useRouter()
  const [laporan, setLaporan] = useState<Laporan[]>([])
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)

  const fetchHistory = useCallback(async () => {
    try {
      const res = await api.get("/laporan/my")
      setLaporan(res.data)
    } catch (err) { console.log(err) }
    finally { setLoading(false); setRefreshing(false) }
  }, [])

  useEffect(() => { fetchHistory() }, [fetchHistory])

  const formatDate = (dateStr: string) => {
    if (!dateStr) return ""
    return new Date(dateStr).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" })
  }

  return (
    <View style={s.container}>
      <View style={s.header}>
        <Text style={s.pageTitle}>Riwayat Laporan</Text>
        <Text style={s.pageSubtitle}>{laporan.length} laporan</Text>
      </View>

      {loading ? (
        <ActivityIndicator color={colors.primary} style={{ marginTop: 40 }} />
      ) : (
        <FlatList
          data={laporan}
          keyExtractor={i => String(i.id)}
          contentContainerStyle={{ padding: 16 }}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); fetchHistory() }} tintColor={colors.primary} />}
          ListEmptyComponent={
            <View style={s.emptyWrap}>
              <Text style={s.emptyIcon}>📋</Text>
              <Text style={s.empty}>Belum ada laporan</Text>
              <TouchableOpacity style={s.btnBuat} onPress={() => router.push("/laporan/buat")}>
                <Text style={s.btnBuatText}>+ Buat Laporan</Text>
              </TouchableOpacity>
            </View>
          }
          renderItem={({ item }) => (
            <TouchableOpacity style={s.card} onPress={() => router.push(`/laporan/${item.id}`)}>
              <View style={s.cardHeader}>
                <View style={{ flexDirection: "row" }}>
                  <StatusBadge status={item.status} />
                  <View style={{ width: 6 }} />
                  <PriorityBadge priority={item.priority} />
                </View>
                <Text style={s.date}>{formatDate(item.created_at)}</Text>
              </View>
              <Text style={s.cardTitle} numberOfLines={2}>{item.title}</Text>
              <Text style={s.cardDesc} numberOfLines={2}>{item.description}</Text>
            </TouchableOpacity>
          )}
        />
      )}
    </View>
  )
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  header: { padding: 20, paddingBottom: 8 },
  pageTitle: { color: colors.textPrimary, fontSize: 22, fontWeight: "800" },
  pageSubtitle: { color: colors.textMuted, fontSize: 13, marginTop: 2 },
  card: { backgroundColor: colors.surface, borderRadius: 14, padding: 14, marginBottom: 10, borderWidth: 1, borderColor: colors.border },
  cardHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 8 },
  date: { color: colors.textMuted, fontSize: 11 },
  cardTitle: { color: colors.textPrimary, fontSize: 15, fontWeight: "600", marginBottom: 4 },
  cardDesc: { color: colors.textSecondary, fontSize: 13 },
  emptyWrap: { alignItems: "center", marginTop: 60 },
  emptyIcon: { fontSize: 48, marginBottom: 12 },
  empty: { color: colors.textMuted, fontSize: 14, marginBottom: 16 },
  btnBuat: { backgroundColor: colors.primary, paddingHorizontal: 20, paddingVertical: 10, borderRadius: 10 },
  btnBuatText: { color: "#000000", fontWeight: "800", fontSize: 13 },
})
