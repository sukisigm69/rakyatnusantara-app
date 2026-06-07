// ─── RakyatNusantara Theme ────────────────────────────────────────────────────
// Warna dominan: biru navy gelap + oranye emas sebagai accent

export const colors = {
  // Background
  bg:          "#0a1628",   // background utama (navy sangat gelap)
  surface:     "#0f2140",   // card/surface (navy gelap)
  surfaceAlt:  "#162b52",   // card alternatif sedikit lebih terang
  border:      "#1e3a6e",   // border umum
  borderLight: "#243d6a",   // border lebih terang

  // Primary (oranye emas)
  primary:     "#f59e0b",   // accent utama
  primaryDark: "#d97706",   // primary hover/pressed
  primaryBg:   "#f59e0b20", // primary background transparan
  primaryBorder:"#f59e0b44",// primary border transparan

  // Text
  textPrimary:   "#ffffff",
  textSecondary: "#94a3b8",
  textMuted:     "#4e6b9e",
  textLabel:     "#cbd5e1",

  // Input
  inputBg:     "#162b52",
  inputBorder: "#1e3a6e",

  // Status colors (tetap sama supaya badge terbaca)
  statusMasuk:    { bg: "#1e3a5f", color: "#60a5fa" },
  statusPending:  { bg: "#3d2e00", color: "#fbbf24" },
  statusApproved: { bg: "#0d3320", color: "#34d399" },
  statusRejected: { bg: "#3d0f0f", color: "#f87171" },
  statusSelesai:  { bg: "#0d3333", color: "#2dd4bf" },

  // Priority colors
  priorityTinggi: { bg: "#3d0f0f", color: "#f87171" },
  prioritySedang: { bg: "#3d2e00", color: "#fbbf24" },
  priorityRendah: { bg: "#0d3320", color: "#34d399" },

  // Semantic
  danger:      "#ef4444",
  dangerBg:    "#ef444415",
  dangerBorder:"#ef444450",
  success:     "#22c55e",
  warning:     "#f59e0b",

  // Overlay
  overlay:     "#00000090",
}

export const radius = {
  sm:  8,
  md:  12,
  lg:  16,
  xl:  20,
  full: 999,
}

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
}
