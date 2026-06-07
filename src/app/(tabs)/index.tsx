import { useState, useEffect, useCallback } from "react"
import {
  View, Text, FlatList, TouchableOpacity, StyleSheet,
  RefreshControl, TextInput, ActivityIndicator, ScrollView
} from "react-native"
import { useRouter } from "expo-router"
import api from "../../api/axios"
import { useAuth } from "../../context/AuthContext"
import StatusBadge from "../../components/StatusBadge"
import PriorityBadge from "../../components/PriorityBadge"
import { colors } from "../../theme"

interface Laporan {
  id: number; title: string; description: string
  status: string; priority: string; username: string
}
interface AdminStats {
  total: number; masuk: number; pending: number; approved: number
  selesai: number; rejected: number
  prioritas_tinggi_aktif: number; prioritas_sedang_aktif: number
  prioritas_rendah_aktif: number; overdue: number
}

function AdminDashboard() {
  const { user } = useAuth()
  const router = useRouter()
  const [stats, setStats] = useState<AdminStats | null>(null)
  const [masuk, setMasuk] = useState<Laporan[]>([])
  const [pending, setPending] = useState<Laporan[]>([])
  const [selesai, setSelesai] = useState<Laporan[]>([])
  const [loadingStats, setLoadingStats] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [activeTab, setActiveTab] = useState<"masuk"|"pending"|"selesai">("masuk")

  const fetchAll = useCallback(async () => {
    try {
      const [s, m, p, sl] = await Promise.all([
        api.get("/laporan/dashboard/stats"),
        api.get("/laporan/dashboard/masuk"),
        api.get("/laporan/dashboard/pending"),
        api.get("/laporan/dashboard/selesai"),
      ])
      setStats(s.data); setMasuk(m.data); setPending(p.data); setSelesai(sl.data)
    } catch (err) { console.log(err) }
    finally { setLoadingStats(false); setRefreshing(false) }
  }, [])

  useEffect(() => { fetchAll() }, [fetchAll])

  const listData = activeTab === "masuk" ? masuk : activeTab === "pending" ? pending : selesai

  if (loadingStats) return (
    <View style={{ flex: 1, backgroundColor: colors.bg, justifyContent: "center", alignItems: "center" }}>
      <ActivityIndicator color={colors.primary} size="large" />
    </View>
  )

  return (
    <View style={s.container}>
      <View style={s.header}>
        <View>
          <Text style={s.greeting}>Halo, {user?.username} 👋</Text>
          <Text style={s.role}>{user?.role}</Text>
        </View>
      </View>
      <ScrollView refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); fetchAll() }} tintColor={colors.primary} />} showsVerticalScrollIndicator={false}>
        {stats && (
          <View style={s.statsSection}>
            <Text style={s.sectionTitle}>Ringkasan Laporan</Text>
            <View style={s.statsGrid}>
              {[
                { label: "Total",     value: stats.total,    color: colors.textPrimary,               bg: colors.surfaceAlt },
                { label: "Masuk",     value: stats.masuk,    color: colors.statusMasuk.color,    bg: colors.statusMasuk.bg },
                { label: "Pending",   value: stats.pending,  color: colors.statusPending.color,  bg: colors.statusPending.bg },
                { label: "Disetujui", value: stats.approved, color: colors.statusApproved.color, bg: colors.statusApproved.bg },
                { label: "Selesai",   value: stats.selesai,  color: colors.statusSelesai.color,  bg: colors.statusSelesai.bg },
                { label: "Ditolak",   value: stats.rejected, color: colors.statusRejected.color, bg: colors.statusRejected.bg },
              ].map(item => (
                <View key={item.label} style={[s.statBox, { backgroundColor: item.bg }]}>
                  <Text style={[s.statVal, { color: item.color }]}>{item.value ?? 0}</Text>
                  <Text style={s.statLbl}>{item.label}</Text>
                </View>
              ))}
            </View>
            <View style={s.alertRow}>
              {stats.overdue > 0 && (
                <View style={s.alertBox}>
                  <Text style={s.alertText}>⚠️ {stats.overdue} laporan overdue</Text>
                </View>
              )}
              {stats.prioritas_tinggi_aktif > 0 && (
                <View style={[s.alertBox, { backgroundColor: "#3d0f0f", borderColor: "#f8717444" }]}>
                  <Text style={[s.alertText, { color: "#f87171" }]}>🔴 {stats.prioritas_tinggi_aktif} prioritas tinggi aktif</Text>
                </View>
              )}
            </View>
            <View style={s.prioritasRow}>
              {[
                { label: "Tinggi", value: stats.prioritas_tinggi_aktif, color: "#f87171" },
                { label: "Sedang", value: stats.prioritas_sedang_aktif, color: "#fbbf24" },
                { label: "Rendah", value: stats.prioritas_rendah_aktif, color: "#34d399" },
              ].map(p => (
                <View key={p.label} style={s.prioritasItem}>
                  <Text style={[s.prioritasVal, { color: p.color }]}>{p.value ?? 0}</Text>
                  <Text style={s.prioritasLbl}>{p.label}</Text>
                </View>
              ))}
            </View>
          </View>
        )}
        <View style={s.tabsWrap}>
          {[
            { key: "masuk", label: `Masuk (${masuk.length})` },
            { key: "pending", label: `Pending (${pending.length})` },
            { key: "selesai", label: `Selesai (${selesai.length})` },
          ].map(t => (
            <TouchableOpacity key={t.key}
              style={[s.tab, activeTab === t.key && s.tabActive]}
              onPress={() => setActiveTab(t.key as any)}>
              <Text style={[s.tabText, activeTab === t.key && s.tabTextActive]}>{t.label}</Text>
            </TouchableOpacity>
          ))}
        </View>
        {listData.length === 0 ? (
          <Text style={s.empty}>Tidak ada laporan</Text>
        ) : listData.map((item: Laporan) => (
          <TouchableOpacity key={item.id} style={s.card} onPress={() => router.push(`/laporan/${item.id}`)}>
            <View style={s.cardBadges}>
              <StatusBadge status={item.status} /><View style={{ width: 6 }} />
              <PriorityBadge priority={item.priority} />
            </View>
            <Text style={s.cardTitle} numberOfLines={2}>{item.title}</Text>
            <Text style={s.cardDesc} numberOfLines={1}>{item.description}</Text>
            <Text style={s.cardMeta}>Oleh: {item.username}</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>
    </View>
  )
}

function UserDashboard() {
  const { user } = useAuth()
  const router = useRouter()
  const [laporan, setLaporan] = useState<Laporan[]>([])
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [search, setSearch] = useState("")
  const [filterStatus, setFilterStatus] = useState("semua")

  const FILTERS = [
    { label: "Semua", value: "semua" },
    { label: "Masuk", value: "masuk" },
    { label: "Pending", value: "pending" },
    { label: "Disetujui", value: "approved" },
    { label: "Selesai", value: "selesai" },
    { label: "Ditolak", value: "rejected" },
  ]

  const fetchLaporan = useCallback(async () => {
    try {
      const res = await api.get("/laporan/my")
      setLaporan(res.data)
    } catch (err) { console.log(err) }
    finally { setLoading(false); setRefreshing(false) }
  }, [])

  useEffect(() => { fetchLaporan() }, [fetchLaporan])

  const filtered = laporan.filter((l: Laporan) => {
    const matchSearch = l.title?.toLowerCase().includes(search.toLowerCase())
    const matchStatus = filterStatus === "semua" || l.status === filterStatus
    return matchSearch && matchStatus
  })

  const stats = {
    total: laporan.length,
    proses: laporan.filter((l: Laporan) => ["masuk","pending","approved"].includes(l.status)).length,
    selesai: laporan.filter((l: Laporan) => l.status === "selesai").length,
  }

  return (
    <View style={s.container}>
      <View style={s.header}>
        <View>
          <Text style={s.greeting}>Halo, {user?.username} 👋</Text>
          <Text style={s.role}>{user?.role}</Text>
        </View>
        <TouchableOpacity style={s.btnBuat} onPress={() => router.push("/laporan/buat")}>
          <Text style={s.btnBuatText}>+ Buat</Text>
        </TouchableOpacity>
      </View>
      <View style={s.statsRow}>
        {[
          { label: "Total",    value: stats.total,  color: colors.textPrimary },
          { label: "Diproses", value: stats.proses,  color: "#fbbf24" },
          { label: "Selesai",  value: stats.selesai, color: "#2dd4bf" },
        ].map(item => (
          <View key={item.label} style={s.statCard}>
            <Text style={[s.statValue, { color: item.color }]}>{item.value}</Text>
            <Text style={s.statLabel}>{item.label}</Text>
          </View>
        ))}
      </View>
      <View style={s.searchWrap}>
        <TextInput style={s.search} placeholder="Cari laporan..."
          placeholderTextColor={colors.textMuted} value={search} onChangeText={setSearch} />
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 8, gap: 8, flexDirection: "row", alignItems: "center" }}
        style={{ height: 44, marginBottom: 4 }}>
        {FILTERS.map(f => (
          <TouchableOpacity key={f.value}
            style={[s.filterChip, filterStatus === f.value && s.filterChipActive]}
            onPress={() => setFilterStatus(f.value)}>
            <Text style={[s.filterChipText, filterStatus === f.value && s.filterChipTextActive]}>
              {f.label}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>
      {loading ? (
        <ActivityIndicator color={colors.primary} style={{ marginTop: 40 }} />
      ) : (
        <FlatList data={filtered} keyExtractor={i => String(i.id)}
          renderItem={({ item }) => (
            <TouchableOpacity style={s.card} onPress={() => router.push(`/laporan/${item.id}`)}>
              <View style={s.cardBadges}>
                <StatusBadge status={item.status} /><View style={{ width: 6 }} />
                <PriorityBadge priority={item.priority} />
              </View>
              <Text style={s.cardTitle} numberOfLines={2}>{item.title}</Text>
              <Text style={s.cardDesc} numberOfLines={2}>{item.description}</Text>
              <Text style={s.cardMeta}>Oleh: {item.username}</Text>
            </TouchableOpacity>
          )}
          contentContainerStyle={{ padding: 16, paddingTop: 8 }}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); fetchLaporan() }} tintColor={colors.primary} />}
          ListEmptyComponent={<Text style={s.empty}>Belum ada laporan</Text>}
        />
      )}
    </View>
  )
}

