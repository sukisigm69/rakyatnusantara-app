import { useState, useEffect, useCallback, useRef } from "react"
import {
  View, Text, FlatList, TouchableOpacity, StyleSheet,
  RefreshControl, ActivityIndicator, TextInput, Alert,
  KeyboardAvoidingView, Platform
} from "react-native"
import api from "../../api/axios"
import { colors } from "../../theme"

interface Session {
  id: number
  username: string
  status: string
  created_at: string
  unread_count?: number
}

interface Message {
  id: number
  sender_id: number
  sender_username: string
  message: string
  created_at: string
}

export default function InboxScreen() {
  const [sessions, setSessions] = useState<Session[]>([])
  const [selectedSession, setSelectedSession] = useState<Session | null>(null)
  const [messages, setMessages] = useState<Message[]>([])
  const [text, setText] = useState("")
  const [loading, setLoading] = useState(true)
  const [sending, setSending] = useState(false)
  const flatListRef = useRef<FlatList>(null)

  const fetchSessions = useCallback(async () => {
    try {
      const res = await api.get("/chat/sessions")
      setSessions(res.data)
    } catch (err) { console.log(err) }
    finally { setLoading(false) }
  }, [])

  useEffect(() => { fetchSessions() }, [fetchSessions])

  const openSession = async (session: Session) => {
    setSelectedSession(session)
    try {
      const res = await api.get(`/chat/sessions/${session.id}/messages`)
      setMessages(res.data)
      await api.patch(`/chat/sessions/${session.id}/read`)
    } catch (err) { console.log(err) }
  }

  const handleSend = async () => {
    if (!text.trim() || !selectedSession) return
    setSending(true)
    const msgText = text.trim()
    setText("")
    try {
      await api.post(`/chat/sessions/${selectedSession.id}/messages`, { message: msgText })
      const res = await api.get(`/chat/sessions/${selectedSession.id}/messages`)
      setMessages(res.data)
      setTimeout(() => flatListRef.current?.scrollToEnd({ animated: true }), 100)
    } catch { Alert.alert("Gagal", "Gagal kirim pesan") }
    finally { setSending(false) }
  }

  const handleClose = () => {
    Alert.alert("Tutup Sesi?", "Tutup sesi chat ini?", [
      { text: "Batal", style: "cancel" },
      {
        text: "Tutup", style: "destructive", onPress: async () => {
          try {
            await api.patch(`/chat/sessions/${selectedSession!.id}/close`)
            setSelectedSession(null)
            fetchSessions()
          } catch (err: any) {
            Alert.alert("Gagal", err.response?.data?.message || "Gagal menutup sesi")
          }
        }
      }
    ])
  }

  const formatTime = (d: string) => d ? new Date(d).toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" }) : ""
  const formatDate = (d: string) => d ? new Date(d).toLocaleDateString("id-ID", { day: "numeric", month: "short" }) : ""

  // Chat view
  if (selectedSession) {
    const isClosed = selectedSession.status === "closed"
    return (
      <KeyboardAvoidingView style={styles.container} behavior={Platform.OS === "ios" ? "padding" : undefined} keyboardVerticalOffset={Platform.OS === "ios" ? 90 : 0}>
        <View style={styles.chatHeader}>
          <TouchableOpacity onPress={() => { setSelectedSession(null); fetchSessions() }} style={styles.backBtn}>
            <Text style={styles.backText}>← Kembali</Text>
          </TouchableOpacity>
          <View style={{ flex: 1, marginLeft: 12 }}>
            <Text style={styles.chatHeaderName}>{selectedSession.username}</Text>
            <Text style={[styles.chatHeaderStatus, { color: isClosed ? "#ef4444" : "#22c55e" }]}>
              {isClosed ? "Ditutup" : "Aktif"}
            </Text>
          </View>
          {!isClosed && (
            <TouchableOpacity style={styles.btnClose} onPress={handleClose}>
              <Text style={styles.btnCloseText}>Tutup Sesi</Text>
            </TouchableOpacity>
          )}
        </View>

        <FlatList
          ref={flatListRef}
          data={messages}
          keyExtractor={m => String(m.id)}
          contentContainerStyle={{ padding: 16, paddingBottom: 8 }}
          onContentSizeChange={() => flatListRef.current?.scrollToEnd({ animated: false })}
          ListEmptyComponent={<Text style={styles.emptyChat}>Belum ada pesan</Text>}
          renderItem={({ item }) => {
            const isAdmin = item.sender_username !== selectedSession.username
            return (
              <View style={[styles.msgRow, isAdmin && styles.msgRowMe]}>
                <View style={[styles.bubble, isAdmin ? styles.bubbleMe : styles.bubbleOther]}>
                  {!isAdmin && <Text style={styles.bubbleSender}>{item.sender_username}</Text>}
                  <Text style={[styles.bubbleText, isAdmin && styles.bubbleTextMe]}>{item.message}</Text>
                  <Text style={[styles.bubbleTime, isAdmin && styles.bubbleTimeMe]}>{formatTime(item.created_at)}</Text>
                </View>
              </View>
            )
          }}
        />

        {isClosed ? (
          <View style={styles.closedBanner}>
            <Text style={styles.closedText}>Sesi telah ditutup</Text>
          </View>
        ) : (
          <View style={styles.inputRow}>
            <TextInput style={styles.input} placeholder="Ketik balasan..." placeholderTextColor="#64748b"
              value={text} onChangeText={setText} multiline />
            <TouchableOpacity style={[styles.sendBtn, (!text.trim() || sending) && { opacity: 0.4 }]}
              onPress={handleSend} disabled={!text.trim() || sending}>
              <Text style={styles.sendBtnText}>{sending ? "..." : "Kirim"}</Text>
            </TouchableOpacity>
          </View>
        )}
      </KeyboardAvoidingView>
    )
  }

  // Session list
  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.pageTitle}>Inbox Chat</Text>
        <Text style={styles.pageSubtitle}>{sessions.length} sesi</Text>
      </View>
      {loading ? (
        <ActivityIndicator color={colors.primary} style={{ marginTop: 40 }} />
      ) : (
        <FlatList
          data={sessions}
          keyExtractor={s => String(s.id)}
          contentContainerStyle={{ padding: 16 }}
          refreshControl={<RefreshControl refreshing={false} onRefresh={fetchSessions} tintColor={colors.primary} />}
          ListEmptyComponent={<Text style={styles.empty}>Belum ada pesan masuk</Text>}
          renderItem={({ item }) => (
            <TouchableOpacity style={styles.sessionCard} onPress={() => openSession(item)}>
              <View style={styles.sessionAvatar}>
                <Text style={styles.sessionAvatarText}>{item.username?.[0]?.toUpperCase()}</Text>
              </View>
              <View style={{ flex: 1 }}>
                <View style={styles.sessionRow}>
                  <Text style={styles.sessionName}>{item.username}</Text>
                  <Text style={styles.sessionDate}>{formatDate(item.created_at)}</Text>
                </View>
                <View style={styles.sessionRow}>
                  <View style={[styles.statusDot, { backgroundColor: item.status === "closed" ? "#ef4444" : "#22c55e" }]} />
                  <Text style={styles.sessionStatus}>{item.status === "closed" ? "Ditutup" : "Aktif"}</Text>
                </View>
              </View>
              <Text style={styles.chevron}>›</Text>
            </TouchableOpacity>
          )}
        />
      )}
    </View>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  header: { padding: 20, paddingBottom: 8 },
  pageTitle: { color: colors.textPrimary, fontSize: 22, fontWeight: "800" },
  pageSubtitle: { color: colors.textMuted, fontSize: 13, marginTop: 2 },
  sessionCard: { backgroundColor: colors.surface, borderRadius: 14, padding: 14, marginBottom: 10, borderWidth: 1, borderColor: colors.border, flexDirection: "row", alignItems: "center", gap: 12 },
  sessionAvatar: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.primaryBg, borderWidth: 1, borderColor: colors.primaryBorder, alignItems: "center", justifyContent: "center" },
  sessionAvatarText: { color: colors.primary, fontWeight: "700", fontSize: 18 },
  sessionRow: { flexDirection: "row", alignItems: "center", gap: 6, marginBottom: 2 },
  sessionName: { color: colors.textPrimary, fontSize: 15, fontWeight: "600", flex: 1 },
  sessionDate: { color: colors.textMuted, fontSize: 11 },
  statusDot: { width: 7, height: 7, borderRadius: 4 },
  sessionStatus: { color: colors.textMuted, fontSize: 12 },
  chevron: { color: colors.textMuted, fontSize: 20 },
  empty: { color: colors.textMuted, textAlign: "center", marginTop: 40, fontSize: 14 },
  chatHeader: { flexDirection: "row", alignItems: "center", padding: 16, borderBottomWidth: 1, borderBottomColor: colors.border, backgroundColor: colors.surface },
  backBtn: { paddingVertical: 4 },
  backText: { color: colors.primary, fontSize: 14, fontWeight: "700" },
  chatHeaderName: { color: colors.textPrimary, fontSize: 15, fontWeight: "700" },
  chatHeaderStatus: { fontSize: 12, marginTop: 1 },
  btnClose: { backgroundColor: colors.dangerBg, borderWidth: 1, borderColor: colors.dangerBorder, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 8 },
  btnCloseText: { color: colors.danger, fontSize: 12, fontWeight: "600" },
  emptyChat: { color: colors.textMuted, textAlign: "center", marginTop: 40, fontSize: 13 },
  msgRow: { marginBottom: 10, alignItems: "flex-start" },
  msgRowMe: { alignItems: "flex-end" },
  bubble: { maxWidth: "78%", padding: 12, borderRadius: 16, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderBottomLeftRadius: 4 },
  bubbleMe: { backgroundColor: colors.primary, borderColor: colors.primary, borderBottomLeftRadius: 16, borderBottomRightRadius: 4 },
  bubbleOther: {},
  bubbleSender: { color: colors.textSecondary, fontSize: 11, fontWeight: "600", marginBottom: 4 },
  bubbleText: { color: colors.textLabel, fontSize: 14 },
  bubbleTextMe: { color: "#000000" },
  bubbleTime: { color: colors.textMuted, fontSize: 10, marginTop: 4, textAlign: "right" },
  bubbleTimeMe: { color: "#00000066" },
  closedBanner: { backgroundColor: colors.surface, padding: 16, alignItems: "center", borderTopWidth: 1, borderTopColor: colors.border },
  closedText: { color: colors.danger, fontSize: 13 },
  inputRow: { flexDirection: "row", gap: 8, padding: 12, borderTopWidth: 1, borderTopColor: colors.border, backgroundColor: colors.surface },
  input: { flex: 1, backgroundColor: colors.inputBg, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 10, color: colors.textPrimary, fontSize: 14, borderWidth: 1, borderColor: colors.inputBorder, maxHeight: 100 },
  sendBtn: { backgroundColor: colors.primary, borderRadius: 12, paddingHorizontal: 16, justifyContent: "center" },
  sendBtnText: { color: "#000000", fontWeight: "800", fontSize: 13 },
})
