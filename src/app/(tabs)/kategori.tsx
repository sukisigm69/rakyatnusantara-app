import { useState, useEffect, useCallback } from "react"
import {
  View, Text, FlatList, TouchableOpacity, StyleSheet,
  RefreshControl, ActivityIndicator, Alert, TextInput, Modal
} from "react-native"
import api from "../../api/axios"
import { useAuth } from "../../context/AuthContext"
import { colors } from "../../theme"

interface Category { id: number; name: string }

export default function KategoriScreen() {
  const { user } = useAuth()
  const [categories, setCategories] = useState<Category[]>([])
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [modalVisible, setModalVisible] = useState(false)
  const [editItem, setEditItem] = useState<Category | null>(null)
  const [name, setName] = useState("")
  const [saving, setSaving] = useState(false)

  const fetchCategories = useCallback(async () => {
    try {
      const res = await api.get("/categories")
      setCategories(res.data)
    } catch (err) { console.log(err) }
    finally { setLoading(false); setRefreshing(false) }
  }, [])

  useEffect(() => { fetchCategories() }, [fetchCategories])

  const openAdd = () => { setEditItem(null); setName(""); setModalVisible(true) }
  const openEdit = (item: Category) => { setEditItem(item); setName(item.name); setModalVisible(true) }

  const handleSave = async () => {
    if (!name.trim()) return
    setSaving(true)
    try {
      if (editItem) {
        await api.put(`/categories/${editItem.id}`, { name })
      } else {
        await api.post("/categories", { name })
      }
      setModalVisible(false)
      fetchCategories()
    } catch (err: any) {
      Alert.alert("Gagal", err.response?.data?.message || "Gagal menyimpan")
    } finally { setSaving(false) }
  }

  const handleDelete = (item: Category) => {
    Alert.alert("Hapus Kategori", `Hapus "${item.name}"?`, [
      { text: "Batal", style: "cancel" },
      {
        text: "Hapus", style: "destructive", onPress: async () => {
          try {
            await api.delete(`/categories/${item.id}`)
            fetchCategories()
          } catch (err: any) {
            Alert.alert("Gagal", err.response?.data?.message || "Gagal menghapus")
          }
        }
      }
    ])
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View>
          <Text style={styles.pageTitle}>Kategori</Text>
          <Text style={styles.pageSubtitle}>{categories.length} kategori</Text>
        </View>
        <TouchableOpacity style={styles.btnAdd} onPress={openAdd}>
          <Text style={styles.btnAddText}>+ Tambah</Text>
        </TouchableOpacity>
      </View>

      {loading ? (
        <ActivityIndicator color="#1a56db" style={{ marginTop: 40 }} />
      ) : (
        <FlatList
          data={categories}
          keyExtractor={i => String(i.id)}
          contentContainerStyle={{ padding: 16 }}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); fetchCategories() }} tintColor="#1a56db" />}
          ListEmptyComponent={<Text style={styles.empty}>Belum ada kategori</Text>}
          renderItem={({ item }) => (
            <View style={styles.card}>
              <View style={styles.tagWrap}>
                <Text style={styles.tagIcon}>🏷️</Text>
                <Text style={styles.tagName}>{item.name}</Text>
              </View>
              <View style={styles.actions}>
                <TouchableOpacity style={styles.btnEdit} onPress={() => openEdit(item)}>
                  <Text style={styles.btnEditText}>Edit</Text>
                </TouchableOpacity>
                {user?.role === "super_admin" && (
                  <TouchableOpacity style={styles.btnDelete} onPress={() => handleDelete(item)}>
                    <Text style={styles.btnDeleteText}>Hapus</Text>
                  </TouchableOpacity>
                )}
              </View>
            </View>
          )}
        />
      )}

      <Modal visible={modalVisible} transparent animationType="fade">
        <View style={styles.overlay}>
          <View style={styles.modal}>
            <Text style={styles.modalTitle}>{editItem ? "Edit Kategori" : "Tambah Kategori"}</Text>
            <TextInput
              style={styles.input}
              placeholder="Nama kategori"
              placeholderTextColor="#64748b"
              value={name}
              onChangeText={setName}
              autoFocus
            />
            <View style={styles.modalBtns}>
              <TouchableOpacity style={styles.btnCancel} onPress={() => setModalVisible(false)}>
                <Text style={styles.btnCancelText}>Batal</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.btnSave, (!name.trim() || saving) && { opacity: 0.5 }]}
                onPress={handleSave} disabled={!name.trim() || saving}>
                <Text style={styles.btnSaveText}>{saving ? "..." : "Simpan"}</Text>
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
  card: { backgroundColor: colors.surface, borderRadius: 14, padding: 14, marginBottom: 10, borderWidth: 1, borderColor: colors.border, flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  tagWrap: { flexDirection: "row", alignItems: "center", gap: 8, flex: 1 },
  tagIcon: { fontSize: 16 },
  tagName: { color: colors.textPrimary, fontSize: 15, fontWeight: "600" },
  actions: { flexDirection: "row", gap: 8 },
  btnEdit: { backgroundColor: colors.primaryBg, borderWidth: 1, borderColor: colors.primaryBorder, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 8 },
  btnEditText: { color: colors.primary, fontSize: 12, fontWeight: "700" },
  btnDelete: { backgroundColor: colors.dangerBg, borderWidth: 1, borderColor: colors.dangerBorder, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 8 },
  btnDeleteText: { color: colors.danger, fontSize: 12, fontWeight: "600" },
  empty: { color: colors.textMuted, textAlign: "center", marginTop: 40, fontSize: 14 },
  overlay: { flex: 1, backgroundColor: colors.overlay, justifyContent: "center", alignItems: "center", padding: 24 },
  modal: { backgroundColor: colors.surface, borderRadius: 20, padding: 24, width: "100%", borderWidth: 1, borderColor: colors.border },
  modalTitle: { color: colors.textPrimary, fontSize: 18, fontWeight: "700", marginBottom: 16 },
  input: { backgroundColor: colors.inputBg, borderRadius: 12, paddingHorizontal: 16, paddingVertical: 12, color: colors.textPrimary, fontSize: 14, borderWidth: 1, borderColor: colors.inputBorder, marginBottom: 16 },
  modalBtns: { flexDirection: "row", gap: 12 },
  btnCancel: { flex: 1, borderWidth: 1, borderColor: colors.border, borderRadius: 12, paddingVertical: 12, alignItems: "center" },
  btnCancelText: { color: colors.textSecondary, fontWeight: "600" },
  btnSave: { flex: 1, backgroundColor: colors.primary, borderRadius: 12, paddingVertical: 12, alignItems: "center" },
  btnSaveText: { color: "#000000", fontWeight: "800" },
})
