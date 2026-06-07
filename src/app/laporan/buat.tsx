import { useState, useEffect } from "react"
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet,
  ScrollView, ActivityIndicator, Alert, KeyboardAvoidingView, Platform, Image
} from "react-native"
import { useRouter } from "expo-router"
import * as ImagePicker from "expo-image-picker"
import api from "../../api/axios"
import MapPicker from "../../components/MapPicker"
import { colors } from "../../theme"

interface Category { id: number; name: string }
const PRIORITIES = ["rendah", "sedang", "tinggi"]
const PRIORITY_LABELS: Record<string, string> = {
  rendah: "Rendah (72 jam)",
  sedang: "Sedang (48 jam)",
  tinggi: "Tinggi (24 jam)",
}

export default function BuatLaporanScreen() {
  const router = useRouter()
  const [form, setForm] = useState({ title: "", description: "", category_id: "", priority: "rendah", alamat: "" })
  const [categories, setCategories] = useState<Category[]>([])
  const [loading, setLoading] = useState(false)
  const [image, setImage] = useState<any>(null)
  const [location, setLocation] = useState<{ lat: number; lng: number } | null>(null)
  const [showMap, setShowMap] = useState(false)

  useEffect(() => {
    api.get("/categories").then((r: { data: Category[] }) => setCategories(r.data)).catch(() => {})
  }, [])

  const handlePickImage = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync()
    if (status !== "granted") { Alert.alert("Izin Diperlukan", "Izinkan akses galeri."); return }
    const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ["images"], allowsEditing: true, quality: 0.8 })
    if (!result.canceled) setImage(result.assets[0])
  }

  const handleCamera = async () => {
    const { status } = await ImagePicker.requestCameraPermissionsAsync()
    if (status !== "granted") { Alert.alert("Izin Diperlukan", "Izinkan akses kamera."); return }
    const result = await ImagePicker.launchCameraAsync({ allowsEditing: true, quality: 0.8 })
    if (!result.canceled) setImage(result.assets[0])
  }

  const handleSubmit = async () => {
    if (!form.title || !form.description || !form.category_id) {
      Alert.alert("Error", "Judul, deskripsi, dan kategori wajib diisi"); return
    }
    setLoading(true)
    try {
      const fd = new FormData()
      fd.append("title", form.title)
      fd.append("description", form.description)
      fd.append("category_id", form.category_id)
      fd.append("priority", form.priority)
      fd.append("alamat", form.alamat)
      if (image) fd.append("image", { uri: image.uri, name: "foto.jpg", type: "image/jpeg" } as any)
      if (location) { fd.append("latitude", String(location.lat)); fd.append("longitude", String(location.lng)) }
      await api.post("/laporan", fd, { headers: { "Content-Type": "multipart/form-data" } })
      Alert.alert("Berhasil", "Laporan berhasil dikirim!", [
        { text: "OK", onPress: () => { if (router.canGoBack()) router.back(); else router.replace("/(tabs)") } }
      ])
    } catch (err: any) {
      Alert.alert("Gagal", err.response?.data?.message || "Gagal membuat laporan")
    } finally { setLoading(false) }
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: colors.bg }} behavior={Platform.OS === "ios" ? "padding" : undefined} keyboardVerticalOffset={Platform.OS === "ios" ? 0 : 0}>
      <ScrollView contentContainerStyle={s.scroll} keyboardShouldPersistTaps="handled">
        <Text style={s.pageTitle}>Buat Laporan Baru</Text>

        <View style={s.field}>
          <Text style={s.label}>Judul Laporan</Text>
          <TextInput style={s.input} placeholder="Judul yang jelas dan singkat"
            placeholderTextColor={colors.textMuted} value={form.title}
            onChangeText={v => setForm({ ...form, title: v })} />
        </View>

        <View style={s.field}>
          <Text style={s.label}>Kategori</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            <View style={s.chipRow}>
              {categories.map(c => (
                <TouchableOpacity key={c.id}
                  style={[s.chip, form.category_id === String(c.id) && s.chipActive]}
                  onPress={() => setForm({ ...form, category_id: String(c.id) })}>
                  <Text style={[s.chipText, form.category_id === String(c.id) && s.chipTextActive]}>{c.name}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </ScrollView>
        </View>

        <View style={s.field}>
          <Text style={s.label}>Skala Prioritas</Text>
          <View style={s.chipRow}>
            {PRIORITIES.map(p => (
              <TouchableOpacity key={p}
                style={[s.chip, form.priority === p && s.chipActive]}
                onPress={() => setForm({ ...form, priority: p })}>
                <Text style={[s.chipText, form.priority === p && s.chipTextActive]}>{PRIORITY_LABELS[p]}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        <View style={s.field}>
          <Text style={s.label}>Deskripsi</Text>
          <TextInput style={[s.input, { height: 120 }]}
            placeholder="Jelaskan pengaduan secara detail..."
            placeholderTextColor={colors.textMuted} value={form.description}
            onChangeText={v => setForm({ ...form, description: v })}
            multiline numberOfLines={5} textAlignVertical="top" />
        </View>

        <View style={s.field}>
          <Text style={s.label}>Lokasi (opsional)</Text>
          <TouchableOpacity style={[s.chip, { marginBottom: 10, alignSelf: "flex-start" }]}
            onPress={() => setShowMap(!showMap)}>
            <Text style={s.chipText}>{showMap ? "🗺 Sembunyikan Peta" : "🗺 Buka Peta"}</Text>
          </TouchableOpacity>
          {showMap && (
            <MapPicker lat={location?.lat} lng={location?.lng}
              onSelect={(lat, lng, alamat) => { setLocation({ lat, lng }); if (alamat) setForm(f => ({ ...f, alamat })) }} />
          )}
          {location && <Text style={s.coordText}>📍 {location.lat.toFixed(6)}, {location.lng.toFixed(6)}</Text>}
        </View>

        <View style={s.field}>
          <Text style={s.label}>Alamat Lokasi (opsional)</Text>
          <TextInput style={s.input} placeholder="Contoh: Jl. Merdeka No.1, Jakarta"
            placeholderTextColor={colors.textMuted} value={form.alamat}
            onChangeText={v => setForm({ ...form, alamat: v })} />
        </View>

        <View style={s.field}>
          <Text style={s.label}>Foto Bukti (opsional)</Text>
          {image ? (
            <View>
              <Image source={{ uri: image.uri }} style={s.previewImg} resizeMode="cover" />
              <TouchableOpacity style={s.removeBtn} onPress={() => setImage(null)}>
                <Text style={{ color: colors.danger, fontSize: 13, fontWeight: "600" }}>✕ Hapus Foto</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <TouchableOpacity style={s.uploadBtn}
              onPress={() => Alert.alert("Foto Bukti", "Pilih sumber foto", [
                { text: "Kamera", onPress: handleCamera },
                { text: "Galeri", onPress: handlePickImage },
                { text: "Batal", style: "cancel" },
              ])}>
              <Text style={s.uploadIcon}>📷</Text>
              <Text style={s.uploadText}>Kamera atau Galeri</Text>
            </TouchableOpacity>
          )}
        </View>

        <View style={s.btnRow}>
          <TouchableOpacity style={s.btnCancel}
            onPress={() => { if (router.canGoBack()) router.back(); else router.replace("/(tabs)") }}>
            <Text style={s.btnCancelText}>Batal</Text>
          </TouchableOpacity>
          <TouchableOpacity style={[s.btnSubmit, loading && { opacity: 0.5 }]}
            onPress={handleSubmit} disabled={loading}>
            {loading ? <ActivityIndicator color="#000" /> : <Text style={s.btnSubmitText}>Kirim Laporan</Text>}
          </TouchableOpacity>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  )
}

const s = StyleSheet.create({
  scroll: { padding: 20 },
  pageTitle: { color: colors.textPrimary, fontSize: 22, fontWeight: "800", marginBottom: 20 },
  field: { marginBottom: 18 },
  label: { color: colors.textLabel, fontSize: 13, marginBottom: 8 },
  input: { backgroundColor: colors.inputBg, borderRadius: 12, paddingHorizontal: 16, paddingVertical: 12, color: colors.textPrimary, fontSize: 14, borderWidth: 1, borderColor: colors.inputBorder },
  chipRow: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  chip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
  chipActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  chipText: { color: colors.textSecondary, fontSize: 13 },
  chipTextActive: { color: "#000000", fontWeight: "700", fontSize: 13 },
  coordText: { color: "#34d399", fontSize: 11, marginTop: 6 },
  previewImg: { width: "100%", height: 180, borderRadius: 12, marginBottom: 8 },
  removeBtn: { alignItems: "center", paddingVertical: 8, backgroundColor: colors.dangerBg, borderRadius: 10 },
  uploadBtn: { backgroundColor: colors.surface, borderRadius: 12, paddingVertical: 24, alignItems: "center", borderWidth: 1, borderColor: colors.border, borderStyle: "dashed" },
  uploadIcon: { fontSize: 28, marginBottom: 6 },
  uploadText: { color: colors.textMuted, fontSize: 13 },
  btnRow: { flexDirection: "row", gap: 12, marginTop: 8 },
  btnCancel: { flex: 1, borderWidth: 1, borderColor: colors.border, borderRadius: 12, paddingVertical: 14, alignItems: "center" },
  btnCancelText: { color: colors.textSecondary, fontWeight: "600" },
  btnSubmit: { flex: 2, backgroundColor: colors.primary, borderRadius: 12, paddingVertical: 14, alignItems: "center" },
  btnSubmitText: { color: "#000000", fontWeight: "800", fontSize: 15 },
})
