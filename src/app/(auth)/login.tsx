import { useState } from "react"
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet,
  ActivityIndicator, KeyboardAvoidingView, Platform, ScrollView, Alert
} from "react-native"
import { useRouter } from "expo-router"
import api from "../../api/axios"
import { useAuth } from "../../context/AuthContext"
import { colors } from "../../theme"

export default function LoginScreen() {
  const [form, setForm] = useState({ username: "", password: "" })
  const [loading, setLoading] = useState(false)
  const [showPass, setShowPass] = useState(false)
  const { login } = useAuth()
  const router = useRouter()

  const handleLogin = async () => {
    if (!form.username || !form.password) {
      Alert.alert("Error", "Username dan password wajib diisi"); return
    }
    setLoading(true)
    try {
      const res = await api.post("/auth/login", form)
      await login(res.data.token)
      router.replace("/(tabs)")
    } catch (err: any) {
      Alert.alert("Login Gagal", err.response?.data?.message || "Periksa username dan password")
    } finally { setLoading(false) }
  }

  return (
    <KeyboardAvoidingView style={s.container} behavior={Platform.OS === "ios" ? "padding" : "height"} keyboardVerticalOffset={Platform.OS === "ios" ? 0 : 20}>
      <ScrollView contentContainerStyle={s.scroll} keyboardShouldPersistTaps="handled">

        {/* Logo / Header */}
        <View style={s.header}>
          <View style={s.logoWrap}>
            <Text style={s.logoRakyat}>Rakyat</Text>
            <Text style={s.logoNusantara}>Nusantara</Text>
          </View>
          <View style={s.logoDivider} />
          <Text style={s.subtitle}>Sistem Pelaporan Pengaduan Masyarakat</Text>
        </View>

        {/* Card */}
        <View style={s.card}>
          <Text style={s.title}>Masuk ke Akun</Text>

          <View style={s.field}>
            <Text style={s.label}>Username</Text>
            <TextInput style={s.input}
              placeholder="Masukkan username" placeholderTextColor={colors.textMuted}
              value={form.username} onChangeText={v => setForm({ ...form, username: v })}
              autoCapitalize="none" autoCorrect={false} />
          </View>

          <View style={s.field}>
            <Text style={s.label}>Password</Text>
            <View style={s.passWrap}>
              <TextInput style={[s.input, { flex: 1, borderWidth: 0 }]}
                placeholder="Masukkan password" placeholderTextColor={colors.textMuted}
                value={form.password} onChangeText={v => setForm({ ...form, password: v })}
                secureTextEntry={!showPass} />
              <TouchableOpacity onPress={() => setShowPass(!showPass)} style={s.eyeBtn}>
                <Text style={s.eyeText}>{showPass ? "Sembunyikan" : "Tampilkan"}</Text>
              </TouchableOpacity>
            </View>
          </View>

          <TouchableOpacity style={[s.btn, loading && { opacity: 0.6 }]}
            onPress={handleLogin} disabled={loading}>
            {loading ? <ActivityIndicator color="#000" /> : <Text style={s.btnText}>Masuk</Text>}
          </TouchableOpacity>

          <TouchableOpacity style={{ marginTop: 16, alignItems: "center" }}
            onPress={() => router.push("/(auth)/register" as any)}>
            <Text style={{ color: colors.textMuted, fontSize: 13 }}>
              Belum punya akun? <Text style={{ color: colors.primary, fontWeight: "700" }}>Daftar</Text>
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
  card: {
    backgroundColor: colors.surface, borderRadius: 20, padding: 24,
    borderWidth: 1, borderColor: colors.border,
  },
  title: { color: colors.textPrimary, fontSize: 20, fontWeight: "700", marginBottom: 20 },
  field: { marginBottom: 16 },
  label: { color: colors.textLabel, fontSize: 13, marginBottom: 6 },
  input: {
    backgroundColor: colors.inputBg, borderRadius: 12,
    paddingHorizontal: 16, paddingVertical: 12,
    color: colors.textPrimary, fontSize: 14,
    borderWidth: 1, borderColor: colors.inputBorder,
  },
  passWrap: {
    flexDirection: "row", alignItems: "center",
    backgroundColor: colors.inputBg, borderRadius: 12,
    borderWidth: 1, borderColor: colors.inputBorder, paddingRight: 12,
  },
  eyeBtn: { paddingVertical: 12 },
  eyeText: { color: colors.textMuted, fontSize: 12 },
  btn: {
    backgroundColor: colors.primary, borderRadius: 12,
    paddingVertical: 14, alignItems: "center", marginTop: 8,
  },
  btnText: { color: "#000000", fontWeight: "800", fontSize: 15 },
})
