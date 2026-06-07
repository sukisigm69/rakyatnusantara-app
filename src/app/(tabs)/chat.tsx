import { useState, useEffect, useRef, useCallback } from "react"
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet,
  FlatList, ActivityIndicator, KeyboardAvoidingView, Platform,
  Alert, ScrollView, RefreshControl
} from "react-native"
import api from "../../api/axios"
import { useAuth } from "../../context/AuthContext"
import { colors } from "../../theme"

// ─── Groq AI ──────────────────────────────────────────────────────────────────
const GROQ_KEY = process.env.EXPO_PUBLIC_GROQ_KEY ?? ""
const SYSTEM_PROMPT = `Kamu adalah asisten AI bernama RANU untuk aplikasi RakyatNusantara, sebuah sistem pelaporan pengaduan masyarakat Indonesia.

Konteks aplikasi:
- User bisa membuat laporan pengaduan (infrastruktur, kebersihan, keamanan, pelayanan publik, dll)
- Setiap laporan punya skala prioritas: Tinggi (respons 24 jam), Sedang (48 jam), Rendah (72 jam)
- Alur status laporan: Masuk → Pending → Disetujui → Selesai (atau Ditolak)
- Hanya pelapor yang bisa menandai laporan sebagai "Selesai"
- Admin yang online akan otomatis di-assign ke laporan baru
- User bisa chat langsung dengan admin melalui fitur Live Chat

Panduan menjawab:
- Jawab dalam Bahasa Indonesia yang ramah dan natural
- Fokus pada pertanyaan seputar aplikasi, laporan, dan pengaduan masyarakat
- Jawaban singkat dan jelas, maksimal 3-4 paragraf
- Gunakan bullet point jika perlu`

const SUGGESTIONS = [
  "Cara buat laporan pengaduan",
  "Apa itu skala prioritas?",
  "Bagaimana cara tandai laporan selesai?",
  "Kenapa laporan saya ditolak?",
  "Berapa lama laporan diproses?",
]

interface ChatMessage {
  id: string
  from: "user" | "ai"
  text: string
  isError?: boolean
  time: Date
}

interface LiveMessage {
  id: number
  sender_id: number
  sender_username: string
  sender_role: string
  message: string
  created_at: string
}

interface Session {
  id: number
  status: string
  admin_username: string | null
  admin_online: boolean
}

