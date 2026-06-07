import { useState, useEffect, useCallback } from "react"
import {
  View, Text, FlatList, TouchableOpacity, StyleSheet,
  RefreshControl, ActivityIndicator, Alert, Image, Modal, TextInput
} from "react-native"
import api from "../../api/axios"
import { UPLOADS_URL } from "../../config"
import { colors } from "../../theme"

interface User {
  id: number
  username: string
  role: string
  photo?: string
}

const roleBadge: Record<string, { bg: string; color: string }> = {
  user:        { bg: "#1e3a5f", color: "#60a5fa" },
  admin:       { bg: "#0d3320", color: "#34d399" },
  super_admin: { bg: "#3d0f3d", color: "#e879f9" },
}

const ROLES = ["user", "admin", "super_admin"]

export default function UsersScreen() {
  const [users, setUsers] = useState<User[]>([])
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [modalVisible, setModalVisible] = useState(false)
  const [form, setForm] = useState({ username: "", password: "", role: "user" })
  const [saving, setSaving] = useState(false)
  const [showPass, setShowPass] = useState(false)

  const fetchUsers = useCallback(async () => {
    try {
      const res = await api.get("/users")
      setUsers(res.data)
    } catch (err) { console.log(err) }
    finally { setLoading(false); setRefreshing(false) }
  }, [])

  useEffect(() => { fetchUsers() }, [fetchUsers])

  const handleDelete = (item: User) => {
    Alert.alert("Hapus User", `Hapus user "${item.username}"?`, [
      { text: "Batal", style: "cancel" },
      {
        text: "Hapus", style: "destructive", onPress: async () => {
          try {
            await api.delete(`/users/${item.id}`)
            fetchUsers()
          } catch (err: any) {
            Alert.alert("Gagal", err.response?.data?.message || "Gagal menghapus user")
          }
        }
      }
    ])
  }

  const handleAddUser = async () => {
    if (!form.username || !form.password) {
      Alert.alert("Error", "Username dan password wajib diisi")
      return
    }
    setSaving(true)
    try {
      await api.post("/users", form)
      setModalVisible(false)
      setForm({ username: "", password: "", role: "user" })
      fetchUsers()
      Alert.alert("Berhasil", "User berhasil ditambahkan!")
    } catch (err: any) {
      Alert.alert("Gagal", err.response?.data?.message || "Gagal tambah user")
    } finally { setSaving(false) }
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View>
          <Text style={styles.pageTitle}>Manajemen Users</Text>
          <Text style={styles.pageSubtitle}>{users.length} pengguna</Text>
        </View>
        <TouchableOpacity style={styles.btnAdd} onPress={() => setModalVisible(true)}>
          <Text style={styles.btnAddText}>+ Tambah</Text>
        </TouchableOpacity>
      </View>

      {loading ? (
        <ActivityIndicator color={colors.primary} style={{ marginTop: 40 }} />
      ) : (
        <FlatList
          data={users}
          keyExtractor={u => String(u.id)}
          contentContainerStyle={{ padding: 16 }}
          refreshControl={
            <RefreshControl refreshing={refreshing}
              onRefresh={() => { setRefreshing(true); fetchUsers() }}
              tintColor={colors.primary} />
          }
          ListEmptyComponent={<Text style={styles.empty}>Belum ada user</Text>}
          renderItem={({ item }) => {
            const rb = roleBadge[item.role] ?? roleBadge.user
            const photoUri = item.photo ? `${UPLOADS_URL}/${item.photo}` : null
            return (
              <View style={styles.card}>
                <View style={styles.cardLeft}>
                  {photoUri ? (
                    <Image source={{ uri: photoUri }} style={styles.avatar} />
                  ) : (
                    <View style={styles.avatarPlaceholder}>
                      <Text style={styles.avatarText}>{item.username?.[0]?.toUpperCase()}</Text>
                    </View>
                  )}
                  <View style={{ flex: 1 }}>
                    <Text style={styles.userName}>{item.username}</Text>
                    <View style={[styles.roleBadge, { backgroundColor: rb.bg }]}>
                      <Text style={[styles.roleText, { color: rb.color }]}>{item.role}</Text>
                    </View>
                  </View>
                </View>
                <TouchableOpacity style={styles.btnDelete} onPress={() => handleDelete(item)}>
                  <Text style={styles.btnDeleteText}>Hapus</Text>
                </TouchableOpacity>
              </View>
            )
          }}
        />
      )}

      {/* Modal Tambah User */}
      <Modal visible={modalVisible} transparent animationType="fade">
        <View style={styles.overlay}>
          <View style={styles.modal}>
            <Text style={styles.modalTitle}>Tambah User Baru</Text>

            <Text style={styles.fieldLabel}>Username</Text>
            <TextInput
              style={styles.input}
              placeholder="Masukkan username"
              placeholderTextColor="#64748b"
              value={form.username}
              onChangeText={v => setForm({ ...form, username: v })}
              autoCapitalize="none"
              autoCorrect={false}
            />

            <Text style={styles.fieldLabel}>Password</Text>
            <View style={styles.passWrap}>
              <TextInput
                style={[styles.input, { flex: 1, borderWidth: 0 }]}
                placeholder="Masukkan password"
                placeholderTextColor="#64748b"
                value={form.password}
                onChangeText={v => setForm({ ...form, password: v })}
                secureTextEntry={!showPass}
              />
              <TouchableOpacity onPress={() => setShowPass(!showPass)} style={{ paddingHorizontal: 10 }}>
                <Text style={{ color: colors.textMuted, fontSize: 11 }}>
                  {showPass ? "Sembunyikan" : "Tampilkan"}
                </Text>
              </TouchableOpacity>
            </View>

            <Text style={styles.fieldLabel}>Role</Text>
            <View style={styles.roleRow}>
              {ROLES.map(r => (
                <TouchableOpacity key={r}
                  style={[styles.roleChip, form.role === r && styles.roleChipActive]}
                  onPress={() => setForm({ ...form, role: r })}>
                  <Text style={[styles.roleChipText, form.role === r && styles.roleChipTextActive]}>
                    {r}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <View style={styles.modalBtns}>
              <TouchableOpacity style={styles.btnCancel}
                onPress={() => { setModalVisible(false); setForm({ username: "", password: "", role: "user" }) }}>
                <Text style={styles.btnCancelText}>Batal</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.btnSave, saving && { opacity: 0.5 }]}
                onPress={handleAddUser} disabled={saving}>
                <Text style={styles.btnSaveText}>{saving ? "Menyimpan..." : "Tambah"}</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  header: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", padding: 20, paddingBottom: 8 },
  pageTitle: { color: colors.textPrimary, fontSize: 22, fontWeight: "800" },
  pageSubtitle: { color: colors.textMuted, fontSize: 13, marginTop: 2 },
  btnAdd: { backgroundColor: colors.primary, paddingHorizontal: 16, paddingVertical: 8, borderRadius: 10 },
  btnAddText: { color: "#000000", fontWeight: "800", fontSize: 13 },
  card: { backgroundColor: colors.surface, borderRadius: 14, padding: 14, marginBottom: 10, borderWidth: 1, borderColor: colors.border, flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  cardLeft: { flexDirection: "row", alignItems: "center", gap: 12, flex: 1 },
  avatar: { width: 44, height: 44, borderRadius: 22 },
  avatarPlaceholder: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.primaryBg, borderWidth: 1, borderColor: colors.primaryBorder, alignItems: "center", justifyContent: "center" },
  avatarText: { color: colors.primary, fontWeight: "700", fontSize: 18 },
  userName: { color: colors.textPrimary, fontSize: 15, fontWeight: "600", marginBottom: 4 },
  roleBadge: { alignSelf: "flex-start", paddingHorizontal: 8, paddingVertical: 2, borderRadius: 10 },
  roleText: { fontSize: 11, fontWeight: "600" },
  btnDelete: { backgroundColor: colors.dangerBg, borderWidth: 1, borderColor: colors.dangerBorder, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 8 },
  btnDeleteText: { color: colors.danger, fontSize: 12, fontWeight: "600" },
  empty: { color: colors.textMuted, textAlign: "center", marginTop: 40, fontSize: 14 },
  overlay: { flex: 1, backgroundColor: colors.overlay, justifyContent: "center", alignItems: "center", padding: 24 },
  modal: { backgroundColor: colors.surface, borderRadius: 20, padding: 24, width: "100%", borderWidth: 1, borderColor: colors.border },
  modalTitle: { color: colors.textPrimary, fontSize: 18, fontWeight: "700", marginBottom: 16 },
  fieldLabel: { color: colors.textLabel, fontSize: 13, marginBottom: 6 },
  input: { backgroundColor: colors.inputBg, borderRadius: 12, paddingHorizontal: 16, paddingVertical: 12, color: colors.textPrimary, fontSize: 14, borderWidth: 1, borderColor: colors.inputBorder, marginBottom: 14 },
  passWrap: { flexDirection: "row", alignItems: "center", backgroundColor: colors.inputBg, borderRadius: 12, borderWidth: 1, borderColor: colors.inputBorder, marginBottom: 14, paddingRight: 4 },
  roleRow: { flexDirection: "row", gap: 8, marginBottom: 20, flexWrap: "wrap" },
  roleChip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20, backgroundColor: colors.bg, borderWidth: 1, borderColor: colors.border },
  roleChipActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  roleChipText: { color: colors.textSecondary, fontSize: 13 },
  roleChipTextActive: { color: "#000000", fontWeight: "700" },
  modalBtns: { flexDirection: "row", gap: 12 },
  btnCancel: { flex: 1, borderWidth: 1, borderColor: colors.border, borderRadius: 12, paddingVertical: 12, alignItems: "center" },
  btnCancelText: { color: colors.textSecondary, fontWeight: "600" },
  btnSave: { flex: 1, backgroundColor: colors.primary, borderRadius: 12, paddingVertical: 12, alignItems: "center" },
  btnSaveText: { color: "#000000", fontWeight: "800" },
})
