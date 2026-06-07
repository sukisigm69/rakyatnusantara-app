import { useState } from "react"
import {
  View, Text, StyleSheet, TouchableOpacity, Alert, ScrollView,
  Image, ActivityIndicator, Modal, TextInput
} from "react-native"
import { useRouter } from "expo-router"
import * as ImagePicker from "expo-image-picker"
import { useAuth } from "../../context/AuthContext"
import api from "../../api/axios"
import { UPLOADS_URL } from "../../config"
import { colors } from "../../theme"

export default function ProfileScreen() {
  const { user, logout, login } = useAuth()
  const router = useRouter()
  const [uploadingPhoto, setUploadingPhoto] = useState(false)
  const [showResetModal, setShowResetModal] = useState(false)
  const [resetForm, setResetForm] = useState({ newPassword: "", confirm: "" })
  const [resetting, setResetting] = useState(false)
  const [showPass, setShowPass] = useState(false)

  const handleLogout = () => {
    Alert.alert("Keluar", "Yakin ingin keluar?", [
      { text: "Batal", style: "cancel" },
      { text: "Ya, Keluar", style: "destructive", onPress: async () => {
        try { await api.post("/auth/logout") } catch {}
        await logout()
        router.replace("/(auth)/login")
      }}
    ])
  }

  const handleChangePhoto = () => {
    Alert.alert("Ganti Foto Profil", "Pilih sumber foto", [
      { text: "Kamera", onPress: () => pickPhoto("camera") },
      { text: "Galeri", onPress: () => pickPhoto("gallery") },
      { text: "Batal", style: "cancel" },
    ])
  }

  const pickPhoto = async (source: "camera" | "gallery") => {
    let result: ImagePicker.ImagePickerResult
    if (source === "camera") {
      const { status } = await ImagePicker.requestCameraPermissionsAsync()
      if (status !== "granted") { Alert.alert("Izin Diperlukan", "Izinkan akses kamera."); return }
      result = await ImagePicker.launchCameraAsync({ allowsEditing: true, quality: 0.8, aspect: [1, 1] })
    } else {
      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync()
      if (status !== "granted") { Alert.alert("Izin Diperlukan", "Izinkan akses galeri."); return }
      result = await ImagePicker.launchImageLibraryAsync({ allowsEditing: true, quality: 0.8, aspect: [1, 1], mediaTypes: ["images"] })
    }
    if (result.canceled) return
    setUploadingPhoto(true)
    try {
      const photo = result.assets[0]
      const fd = new FormData()
      fd.append("photo", { uri: photo.uri, name: "photo.jpg", type: "image/jpeg" } as any)
      const res = await api.post(`/users/${user?.id}/photo`, fd, { headers: { "Content-Type": "multipart/form-data" } })
      if (res.data?.token) await login(res.data.token)
      Alert.alert("Berhasil", "Foto profil berhasil diubah!")
    } catch (err: any) {
      Alert.alert("Gagal", err.response?.data?.message || "Gagal upload foto")
    } finally { setUploadingPhoto(false) }
  }

  const handleResetPassword = async () => {
    if (!resetForm.newPassword) { Alert.alert("Error", "Password baru wajib diisi"); return }
    if (resetForm.newPassword.length < 4) { Alert.alert("Error", "Password minimal 4 karakter"); return }
    if (resetForm.newPassword !== resetForm.confirm) { Alert.alert("Error", "Konfirmasi password tidak cocok"); return }
    setResetting(true)
    try {
      await api.post("/auth/reset-password", { username: user?.username, newPassword: resetForm.newPassword })
      setShowResetModal(false)
      setResetForm({ newPassword: "", confirm: "" })
      Alert.alert("Berhasil", "Password berhasil diubah! Silakan login ulang.", [
        { text: "OK", onPress: async () => { await logout(); router.replace("/(auth)/login") } }
      ])
    } catch (err: any) {
      Alert.alert("Gagal", err.response?.data?.message || "Gagal reset password")
    } finally { setResetting(false) }
  }

  const photoUri = user?.photo ? `${UPLOADS_URL}/${user.photo}` : null

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ padding: 20 }}>
      <View style={styles.profileCard}>
        <TouchableOpacity onPress={handleChangePhoto} disabled={uploadingPhoto} style={styles.avatarWrap}>
          {photoUri ? (
            <Image source={{ uri: photoUri }} style={styles.avatarImg} />
          ) : (
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>{user?.username?.[0]?.toUpperCase()}</Text>
            </View>
          )}
          <View style={styles.avatarOverlay}>
            {uploadingPhoto ? <ActivityIndicator color="#000" size="small" /> : <Text style={{ fontSize: 14 }}>📷</Text>}
          </View>
        </TouchableOpacity>
        <Text style={styles.username}>{user?.username}</Text>
        <View style={styles.roleBadge}>
          <Text style={styles.roleText}>{user?.role}</Text>
        </View>
        <Text style={styles.photoHint}>Ketuk foto untuk mengubah</Text>
      </View>

      <View style={styles.infoCard}>
        <Text style={styles.infoTitle}>Informasi Akun</Text>
        {[
          { label: "Username", value: user?.username ?? "-" },
          { label: "Role", value: user?.role ?? "-" },
          { label: "ID Pengguna", value: String(user?.id ?? "-") },
        ].map((item, index) => (
          <View key={item.label} style={[styles.infoRow, index === 2 && { borderBottomWidth: 0 }]}>
            <Text style={styles.infoLabel}>{item.label}</Text>
            <Text style={styles.infoValue}>{item.value}</Text>
          </View>
        ))}
      </View>

      <TouchableOpacity style={styles.changePassBtn} onPress={() => setShowResetModal(true)}>
        <Text style={styles.changePassText}>🔑  Ganti Password</Text>
      </TouchableOpacity>

      <TouchableOpacity style={styles.logoutBtn} onPress={handleLogout}>
        <Text style={styles.logoutText}>🚪  Keluar dari Akun</Text>
      </TouchableOpacity>

      <Modal visible={showResetModal} transparent animationType="fade">
        <View style={styles.overlay}>
          <View style={styles.modal}>
            <Text style={styles.modalTitle}>Ganti Password</Text>
            <Text style={styles.modalSub}>Password baru untuk akun @{user?.username}</Text>
            <Text style={styles.fieldLabel}>Password Baru</Text>
            <View style={styles.passWrap}>
              <TextInput style={[styles.input, { flex: 1, borderWidth: 0 }]}
                placeholder="Minimal 4 karakter" placeholderTextColor={colors.textMuted}
                value={resetForm.newPassword} onChangeText={v => setResetForm({ ...resetForm, newPassword: v })}
                secureTextEntry={!showPass} />
              <TouchableOpacity onPress={() => setShowPass(!showPass)} style={{ paddingHorizontal: 12 }}>
                <Text style={{ color: colors.textMuted, fontSize: 11 }}>{showPass ? "Sembunyikan" : "Tampilkan"}</Text>
              </TouchableOpacity>
            </View>
            <Text style={styles.fieldLabel}>Konfirmasi Password</Text>
            <TextInput style={styles.input} placeholder="Ulangi password baru"
              placeholderTextColor={colors.textMuted} value={resetForm.confirm}
              onChangeText={v => setResetForm({ ...resetForm, confirm: v })} secureTextEntry={!showPass} />
            {resetForm.confirm.length > 0 && (
              <Text style={{ fontSize: 11, marginTop: -8, marginBottom: 12,
                color: resetForm.newPassword === resetForm.confirm ? "#34d399" : "#f87171" }}>
                {resetForm.newPassword === resetForm.confirm ? "✓ Password cocok" : "✕ Password tidak cocok"}
              </Text>
            )}
            <View style={styles.modalBtns}>
              <TouchableOpacity style={styles.btnCancel}
                onPress={() => { setShowResetModal(false); setResetForm({ newPassword: "", confirm: "" }) }}>
                <Text style={styles.btnCancelText}>Batal</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.btnSave, resetting && { opacity: 0.5 }]}
                onPress={handleResetPassword} disabled={resetting}>
                <Text style={styles.btnSaveText}>{resetting ? "Menyimpan..." : "Simpan"}</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </ScrollView>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  profileCard: { backgroundColor: colors.surface, borderRadius: 20, padding: 24, alignItems: "center", marginBottom: 16, borderWidth: 1, borderColor: colors.border },
  avatarWrap: { position: "relative", marginBottom: 12 },
  avatarImg: { width: 90, height: 90, borderRadius: 45, borderWidth: 3, borderColor: colors.primary },
  avatar: { width: 90, height: 90, borderRadius: 45, backgroundColor: colors.primaryBg, borderWidth: 3, borderColor: colors.primary, alignItems: "center", justifyContent: "center" },
  avatarText: { color: colors.primary, fontSize: 36, fontWeight: "800" },
  avatarOverlay: { position: "absolute", bottom: 0, right: 0, width: 28, height: 28, borderRadius: 14, backgroundColor: colors.primary, borderWidth: 2, borderColor: colors.surface, alignItems: "center", justifyContent: "center" },
  photoHint: { color: colors.textMuted, fontSize: 11, marginTop: 4 },
  username: { color: colors.textPrimary, fontSize: 20, fontWeight: "700", marginBottom: 8 },
  roleBadge: { backgroundColor: colors.primaryBg, borderWidth: 1, borderColor: colors.primaryBorder, paddingHorizontal: 14, paddingVertical: 4, borderRadius: 20 },
  roleText: { color: colors.primary, fontSize: 12, fontWeight: "700" },
  infoCard: { backgroundColor: colors.surface, borderRadius: 16, padding: 16, marginBottom: 12, borderWidth: 1, borderColor: colors.border },
  infoTitle: { color: colors.textPrimary, fontSize: 15, fontWeight: "700", marginBottom: 12 },
  infoRow: { flexDirection: "row", justifyContent: "space-between", paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: colors.border },
  infoLabel: { color: colors.textMuted, fontSize: 13 },
  infoValue: { color: colors.textPrimary, fontSize: 13, fontWeight: "500" },
  changePassBtn: { backgroundColor: colors.primaryBg, borderWidth: 1, borderColor: colors.primaryBorder, borderRadius: 14, paddingVertical: 15, alignItems: "center", marginBottom: 10 },
  changePassText: { color: colors.primary, fontWeight: "700", fontSize: 15 },
  logoutBtn: { backgroundColor: colors.dangerBg, borderWidth: 1, borderColor: colors.dangerBorder, borderRadius: 14, paddingVertical: 15, alignItems: "center", marginBottom: 32 },
  logoutText: { color: colors.danger, fontWeight: "700", fontSize: 15 },
  overlay: { flex: 1, backgroundColor: colors.overlay, justifyContent: "center", alignItems: "center", padding: 24 },
  modal: { backgroundColor: colors.surface, borderRadius: 20, padding: 24, width: "100%", borderWidth: 1, borderColor: colors.border },
  modalTitle: { color: colors.textPrimary, fontSize: 18, fontWeight: "700", marginBottom: 4 },
  modalSub: { color: colors.textMuted, fontSize: 13, marginBottom: 16 },
  fieldLabel: { color: colors.textLabel, fontSize: 13, marginBottom: 6 },
  input: { backgroundColor: colors.inputBg, borderRadius: 12, paddingHorizontal: 16, paddingVertical: 12, color: colors.textPrimary, fontSize: 14, borderWidth: 1, borderColor: colors.inputBorder, marginBottom: 14 },
  passWrap: { flexDirection: "row", alignItems: "center", backgroundColor: colors.inputBg, borderRadius: 12, borderWidth: 1, borderColor: colors.inputBorder, marginBottom: 14, paddingRight: 4 },
  modalBtns: { flexDirection: "row", gap: 12 },
  btnCancel: { flex: 1, borderWidth: 1, borderColor: colors.border, borderRadius: 12, paddingVertical: 12, alignItems: "center" },
  btnCancelText: { color: colors.textSecondary, fontWeight: "600" },
  btnSave: { flex: 1, backgroundColor: colors.primary, borderRadius: 12, paddingVertical: 12, alignItems: "center" },
  btnSaveText: { color: "#000000", fontWeight: "800" },
})