export default function DashboardScreen() {
  const { user } = useAuth()
  const router = useRouter()
  useEffect(() => { if (!user) router.replace("/(auth)/login") }, [user])
  const isAdmin = user?.role === "admin" || user?.role === "super_admin"
  return isAdmin ? <AdminDashboard /> : <UserDashboard />
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  header: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", padding: 20, paddingBottom: 12 },
  greeting: { color: colors.textPrimary, fontSize: 18, fontWeight: "700" },
  role: { color: colors.textMuted, fontSize: 12, marginTop: 2, textTransform: "capitalize" },
  btnBuat: { backgroundColor: colors.primary, paddingHorizontal: 16, paddingVertical: 8, borderRadius: 10 },
  btnBuatText: { color: "#000000", fontWeight: "800", fontSize: 13 },
  statsRow: { flexDirection: "row", gap: 10, paddingHorizontal: 16, marginBottom: 12 },
  statCard: { flex: 1, backgroundColor: colors.surface, borderRadius: 12, padding: 12, alignItems: "center", borderWidth: 1, borderColor: colors.border },
  statValue: { fontSize: 22, fontWeight: "800" },
  statLabel: { color: colors.textMuted, fontSize: 11, marginTop: 2 },
  searchWrap: { paddingHorizontal: 16, marginBottom: 4 },
  search: { backgroundColor: colors.surface, borderRadius: 12, paddingHorizontal: 16, paddingVertical: 10, color: colors.textPrimary, fontSize: 14, borderWidth: 1, borderColor: colors.border },
  card: { backgroundColor: colors.surface, borderRadius: 14, padding: 14, marginBottom: 10, borderWidth: 1, borderColor: colors.border, marginHorizontal: 16 },
  cardBadges: { flexDirection: "row", marginBottom: 8 },
  cardTitle: { color: colors.textPrimary, fontSize: 15, fontWeight: "600", marginBottom: 4 },
  cardDesc: { color: colors.textSecondary, fontSize: 13, marginBottom: 6 },
  cardMeta: { color: colors.textMuted, fontSize: 11 },
  empty: { color: colors.textMuted, textAlign: "center", marginTop: 40, fontSize: 14, paddingHorizontal: 16 },
  filterChip: { height: 32, paddingHorizontal: 14, paddingVertical: 0, borderRadius: 16, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, justifyContent: "center" },
  filterChipActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  filterChipText: { color: colors.textMuted, fontSize: 12, fontWeight: "600" },
  filterChipTextActive: { color: "#000000", fontWeight: "700" },
  sectionTitle: { color: colors.textPrimary, fontSize: 16, fontWeight: "700", marginBottom: 12 },
  statsSection: { padding: 16 },
  statsGrid: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginBottom: 12 },
  statBox: { width: "30.5%", borderRadius: 12, padding: 12, alignItems: "center", borderWidth: 1, borderColor: colors.border },
  statVal: { fontSize: 24, fontWeight: "800" },
  statLbl: { color: colors.textSecondary, fontSize: 10, marginTop: 2 },
  alertRow: { gap: 8, marginBottom: 12 },
  alertBox: { flexDirection: "row", alignItems: "center", gap: 8, backgroundColor: "#3d2e00", borderRadius: 10, padding: 10, borderWidth: 1, borderColor: "#fbbf2444" },
  alertText: { color: "#fbbf24", fontSize: 13, fontWeight: "600" },
  prioritasRow: { flexDirection: "row", gap: 8 },
  prioritasItem: { flex: 1, backgroundColor: colors.surfaceAlt, borderRadius: 12, padding: 10, alignItems: "center", borderWidth: 1, borderColor: colors.border },
  prioritasVal: { fontSize: 20, fontWeight: "800" },
  prioritasLbl: { color: colors.textMuted, fontSize: 11, marginTop: 2 },
  tabsWrap: { flexDirection: "row", paddingHorizontal: 16, marginBottom: 8, gap: 8 },
  tab: { flex: 1, paddingVertical: 8, alignItems: "center", borderRadius: 10, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
  tabActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  tabText: { color: colors.textMuted, fontSize: 12, fontWeight: "600" },
  tabTextActive: { color: "#000000", fontWeight: "700" },
})
