import { Tabs } from "expo-router"
import { Text, StyleSheet } from "react-native"
import { useAuth } from "../../context/AuthContext"
import { useState, useEffect, useCallback } from "react"
import api from "../../api/axios"
import { colors } from "../../theme"

function useUnreadCount(isAdmin: boolean) {
  const [count, setCount] = useState(0)
  const fetch = useCallback(async () => {
    if (!isAdmin) return
    try {
      const res = await api.get("/chat/sessions")
      const total = res.data.reduce((sum: number, s: any) => sum + (s.unread_admin || 0), 0)
      setCount(total)
    } catch {}
  }, [isAdmin])
  useEffect(() => {
    fetch()
    const interval = setInterval(fetch, 10000)
    return () => clearInterval(interval)
  }, [fetch])
  return count
}

export default function TabLayout() {
  const { user } = useAuth()
  const isAdmin = user?.role === "admin" || user?.role === "super_admin"
  const isSuperAdmin = user?.role === "super_admin"
  const unreadInbox = useUnreadCount(isAdmin)

  return (
    <Tabs screenOptions={{
      headerShown: false,
      tabBarStyle: styles.tabBar,
      tabBarActiveTintColor: colors.primary,
      tabBarInactiveTintColor: colors.textMuted,
      tabBarLabelStyle: { fontSize: 10, fontWeight: "600" },
    }}>
      <Tabs.Screen name="index" options={{
        title: "Dashboard",
        tabBarIcon: ({ color }) => <Text style={{ fontSize: 18, color }}>🏠</Text>,
      }} />
      <Tabs.Screen name="buat" options={{ href: null }} />
      <Tabs.Screen name="history" options={{
        title: "Riwayat", href: isAdmin ? null : undefined,
        tabBarIcon: ({ color }) => <Text style={{ fontSize: 18, color }}>📋</Text>,
      }} />
      <Tabs.Screen name="chat" options={{
        title: "Tanya AI", href: isAdmin ? null : undefined,
        tabBarIcon: ({ color }) => <Text style={{ fontSize: 18, color }}>💬</Text>,
      }} />
      <Tabs.Screen name="inbox" options={{
        title: "Inbox", href: !isAdmin ? null : undefined,
        tabBarIcon: ({ color }) => <Text style={{ fontSize: 18, color }}>📩</Text>,
        tabBarBadge: unreadInbox > 0 ? unreadInbox : undefined,
        tabBarBadgeStyle: { backgroundColor: colors.danger, fontSize: 10 },
      }} />
      <Tabs.Screen name="kategori" options={{
        title: "Kategori", href: !isSuperAdmin ? null : undefined,
        tabBarIcon: ({ color }) => <Text style={{ fontSize: 18, color }}>🏷️</Text>,
      }} />
      <Tabs.Screen name="users" options={{
        title: "Users", href: !isSuperAdmin ? null : undefined,
        tabBarIcon: ({ color }) => <Text style={{ fontSize: 18, color }}>👥</Text>,
      }} />
      <Tabs.Screen name="profile" options={{
        title: "Profil",
        tabBarIcon: ({ color }) => <Text style={{ fontSize: 18, color }}>👤</Text>,
      }} />
    </Tabs>
  )
}

const styles = StyleSheet.create({
  tabBar: {
    backgroundColor: colors.surface,
    borderTopColor: colors.border,
    height: 60,
    paddingBottom: 6,
  },
})
