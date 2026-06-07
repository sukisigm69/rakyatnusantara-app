import { useState } from "react"
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet,
  ActivityIndicator, KeyboardAvoidingView, Platform, ScrollView, Alert
} from "react-native"
import { useRouter } from "expo-router"
import api from "../../api/axios"
import { colors } from "../../theme"

export default function RegisterScreen() {
  const router = useRouter()
  const [form, setForm] = useState({ username: "", password: "", confirm: "" })
  const [loading, setLoading] = useState(false)
  const [showPass, setShowPass] = useState(false)

  const handleRegister = async () => {
    if (!form.username || !form.password) { Alert.alert("Error", "Username dan password wajib diisi"); return }
    if (form.password.length < 4) { Alert.alert("Error", "Password minimal 4 karakter"); return }
    if (form.password !== form.confirm) { Alert.alert("Error", "Konfirmasi password tidak cocok"); return }
    setLoading(true)
    try {
      await api.post("/auth/register", { username: form.username, password: form.password })
      Alert.alert("Berhasil", "Akun berhasil dibuat! Silakan login.", [
        { text: "Login", onPress: () => router.replace("/(auth)/login") }
      ])
    } catch (err: any) {
      Alert.alert("Gagal", err.response?.data?.message || "Gagal membuat akun")
    } finally { setLoading(false) }
  }

  return (
    <KeyboardAvoidingView style={s.container} behavior={Platform.OS === "ios" ? "padding" : "height"} keyboardVerticalOffset={Platform.OS === "ios" ? 0 : 20}>
      <ScrollView contentContainerStyle={s.scroll} keyboardShouldPersistTaps="handled">

        {/* Header */}
        <View style={s.header}>
          <View style={s.logoWrap}>
            <Text style={s.logoRakyat}>Rakyat</Text>
            <Text style={s.logoNusantara}>Nusantara</Text>
          </View>
          <View style={s.logoDivider} />
          <Text style={s.subtitle}>Sistem Pelaporan Pengaduan Masyarakat</Text>
        </View>

        <View style={s.card}>
          <Text style={s.title}>Buat Akun Baru</Text>
          <Text style={s.desc}>Daftar gratis, langsung bisa buat laporan.</Text>

          <View style={s.field}>
            <Text style={s.label}>Username</Text>
            <TextInput style={s.input} placeholder="Pilih username"
              placeholderTextColor={colors.textMuted} value={form.username}
              onChangeText={v => setForm({ ...form, username: v })}
              autoCapitalize="none" autoCorrect={false} />
          </View>

          <View style={s.field}>
            <Text style={s.label}>Password</Text>
            <View style={s.passWrap}>
              <TextInput style={[s.input, { flex: 1, borderWidth: 0 }]}
                placeholder="Minimal 4 karakter" placeholderTextColor={colors.textMuted}
                value={form.password} onChangeText={v => setForm({ ...form, password: v })}
                secureTextEntry={!showPass} />
              <TouchableOpacity onPress={() => setShowPass(!showPass)} style={{ paddingHorizontal: 12 }}>
                <Text style={{ color: colors.textMuted, fontSize: 12 }}>
                  {showPass ? "Sembunyikan" : "Tampilkan"}
                </Text>
              </TouchableOpacity>
            </View>
          </View>

          <View style={s.field}>
            <Text style={s.label}>Konfirmasi Password</Text>
            <TextInput style={s.input} placeholder="Ulangi password"
              placeholderTextColor={colors.textMuted} value={form.confirm}
              onChangeText={v => setForm({ ...form, confirm: v })} secureTextEntry={!showPass} />
            {form.confirm.length > 0 && (
              <Text style={{ fontSize: 11, marginTop: 4,
                color: form.password === form.confirm ? "#34d399" : "#f87171" }}>
                {form.password === form.confirm ? "✓ Password cocok" : "✕ Password tidak cocok"}
              </Text>
            )}
          </View>

          <TouchableOpacity style={[s.btn, loading && { opacity: 0.6 }]}
            onPress={handleRegister} disabled={loading}>
            {loading ? <ActivityIndicator color="#000" /> : <Text style={s.btnText}>Daftar</Text>}
          </TouchableOpacity>

          <TouchableOpacity style={s.loginLink} onPress={() => router.replace("/(auth)/login")}>
            <Text style={s.loginLinkText}>
              Sudah punya akun? <Text style={{ color: colors.primary, fontWeight: "700" }}>Masuk</Text>
            </Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  )
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  scroll: { flexGrow: 1, justifyContent: "center", padding: 24 },
  header: { alignItems: "center", marginBottom: 36 },
  logoWrap: { flexDirection: "row", alignItems: "baseline", gap: 2 },
  logoRakyat: { fontSize: 34, fontWeight: "900", color: colors.primary },
  logoNusantara: { fontSize: 34, fontWeight: "900", color: colors.textPrimary },
  logoDivider: { width: 60, height: 3, backgroundColor: colors.primary, borderRadius: 2, marginTop: 8, marginBottom: 10 },
  subtitle: { color: colors.textMuted, fontSize: 13, textAlign: "center" },
  card: { backgroundColor: colors.surface, borderRadius: 20, padding: 24, borderWidth: 1, borderColor: colors.border },
  title: { color: colors.textPrimary, fontSize: 20, fontWeight: "700", marginBottom: 4 },
  desc: { color: colors.textMuted, fontSize: 13, marginBottom: 20 },
  field: { marginBottom: 16 },
  label: { color: colors.textLabel, fontSize: 13, marginBottom: 6 },
  input: { backgroundColor: colors.inputBg, borderRadius: 12, paddingHorizontal: 16, paddingVertical: 12, color: colors.textPrimary, fontSize: 14, borderWidth: 1, borderColor: colors.inputBorder },
  passWrap: { flexDirection: "row", alignItems: "center", backgroundColor: colors.inputBg, borderRadius: 12, borderWidth: 1, borderColor: colors.inputBorder },
  btn: { backgroundColor: colors.primary, borderRadius: 12, paddingVertical: 14, alignItems: "center", marginTop: 8 },
  btnText: { color: "#000000", fontWeight: "800", fontSize: 15 },
  loginLink: { marginTop: 16, alignItems: "center" },
  loginLinkText: { color: colors.textMuted, fontSize: 13 },
})
