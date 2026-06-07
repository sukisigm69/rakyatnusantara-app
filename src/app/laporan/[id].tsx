import { useState, useEffect } from "react"
import {
  View, Text, ScrollView, StyleSheet, TextInput,
  TouchableOpacity, ActivityIndicator, Alert, Image, KeyboardAvoidingView, Platform
} from "react-native"
import { useLocalSearchParams, useRouter } from "expo-router"
import api from "../../api/axios"
import { useAuth } from "../../context/AuthContext"
import StatusBadge from "../../components/StatusBadge"
import PriorityBadge from "../../components/PriorityBadge"
import { UPLOADS_URL } from "../../config"
import { colors } from "../../theme"

const STATUS_FLOW = [
  { value: "masuk",    label: "Masuk",     color: "#60a5fa", bg: "#1e3a5f" },
  { value: "pending",  label: "Pending",   color: "#fbbf24", bg: "#3d2e00" },
  { value: "approved", label: "Disetujui", color: "#34d399", bg: "#0d3320" },
  { value: "rejected", label: "Ditolak",   color: "#f87171", bg: "#3d0f0f" },
]

export default function DetailLaporanScreen() {
  const { id } = useLocalSearchParams<{ id: string }>()
  const { user } = useAuth()
  const router = useRouter()
  const [laporan, setLaporan] = useState<any>(null)
  const [comments, setComments] = useState<any[]>([])
  const [comment, setComment] = useState("")
  const [loading, setLoading] = useState(true)
  const [sending, setSending] = useState(false)
  const [marking, setMarking] = useState(false)
  const [updatingStatus, setUpdatingStatus] = useState(false)
  const [deleting, setDeleting] = useState(false)

  const fetchData = async () => {
    try {
      const [l, c] = await Promise.all([api.get(`/laporan/${id}`), api.get(`/comments/${id}`)])
      setLaporan(l.data); setComments(c.data)
    } catch (err) { console.log(err) }
    finally { setLoading(false) }
  }

  useEffect(() => { fetchData() }, [id])

  const handleComment = async () => {
    if (!comment.trim()) return
    setSending(true)
    try {
      await api.post("/comments", { laporan_id: id, comment })
      setComment(""); fetchData()
    } catch { Alert.alert("Gagal", "Gagal kirim komentar") }
    finally { setSending(false) }
  }

  const handleSelesai = () => {
    Alert.alert("Tandai Selesai?", "Apakah masalah sudah benar-benar diselesaikan?", [
      { text: "Belum", style: "cancel" },
      { text: "Ya, Selesai", onPress: async () => {
        setMarking(true)
        try {
          await api.patch(`/laporan/${id}/confirm`)
          Alert.alert("Berhasil", "Laporan ditandai selesai!"); fetchData()
        } catch (err: any) {
          Alert.alert("Gagal", err.response?.data?.message || "Gagal")
        } finally { setMarking(false) }
      }}
    ])
  }

  const handleUpdateStatus = (newStatus: string, label: string) => {
    Alert.alert(`Ubah ke "${label}"?`, "", [
      { text: "Batal", style: "cancel" },
      { text: "Ya", onPress: async () => {
        setUpdatingStatus(true)
        try { await api.patch(`/laporan/${id}/status`, { status: newStatus }); fetchData() }
        catch (err: any) { Alert.alert("Gagal", err.response?.data?.message || "Gagal ubah status") }
        finally { setUpdatingStatus(false) }
      }}
    ])
  }

  const handleDelete = () => {
    Alert.alert("Hapus Laporan?", "Laporan yang dihapus tidak bisa dikembalikan.", [
      { text: "Batal", style: "cancel" },
      { text: "Hapus", style: "destructive", onPress: async () => {
        setDeleting(true)
        try {
          await api.delete(`/laporan/${id}`)
          Alert.alert("Berhasil", "Laporan berhasil dihapus.", [
            { text: "OK", onPress: () => { if (router.canGoBack()) router.back(); else router.replace("/(tabs)") } }
          ])
        } catch (err: any) {
          Alert.alert("Gagal", err.response?.data?.message || "Gagal menghapus")
          setDeleting(false)
        }
      }}
    ])
  }

  if (loading) return (
    <View style={{ flex: 1, backgroundColor: colors.bg, justifyContent: "center" }}>
      <ActivityIndicator color={colors.primary} />
    </View>
  )

  const isAdmin = user?.role === "admin" || user?.role === "super_admin"
  const isOwner = user?.id === laporan?.user_id
  const canSelesai = isOwner && ["pending", "approved"].includes(laporan?.status)
  const canEdit = isOwner && laporan?.status === "masuk"
  const canDelete = (isOwner && laporan?.status === "masuk") || isAdmin

  return (
    <KeyboardAvoidingView style={{ flex: 1 }}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
      keyboardVerticalOffset={Platform.OS === "ios" ? 90 : 0}>
    <ScrollView style={st.container} contentContainerStyle={{ padding: 16 }}>
      <View style={st.card}>
        <View style={st.badges}>
          <StatusBadge status={laporan.status} /><View style={{ width: 6 }} />
          <PriorityBadge priority={laporan.priority} />
        </View>
        <Text style={st.title}>{laporan.title}</Text>
        <Text style={st.meta}>Oleh: {laporan.username}</Text>
        {laporan.category_name && <Text style={st.category}>🏷️ {laporan.category_name}</Text>}
        {laporan.image && <Image source={{ uri: `${UPLOADS_URL}/${laporan.image}` }} style={st.image} resizeMode="cover" />}
        <Text style={st.desc}>{laporan.description}</Text>

        {canEdit && (
          <TouchableOpacity style={st.editBtn} onPress={() => router.push(`/laporan/edit/${id}`)}>
            <Text style={st.editBtnText}>✏️ Edit Laporan</Text>
          </TouchableOpacity>
        )}
        {canSelesai && (
          <TouchableOpacity style={[st.btnSelesai, marking && { opacity: 0.5 }]} onPress={handleSelesai} disabled={marking}>
            <Text style={st.btnSelesaiText}>{marking ? "Memproses..." : "✓ Tandai Sudah Selesai"}</Text>
          </TouchableOpacity>
        )}
        {laporan.status === "selesai" && (
          <View style={st.selesaiBanner}>
            <Text style={st.selesaiText}>✅ Laporan telah selesai dikonfirmasi</Text>
          </View>
        )}
        {canDelete && laporan.status !== "selesai" && (
          <TouchableOpacity style={[st.btnDelete, deleting && { opacity: 0.5 }]} onPress={handleDelete} disabled={deleting}>
            <Text style={st.btnDeleteText}>{deleting ? "Menghapus..." : "🗑️ Hapus Laporan"}</Text>
          </TouchableOpacity>
        )}
      </View>

      {isAdmin && laporan.status !== "selesai" && (
        <View style={st.card}>
          <Text style={st.sectionTitle}>Update Status</Text>
          {updatingStatus && <ActivityIndicator color={colors.primary} style={{ marginBottom: 8 }} />}
          <View style={st.statusBtns}>
            {STATUS_FLOW.filter(s => s.value !== laporan.status && s.value !== "selesai").map(s => (
              <TouchableOpacity key={s.value}
                style={[st.statusBtn, { backgroundColor: s.bg, borderColor: s.color + "55" }]}
                onPress={() => handleUpdateStatus(s.value, s.label)} disabled={updatingStatus}>
                <Text style={[st.statusBtnText, { color: s.color }]}>{s.label}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>
      )}

      {(laporan.alamat || laporan.latitude) ? (
        <View style={st.card}>
          <Text style={st.locationTitle}>📍 Lokasi Kejadian</Text>
          {laporan.alamat && <Text style={st.locationAddr}>{laporan.alamat}</Text>}
          {laporan.latitude && laporan.longitude && (
            <Text style={st.locationCoord}>{parseFloat(laporan.latitude).toFixed(6)}, {parseFloat(laporan.longitude).toFixed(6)}</Text>
          )}
        </View>
      ) : (
        <View style={st.card}>
          <Text style={st.locationTitle}>📍 Lokasi Kejadian</Text>
          <Text style={st.locationEmpty}>Tidak ada informasi lokasi</Text>
        </View>
      )}

      <View style={st.card}>
        <Text style={st.sectionTitle}>Komentar ({comments.length})</Text>
        <View style={st.commentInput}>
          <TextInput style={st.inputComment} placeholder="Tulis komentar..."
            placeholderTextColor={colors.textMuted} value={comment} onChangeText={setComment} multiline />
          <TouchableOpacity style={[st.sendBtn, (!comment.trim() || sending) && { opacity: 0.4 }]}
            onPress={handleComment} disabled={!comment.trim() || sending}>
            <Text style={st.sendBtnText}>{sending ? "..." : "Kirim"}</Text>
          </TouchableOpacity>
        </View>
        {comments.length === 0 ? (
          <Text style={st.empty}>Belum ada komentar</Text>
        ) : comments.map((c: any) => (
          <View key={c.id} style={st.commentItem}>
            <View style={st.avatar}>
              <Text style={st.avatarText}>{c.username?.[0]?.toUpperCase()}</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={st.commentUser}>{c.username}</Text>
              <Text style={st.commentText}>{c.comment}</Text>
            </View>
            {(user?.id === c.user_id || isAdmin) && (
              <TouchableOpacity onPress={() => Alert.alert("Hapus Komentar?", "", [
                { text: "Batal", style: "cancel" },
                { text: "Hapus", style: "destructive", onPress: async () => {
                  try { await api.delete(`/comments/${c.id}`); fetchData() }
                  catch { Alert.alert("Gagal", "Gagal hapus komentar") }
                }}
              ])} style={st.deleteCommentBtn}>
                <Text style={st.deleteCommentText}>✕</Text>
              </TouchableOpacity>
            )}
          </View>
        ))}
      </View>
    </ScrollView>
    </KeyboardAvoidingView>
  )
}

const st = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  card: { backgroundColor: colors.surface, borderRadius: 16, padding: 16, marginBottom: 12, borderWidth: 1, borderColor: colors.border },
  badges: { flexDirection: "row", marginBottom: 10 },
  title: { color: colors.textPrimary, fontSize: 20, fontWeight: "700", marginBottom: 4 },
  meta: { color: colors.textMuted, fontSize: 12, marginBottom: 4 },
  category: { color: colors.textSecondary, fontSize: 12, marginBottom: 12 },
  image: { width: "100%", height: 200, borderRadius: 12, marginBottom: 12 },
  desc: { color: colors.textLabel, fontSize: 14, lineHeight: 22 },
  editBtn: { backgroundColor: colors.primaryBg, borderWidth: 1, borderColor: colors.primaryBorder, borderRadius: 10, paddingVertical: 10, alignItems: "center", marginTop: 14 },
  editBtnText: { color: colors.primary, fontWeight: "700", fontSize: 13 },
  btnSelesai: { backgroundColor: "#0d9488", borderRadius: 12, paddingVertical: 12, alignItems: "center", marginTop: 12 },
  btnSelesaiText: { color: "#ffffff", fontWeight: "700", fontSize: 14 },
  btnDelete: { backgroundColor: colors.dangerBg, borderWidth: 1, borderColor: colors.dangerBorder, borderRadius: 10, paddingVertical: 10, alignItems: "center", marginTop: 10 },
  btnDeleteText: { color: colors.danger, fontWeight: "600", fontSize: 13 },
  selesaiBanner: { backgroundColor: "#0d3333", borderRadius: 10, padding: 12, marginTop: 12 },
  selesaiText: { color: "#2dd4bf", fontSize: 13, textAlign: "center" },
  sectionTitle: { color: colors.textPrimary, fontSize: 15, fontWeight: "700", marginBottom: 12 },
  statusBtns: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  statusBtn: { paddingHorizontal: 16, paddingVertical: 8, borderRadius: 20, borderWidth: 1 },
  statusBtnText: { fontSize: 13, fontWeight: "600" },
  locationTitle: { color: colors.textSecondary, fontSize: 12, fontWeight: "600", marginBottom: 8 },
  locationAddr: { color: colors.textPrimary, fontSize: 13, marginBottom: 4 },
  locationCoord: { color: "#34d399", fontSize: 12, marginTop: 2 },
  locationEmpty: { color: colors.textMuted, fontSize: 13, fontStyle: "italic" },
  commentInput: { flexDirection: "row", gap: 8, marginBottom: 16, alignItems: "flex-end" },
  inputComment: { flex: 1, backgroundColor: colors.inputBg, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 10, color: colors.textPrimary, fontSize: 13, borderWidth: 1, borderColor: colors.inputBorder },
  sendBtn: { backgroundColor: colors.primary, borderRadius: 10, paddingHorizontal: 14, paddingVertical: 10 },
  sendBtnText: { color: "#000000", fontWeight: "800", fontSize: 13 },
  empty: { color: colors.textMuted, textAlign: "center", paddingVertical: 20, fontSize: 13 },
  commentItem: { flexDirection: "row", gap: 10, marginBottom: 14 },
  avatar: { width: 32, height: 32, borderRadius: 16, backgroundColor: colors.primaryBg, borderWidth: 1, borderColor: colors.primaryBorder, alignItems: "center", justifyContent: "center" },
  avatarText: { color: colors.primary, fontWeight: "700", fontSize: 13 },
  commentUser: { color: colors.textPrimary, fontSize: 13, fontWeight: "600", marginBottom: 2 },
  commentText: { color: colors.textSecondary, fontSize: 13 },
  deleteCommentBtn: { padding: 6, marginLeft: 4 },
  deleteCommentText: { color: colors.danger, fontSize: 14, fontWeight: "700" },
})
