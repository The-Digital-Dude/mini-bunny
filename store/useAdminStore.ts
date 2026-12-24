import { create } from "zustand"

export interface AdminBadges {
  pendingOrders: number
  stockAlerts: number
  outOfStock: number
  lowStock: number
  pendingReturns: number
  pendingGiftCards: number
  inbox: number
  totalAlerts: number
}

interface AdminStore {
  isSidebarCollapsed: boolean
  toggleSidebar: () => void
  setSidebarCollapsed: (val: boolean) => void
  isCommandPaletteOpen: boolean
  setCommandPaletteOpen: (val: boolean) => void
  badges: AdminBadges
  setBadges: (badges: Partial<AdminBadges>) => void
  notifications: any[]
  setNotifications: (notifs: any[]) => void
  fetchBadges: () => Promise<void>
  sound?: boolean
}

export const useAdminStore = create<AdminStore>((set) => ({
  isSidebarCollapsed: false,
  toggleSidebar: () =>
    set((state) => {
      const next = !state.isSidebarCollapsed
      if (typeof window !== "undefined") {
        try {
          localStorage.setItem("minibunny_admin_sidebar_collapsed", next ? "1" : "0")
        } catch {}
      }
      return { isSidebarCollapsed: next }
    }),
  setSidebarCollapsed: (val: boolean) => {
    if (typeof window !== "undefined") {
      try {
        localStorage.setItem("minibunny_admin_sidebar_collapsed", val ? "1" : "0")
      } catch {}
    }
    set({ isSidebarCollapsed: val })
  },
  isCommandPaletteOpen: false,
  setCommandPaletteOpen: (val: boolean) => set({ isCommandPaletteOpen: val }),
  badges: {
    pendingOrders: 0,
    stockAlerts: 0,
    outOfStock: 0,
    lowStock: 0,
    pendingReturns: 0,
    pendingGiftCards: 0,
    inbox: 0,
    totalAlerts: 0,
  },
  notifications: [],
  setNotifications: (notifications) => set({ notifications }),
  setBadges: (badges) =>
    set((state) => ({ badges: { ...state.badges, ...badges } })),
  fetchBadges: async () => {
    try {
      const res = await fetch("/api/admin/notifications")
      if (res.ok) {
        const data = await res.json()
        set({
          ...(data.badges ? { badges: data.badges } : {}),
          ...(data.notifications ? { notifications: data.notifications } : {}),
          ...(typeof data.sound === "boolean" ? { sound: data.sound } : {}),
        })
      }
    } catch (e) {
      console.warn("Failed to fetch admin badges:", e)
    }
  },
}))
