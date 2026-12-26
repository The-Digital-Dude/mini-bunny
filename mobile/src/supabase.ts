import "react-native-url-polyfill/auto"
import * as SecureStore from "expo-secure-store"
import { createClient } from "@supabase/supabase-js"
import { SUPABASE_ANON_KEY, SUPABASE_URL } from "./config"

// The sign-in is larger than one secure entry may be, so it is kept in pieces.
const SIZE = 1800
const storage = {
  async getItem(key: string) {
    const count = Number(await SecureStore.getItemAsync(`${key}.n`))
    if (!count) return null
    const parts = await Promise.all(Array.from({ length: count }, (_, i) => SecureStore.getItemAsync(`${key}.${i}`)))
    return parts.some((p) => p === null) ? null : parts.join("")
  },
  async setItem(key: string, value: string) {
    const count = Math.ceil(value.length / SIZE)
    for (let i = 0; i < count; i++) await SecureStore.setItemAsync(`${key}.${i}`, value.slice(i * SIZE, (i + 1) * SIZE))
    await SecureStore.setItemAsync(`${key}.n`, String(count))
  },
  async removeItem(key: string) {
    const count = Number(await SecureStore.getItemAsync(`${key}.n`))
    await SecureStore.deleteItemAsync(`${key}.n`)
    for (let i = 0; i < count; i++) await SecureStore.deleteItemAsync(`${key}.${i}`)
  },
}

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
  auth: { storage, persistSession: true, autoRefreshToken: true, detectSessionInUrl: false },
})
