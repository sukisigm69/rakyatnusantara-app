import { useState, useEffect } from "react"
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet,
  ScrollView, ActivityIndicator, Alert, KeyboardAvoidingView, Platform, Image
} from "react-native"
import { useRouter, useLocalSearchParams } from "expo-router"
import * as ImagePicker from "expo-image-picker"
import api from "../../../api/axios"
import { useAuth } from "../../../context/AuthContext"
import MapPicker from "../../../components/MapPicker"
import { UPLOADS_URL } from "../../../config"
import { colors } from "../../../theme"

interface Category { id: number; name: string }
const PRIORITIES = ["rendah", "sedang", "tinggi"]

export default function EditLaporanScreen() {
  const router = useRouter()
  const { id } = useLocalSearchParams<{ id: string }>()
  const { user } = useAuth()
  const [form, setForm] = useState({ title: "", description: "", category_id: "", priority: "rendah", alamat: "" })
  const [categories, setCategories] = useState<Category[]>([])
  const [loading, setLoading] = useState(false)
  const [fetching, setFetching] = useState(true)
  const [image, setImage] = useState<any>(null)
  const [existingImage, setExistingImage] = useState<string | null>(null)
  const [location, setLocation] = useState<{ lat: number; lng: number } | null>(null)
  const [showMap, setShowMap] = useState(false)

  useEffect(() => {
    Promise.all([api.get(`/laporan/${id}`), api.get("/categories")])
      .then(([l, c]) => {
        const lap = l.data
        if (lap.user_id !== user?.id) { Alert.alert("Akses Ditolak", "Kamu tidak berhak mengedit laporan ini."); router.back(); return }
        if (lap.status !== "masuk") { Alert.alert("Tidak Bisa Diedit", "Laporan yang sudah diproses tidak bisa diedit."); router.back(); return }
        setForm({ title: lap.title || "", description: lap.description || "", category_id: String(lap.category_id || ""), priority: lap.priority || "rendah", alamat: lap.alamat || "" })
        setExistingImage(lap.image || null)
        if (lap.latitude && lap.longitude) { setLocation({ lat: parseFloat(lap.latitude), lng: parseFloat(lap.longitude) }); setShowMap(true) }
        setCategories(c.data)
      })
      .catch(() => { Alert.alert("Error", "Gagal memuat laporan"); router.back() })
      .finally(() => setFetching(false))
  }, [id])

  const handlePhotoOptions = () => {
    Alert.alert("Foto Bukti", "Pilih sumber foto", [
      { text: "Kamera", onPress: async () => {
        const { status } = await ImagePicker.requestCameraPermissionsAsync()
        if (status !== "granted") return
        const r = await ImagePicker.launchCameraAsync({ allowsEditing: true, quality: 0.8 })
        if (!r.canceled) setImage(r.assets[0])
      }},
      { text: "Galeri", onPress: async () => {
        const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync()
        if (status !== "granted") return
        const r = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ["images"], allowsEditing: true, quality: 0.8 })
        if (!r.canceled) setImage(r.assets[0])
      }},
      { text: "Batal", style: "cancel" },
    ])
  }

  const handleSubmit = async () => {
    if (!form.title || !form.description || !form.category_id) { Alert.alert("Error", "Judul, deskripsi, dan kategori wajib diisi"); return }
    setLoading(true)
    try {
      const fd = new FormData()
      fd.append("title", form.title); fd.append("description", form.description)
      fd.append("category_id", form.category_id); fd.append("priority", form.priority)
      fd.append("alamat", form.alamat)
      if (image) fd.append("image", { uri: image.uri, name: "foto.jpg", type: "image/jpeg" } as any)
      if (location) { fd.append("latitude", String(location.lat)); fd.append("longitude", String(location.lng)) }
      await api.put(`/laporan/${id}`, fd, { headers: { "Content-Type": "multipart/form-data" } })
      Alert.alert("Berhasil", "Laporan berhasil diupdate!", [
        { text: "OK", onPress: () => { if (router.canGoBack()) router.back(); else router.replace("/(tabs)") } }
      ])
    } catch (err: any) {
      Alert.alert("Gagal", err.response?.data?.message || "Gagal update laporan")
    } finally { setLoading(false) }
  }

  if (fetching) return (
    <View style={{ flex: 1, backgroundColor: colors.bg, justifyContent: "center" }}>
      <ActivityIndicator color={colors.primary} />
    </View>
  )

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: colors.bg }} behavior={Platform.OS === "ios" ? "padding" : undefined} keyboardVerticalOffset={Platform.OS === "ios" ? 0 : 0}>
      <ScrollView contentContainerStyle={s.scroll} keyboardShouldPersistTaps="handled">
        <View style={s.infoBanner}>
          <Text style={s.infoText}>ℹ️ Laporan hanya bisa diedit saat status Masuk</Text>
        </View>

        <View style={s.field}>
          <Text style={s.label}>Judul Laporan</Text>
          <TextInput style={s.input} value={form.title} onChangeText={v => setForm({ ...form, title: v })} placeholderTextColor={colors.textMuted} />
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
                <Text style={[s.chipText, form.priority === p && s.chipTextActive]}>{p.charAt(0).toUpperCase() + p.slice(1)}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        <View style={s.field}>
          <Text style={s.label}>Deskripsi</Text>
          <TextInput style={[s.input, { height: 120 }]} value={form.description}
            onChangeText={v => setForm({ ...form, description: v })}
            multiline numberOfLines={5} textAlignVertical="top" placeholderTextColor={colors.textMuted} />
        </View>

        <View style={s.field}>
          <Text style={s.label}>Lokasi</Text>
          <TouchableOpacity style={[s.chip, { marginBottom: 10, alignSelf: "flex-start" }]} onPress={() => setShowMap(!showMap)}>
            <Text style={s.chipText}>{showMap ? "🗺 Sembunyikan Peta" : "🗺 Buka Peta"}</Text>
          </TouchableOpacity>
          {showMap && <MapPicker lat={location?.lat} lng={location?.lng}
            onSelect={(lat, lng, alamat) => { setLocation({ lat, lng }); if (alamat) setForm(f => ({ ...f, alamat })) }} />}
          {location && <Text style={{ color: "#34d399", fontSize: 11, marginTop: 6 }}>📍 {location.lat.toFixed(6)}, {location.lng.toFixed(6)}</Text>}
        </View>

        <View style={s.field}>
          <Text style={s.label}>Alamat Lokasi</Text>
          <TextInput style={s.input} placeholder="Alamat lokasi kejadian"
            placeholderTextColor={colors.textMuted} value={form.alamat} onChangeText={v => setForm({ ...form, alamat: v })} />
        </View>

        <View style={s.field}>
          <Text style={s.label}>Foto Bukti</Text>
          {image ? (
            <View>
              <Image source={{ uri: image.uri }} style={s.previewImg} resizeMode="cover" />
              <TouchableOpacity style={s.removeBtn} onPress={() => setImage(null)}>
                <Text style={{ color: colors.danger, fontSize: 13, fontWeight: "600" }}>✕ Hapus Foto Baru</Text>
              </TouchableOpacity>
            </View>
          ) : existingImage ? (
            <View>
              <Image source={{ uri: `${UPLOADS_URL}/${existingImage}` }} style={[s.previewImg, { opacity: 0.7 }]} resizeMode="cover" />
              <Text style={{ color: colors.textMuted, fontSize: 11, marginBottom: 6 }}>Foto saat ini</Text>
              <TouchableOpacity style={s.uploadBtn} onPress={handlePhotoOptions}>
                <Text style={s.uploadText}>📷 Ganti Foto</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <TouchableOpacity style={s.uploadBtn} onPress={handlePhotoOptions}>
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
          <TouchableOpacity style={[s.btnSubmit, loading && { opacity: 0.5 }]} onPress={handleSubmit} disabled={loading}>
            {loading ? <ActivityIndicator color="#000" /> : <Text style={s.btnSubmitText}>Simpan</Text>}
          </TouchableOpacity>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  )
}