async function askGroq(userMessage: string, history: ChatMessage[]): Promise<string> {
  const messages: any[] = [{ role: "system", content: SYSTEM_PROMPT }]
  const recent = history.slice(-8)
  for (const msg of recent) {
    messages.push({ role: msg.from === "user" ? "user" : "assistant", content: msg.text })
  }
  messages.push({ role: "user", content: userMessage })

  const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${GROQ_KEY}`,
    },
    body: JSON.stringify({
      model: "llama-3.1-8b-instant",
      messages,
      temperature: 0.7,
      max_tokens: 600,
    }),
  })
  const data = await res.json()
  if (!res.ok) throw new Error(data.error?.message || `HTTP ${res.status}`)
  const text = data.choices?.[0]?.message?.content
  if (!text) throw new Error("Response kosong dari AI")
  return text
}

// ─── AI Chat Screen ────────────────────────────────────────────────────────────
function AIChat({ onSwitchToAdmin }: { onSwitchToAdmin: () => void }) {
  const { user } = useAuth()
  const [messages, setMessages] = useState<ChatMessage[]>([{
    id: "0",
    from: "ai",
    text: `Halo ${user?.username}! 👋 Saya RANU, asisten AI RakyatNusantara.\n\nSaya siap membantu pertanyaan seputar laporan pengaduan, fitur aplikasi, atau hal lainnya. Silakan tanya apa saja!`,
    time: new Date(),
  }])
  const [input, setInput] = useState("")
  const [loading, setLoading] = useState(false)
  const [stats, setStats] = useState({ total: 0, pending: 0, selesai: 0 })
  const flatListRef = useRef<FlatList>(null)

  useEffect(() => {
    api.get("/laporan/my").then(r => {
      const data = r.data
      setStats({
        total: data.length,
        pending: data.filter((l: any) => ["masuk", "pending"].includes(l.status)).length,
        selesai: data.filter((l: any) => l.status === "selesai").length,
      })
    }).catch(() => {})
  }, [])

  const sendMessage = async (text: string) => {
    if (!text.trim() || loading) return
    const userMsg: ChatMessage = { id: Date.now().toString(), from: "user", text, time: new Date() }
    const updated = [...messages, userMsg]
    setMessages(updated)
    setInput("")
    setLoading(true)
    try {
      const reply = await askGroq(text, updated.slice(1, -1))
      setMessages(prev => [...prev, { id: Date.now().toString(), from: "ai", text: reply, time: new Date() }])
    } catch (err: any) {
      const isRateLimit = err.message?.includes("429") || err.message?.includes("Too Many")
      setMessages(prev => [...prev, {
        id: Date.now().toString(),
        from: "ai",
        text: isRateLimit
          ? "Mohon tunggu sebentar, saya sedang sibuk. Coba lagi dalam 1-2 menit ya! 🙏"
          : "Maaf, saya sedang mengalami gangguan. Coba lagi beberapa saat.",
        isError: true,
        time: new Date(),
      }])
    } finally {
      setLoading(false)
      setTimeout(() => flatListRef.current?.scrollToEnd({ animated: true }), 100)
    }
  }

  const fmt = (d: Date) => d.toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" })

  return (
    <KeyboardAvoidingView style={s.container}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
      keyboardVerticalOffset={Platform.OS === "ios" ? 90 : 0}>

      {/* Header */}
      <View style={s.header}>
        <View style={s.aiDot} />
        <View style={{ flex: 1 }}>
          <Text style={s.headerTitle}>RANU · Asisten AI</Text>
          <Text style={s.headerSub}>Powered by Groq AI · Online</Text>
        </View>
        <TouchableOpacity style={s.btnReset}
          onPress={() => setMessages([{ id: "0", from: "ai", text: "Percakapan direset. Ada yang bisa saya bantu?", time: new Date() }])}>
          <Text style={s.btnResetText}>🗑 Reset</Text>
        </TouchableOpacity>
      </View>

      {/* Stats */}
      <View style={s.statsRow}>
        {[
          { label: "Total Laporan", value: stats.total, color: "#ffffff" },
          { label: "Diproses", value: stats.pending, color: "#fbbf24" },
          { label: "Selesai", value: stats.selesai, color: "#2dd4bf" },
        ].map(item => (
          <View key={item.label} style={s.statBox}>
            <Text style={[s.statVal, { color: item.color }]}>{item.value}</Text>
            <Text style={s.statLbl}>{item.label}</Text>
          </View>
        ))}
      </View>

      {/* Messages */}
      <FlatList
        ref={flatListRef}
        data={messages}
        keyExtractor={m => m.id}
        contentContainerStyle={{ padding: 16, paddingBottom: 8 }}
        onContentSizeChange={() => flatListRef.current?.scrollToEnd({ animated: false })}
        renderItem={({ item }) => (
          <View style={[s.msgRow, item.from === "user" ? s.msgRowMe : s.msgRowOther]}>
            {item.from === "ai" && (
              <View style={s.aiAvatar}><Text style={{ fontSize: 14 }}>🤖</Text></View>
            )}
            <View style={[s.bubble,
              item.from === "user" ? s.bubbleMe :
              item.isError ? s.bubbleError : s.bubbleAI]}>
              <Text style={[s.bubbleText, item.from === "user" && s.bubbleTextMe]}>
                {item.text}
              </Text>
              <Text style={[s.msgTime, item.from === "user" && s.msgTimeMe]}>
                {fmt(item.time)}
              </Text>
            </View>
          </View>
        )}
        ListFooterComponent={loading ? (
          <View style={s.msgRowOther}>
            <View style={s.aiAvatar}><Text style={{ fontSize: 14 }}>🤖</Text></View>
            <View style={s.bubbleAI}>
              <ActivityIndicator color="#1a56db" size="small" />
              <Text style={{ color: "#64748b", fontSize: 11, marginTop: 4 }}>RANU sedang berpikir...</Text>
            </View>
          </View>
        ) : null}
      />

      {/* Suggestions */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false}
        style={{ height: 42, marginBottom: 2 }}
        contentContainerStyle={{ paddingHorizontal: 16, gap: 8, flexDirection: "row", alignItems: "center" }}>
        {SUGGESTIONS.map(sg => (
          <TouchableOpacity key={sg} style={s.suggestionChip}
            onPress={() => sendMessage(sg)} disabled={loading}>
            <Text style={s.suggestionText}>{sg}</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      {/* Input */}
      <View style={s.inputWrap}>
        <TextInput style={s.input} placeholder="Tanya RANU..."
          placeholderTextColor="#64748b" value={input}
          onChangeText={setInput}
          onSubmitEditing={() => sendMessage(input)}
          returnKeyType="send"
          editable={!loading} />
        <TouchableOpacity style={[s.sendBtn, (!input.trim() || loading) && { opacity: 0.4 }]}
          onPress={() => sendMessage(input)} disabled={!input.trim() || loading}>
          <Text style={{ color: "#ffffff", fontSize: 16 }}>➤</Text>
        </TouchableOpacity>
      </View>

      {/* Butuh Admin */}
      <TouchableOpacity style={s.adminBanner} onPress={onSwitchToAdmin}>
        <Text style={s.adminBannerText}>💬  Butuh bantuan admin langsung? Klik di sini</Text>
      </TouchableOpacity>
    </KeyboardAvoidingView>
  )
}

// ─── Live Chat Screen ──────────────────────────────────────────────────────────
function LiveChat({ onBack }: { onBack: () => void }) {
  const { user } = useAuth()
  const [session, setSession] = useState<Session | null>(null)
  const [messages, setMessages] = useState<LiveMessage[]>([])
  const [text, setText] = useState("")
  const [loading, setLoading] = useState(true)
  const [sending, setSending] = useState(false)
  const [refreshing, setRefreshing] = useState(false)
  const flatListRef = useRef<FlatList>(null)
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null)

  const fetchSession = useCallback(async (silent = false) => {
    if (!silent) setLoading(true)
    try {
      const res = await api.get("/chat/my-session")
      setSession(res.data)
      if (res.data?.id) {
        const msgs = await api.get(`/chat/sessions/${res.data.id}/messages`)
        setMessages(msgs.data)
        await api.patch(`/chat/sessions/${res.data.id}/read`).catch(() => {})
        if (!silent) setTimeout(() => flatListRef.current?.scrollToEnd({ animated: false }), 100)
      }
    } catch (err: any) {
      if (err.response?.status === 404 || !err.response) setSession(null)
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }, [])

  useEffect(() => {
    fetchSession()
    intervalRef.current = setInterval(() => fetchSession(true), 5000)
    return () => { if (intervalRef.current) clearInterval(intervalRef.current) }
  }, [fetchSession])

  const handleStartSession = async () => {
    try {
      const res = await api.post("/chat/sessions")
      setSession(res.data)
      const msgs = await api.get(`/chat/sessions/${res.data.id}/messages`)
      setMessages(msgs.data)
    } catch (err: any) {
      Alert.alert("Gagal", err.response?.data?.message || "Gagal membuat sesi chat")
    }
  }

  const handleSend = async () => {
    if (!text.trim() || !session) return
    setSending(true)
    const msgText = text.trim()
    setText("")
    try {
      await api.post(`/chat/sessions/${session.id}/messages`, { message: msgText })
      const msgs = await api.get(`/chat/sessions/${session.id}/messages`)
      setMessages(msgs.data)
      setTimeout(() => flatListRef.current?.scrollToEnd({ animated: true }), 100)
    } catch {
      Alert.alert("Gagal", "Gagal kirim pesan")
      setText(msgText)
    } finally { setSending(false) }
  }

  const fmt = (d: string) => d ? new Date(d).toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" }) : ""

  if (loading) return (
    <View style={{ flex: 1, backgroundColor: colors.bg, justifyContent: "center", alignItems: "center" }}>
      <ActivityIndicator color={colors.primary} size="large" />
    </View>
  )

  return (
    <KeyboardAvoidingView style={s.container}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
      keyboardVerticalOffset={Platform.OS === "ios" ? 90 : 0}>

      {/* Header */}
      <View style={s.header}>
        <TouchableOpacity onPress={onBack} style={s.backBtn}>
          <Text style={s.backText}>← AI</Text>
        </TouchableOpacity>
        <View style={[s.onlineDot, { backgroundColor: session?.admin_online ? "#22c55e" : "#475569" }]} />
        <View style={{ flex: 1 }}>
          <Text style={s.headerTitle}>
            {session?.admin_username ?? "Menunggu admin..."}
          </Text>
          <Text style={s.headerSub}>
            {!session ? "Belum ada sesi" :
              session.status !== "open" ? "Sesi ditutup" :
              session.admin_online ? "Admin online" : "Admin offline"}
          </Text>
        </View>
      </View>

      {/* Belum ada sesi */}
      {!session ? (
        <View style={s.noSession}>
          <Text style={s.noSessionIcon}>💬</Text>
          <Text style={s.noSessionTitle}>Hubungi Admin</Text>
          <Text style={s.noSessionDesc}>
            Mulai percakapan langsung dengan admin kami untuk mendapatkan bantuan lebih lanjut.
          </Text>
          <TouchableOpacity style={s.btnStartSession} onPress={handleStartSession}>
            <Text style={s.btnStartSessionText}>Mulai Chat dengan Admin</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <>
          {!session.admin_username && session.status === "open" && (
            <View style={s.waitBanner}>
              <Text style={s.waitText}>⏳ Menunggu admin tersedia...</Text>
            </View>
          )}

          <FlatList
            ref={flatListRef}
            data={messages}
            keyExtractor={m => String(m.id)}
            contentContainerStyle={{ padding: 16, paddingBottom: 8 }}
            refreshControl={<RefreshControl refreshing={refreshing}
              onRefresh={() => { setRefreshing(true); fetchSession() }} tintColor={colors.primary} />}
            onContentSizeChange={() => flatListRef.current?.scrollToEnd({ animated: false })}
            ListEmptyComponent={<Text style={s.emptyChat}>Belum ada pesan. Mulai percakapan!</Text>}
            renderItem={({ item }) => {
              const isMe = item.sender_id === user?.id
              const isAdmin = item.sender_role === "admin" || item.sender_role === "super_admin"
              return (
                <View style={[s.msgRow, isMe ? s.msgRowMe : s.msgRowOther]}>
                  {!isMe && (
                    <View style={[s.aiAvatar, isAdmin && { backgroundColor: "#3d0f3d" }]}>
                      <Text style={{ fontSize: 12 }}>{isAdmin ? "👨‍💼" : "👤"}</Text>
                    </View>
                  )}
                  <View style={[s.bubble, isMe ? s.bubbleMe : s.bubbleAI]}>
                    {!isMe && (
                      <Text style={[s.bubbleSender, isAdmin && { color: "#e879f9" }]}>
                        {item.sender_username}{isAdmin ? " · Admin" : ""}
                      </Text>
                    )}
                    <Text style={[s.bubbleText, isMe && s.bubbleTextMe]}>{item.message}</Text>
                    <Text style={[s.msgTime, isMe && s.msgTimeMe]}>{fmt(item.created_at)}</Text>
                  </View>
                </View>
              )
            }}
          />

          {session.status !== "open" ? (
            <View style={s.closedBanner}>
              <Text style={s.closedText}>Sesi telah ditutup oleh admin</Text>
              <TouchableOpacity style={s.btnNewSession} onPress={handleStartSession}>
                <Text style={s.btnNewSessionText}>Buat Sesi Baru</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <View style={s.inputWrap}>
              <TextInput style={s.input} placeholder="Ketik pesan..."
                placeholderTextColor="#64748b" value={text}
                onChangeText={setText} multiline maxLength={500} />
              <TouchableOpacity style={[s.sendBtn, (!text.trim() || sending) && { opacity: 0.4 }]}
                onPress={handleSend} disabled={!text.trim() || sending}>
                <Text style={{ color: "#000000", fontSize: 16 }}>{sending ? "⏳" : "➤"}</Text>
              </TouchableOpacity>
            </View>
          )}
        </>
      )}
    </KeyboardAvoidingView>
  )
}

// ─── Main Export ───────────────────────────────────────────────────────────────
export default function ChatScreen() {
  const [mode, setMode] = useState<"ai" | "live">("ai")
  return mode === "ai"
    ? <AIChat onSwitchToAdmin={() => setMode("live")} />
    : <LiveChat onBack={() => setMode("ai")} />
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  header: {
    flexDirection: "row", alignItems: "center", gap: 10,
    padding: 16, backgroundColor: colors.surface,
    borderBottomWidth: 1, borderBottomColor: colors.border,
  },
  aiDot: { width: 10, height: 10, borderRadius: 5, backgroundColor: colors.success },
  onlineDot: { width: 10, height: 10, borderRadius: 5 },
  backBtn: { paddingRight: 4 },
  backText: { color: colors.primary, fontSize: 13, fontWeight: "700" },
  headerTitle: { color: colors.textPrimary, fontSize: 15, fontWeight: "700" },
  headerSub: { color: colors.textMuted, fontSize: 11, marginTop: 1 },
  btnReset: { backgroundColor: colors.surfaceAlt, borderWidth: 1, borderColor: colors.border, paddingHorizontal: 10, paddingVertical: 5, borderRadius: 8 },
  btnResetText: { color: colors.textSecondary, fontSize: 11 },
  statsRow: { flexDirection: "row", gap: 8, padding: 12 },
  statBox: { flex: 1, backgroundColor: colors.surface, borderRadius: 10, padding: 10, alignItems: "center", borderWidth: 1, borderColor: colors.border },
  statVal: { fontSize: 20, fontWeight: "800" },
  statLbl: { color: colors.textMuted, fontSize: 9, marginTop: 2, textAlign: "center" },
  msgRow: { flexDirection: "row", marginBottom: 10, maxWidth: "85%" },
  msgRowMe: { alignSelf: "flex-end", flexDirection: "row-reverse" },
  msgRowOther: { alignSelf: "flex-start" },
  aiAvatar: { width: 30, height: 30, borderRadius: 15, backgroundColor: colors.primaryBg, borderWidth: 1, borderColor: colors.primaryBorder, alignItems: "center", justifyContent: "center", marginHorizontal: 6, marginTop: 12 },
  bubble: { padding: 10, borderRadius: 16, maxWidth: "90%" },
  bubbleAI: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderTopLeftRadius: 4 },
  bubbleMe: { backgroundColor: colors.primary, borderTopRightRadius: 4 },
  bubbleError: { backgroundColor: colors.dangerBg, borderWidth: 1, borderColor: colors.dangerBorder, borderTopLeftRadius: 4 },
  bubbleSender: { color: colors.textSecondary, fontSize: 10, fontWeight: "600", marginBottom: 3 },
  bubbleText: { color: colors.textLabel, fontSize: 14, lineHeight: 20 },
  bubbleTextMe: { color: "#000000" },
  msgTime: { color: colors.textMuted, fontSize: 9, marginTop: 4 },
  msgTimeMe: { textAlign: "right", color: "#00000066" },
  suggestionChip: { height: 30, paddingHorizontal: 12, borderRadius: 15, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, justifyContent: "center" },
  suggestionText: { color: colors.textSecondary, fontSize: 11 },
  inputWrap: { flexDirection: "row", gap: 8, padding: 12, backgroundColor: colors.surface, borderTopWidth: 1, borderTopColor: colors.border },
  input: { flex: 1, backgroundColor: colors.inputBg, borderRadius: 20, paddingHorizontal: 16, paddingVertical: 10, color: colors.textPrimary, fontSize: 14, borderWidth: 1, borderColor: colors.inputBorder, maxHeight: 100 },
  sendBtn: { width: 44, height: 44, backgroundColor: colors.primary, borderRadius: 22, justifyContent: "center", alignItems: "center" },
  adminBanner: { backgroundColor: colors.primaryBg, borderTopWidth: 1, borderTopColor: colors.primaryBorder, padding: 12, alignItems: "center" },
  adminBannerText: { color: colors.primary, fontSize: 13, fontWeight: "700" },
  // Live chat
  noSession: { flex: 1, justifyContent: "center", alignItems: "center", padding: 32 },
  noSessionIcon: { fontSize: 56, marginBottom: 16 },
  noSessionTitle: { color: colors.textPrimary, fontSize: 20, fontWeight: "700", marginBottom: 8 },
  noSessionDesc: { color: colors.textMuted, fontSize: 14, textAlign: "center", lineHeight: 22, marginBottom: 24 },
  btnStartSession: { backgroundColor: colors.primary, paddingHorizontal: 24, paddingVertical: 14, borderRadius: 14 },
  btnStartSessionText: { color: "#000000", fontWeight: "800", fontSize: 15 },
  waitBanner: { backgroundColor: "#1a2e1a", padding: 10, alignItems: "center" },
  waitText: { color: "#4ade80", fontSize: 12 },
  emptyChat: { color: colors.textMuted, textAlign: "center", marginTop: 40, fontSize: 13 },
  closedBanner: { backgroundColor: colors.surface, padding: 16, alignItems: "center", gap: 10, borderTopWidth: 1, borderTopColor: colors.border },
  closedText: { color: colors.danger, fontSize: 13 },
  btnNewSession: { backgroundColor: colors.primary, paddingHorizontal: 20, paddingVertical: 8, borderRadius: 10 },
  btnNewSessionText: { color: "#000000", fontWeight: "800", fontSize: 13 },
})