const s = StyleSheet.create({
  scroll: { padding: 20 },
  infoBanner: { backgroundColor: colors.primaryBg, borderWidth: 1, borderColor: colors.primaryBorder, borderRadius: 10, padding: 12, marginBottom: 16 },
  infoText: { color: colors.primary, fontSize: 12, textAlign: "center" },
  field: { marginBottom: 18 },
  label: { color: colors.textLabel, fontSize: 13, marginBottom: 8 },
  input: { backgroundColor: colors.inputBg, borderRadius: 12, paddingHorizontal: 16, paddingVertical: 12, color: colors.textPrimary, fontSize: 14, borderWidth: 1, borderColor: colors.inputBorder },
  chipRow: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  chip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
  chipActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  chipText: { color: colors.textSecondary, fontSize: 13 },
  chipTextActive: { color: "#000000", fontWeight: "700", fontSize: 13 },
  previewImg: { width: "100%", height: 180, borderRadius: 12, marginBottom: 8 },
  removeBtn: { alignItems: "center", paddingVertical: 8, backgroundColor: colors.dangerBg, borderRadius: 10, marginBottom: 8 },
  uploadBtn: { backgroundColor: colors.surface, borderRadius: 12, paddingVertical: 20, alignItems: "center", borderWidth: 1, borderColor: colors.border },
  uploadIcon: { fontSize: 28, marginBottom: 6 },
  uploadText: { color: colors.textMuted, fontSize: 13 },
  btnRow: { flexDirection: "row", gap: 12, marginTop: 8 },
  btnCancel: { flex: 1, borderWidth: 1, borderColor: colors.border, borderRadius: 12, paddingVertical: 14, alignItems: "center" },
  btnCancelText: { color: colors.textSecondary, fontWeight: "600" },
  btnSubmit: { flex: 2, backgroundColor: colors.primary, borderRadius: 12, paddingVertical: 14, alignItems: "center" },
  btnSubmitText: { color: "#000000", fontWeight: "800", fontSize: 15 },
})
