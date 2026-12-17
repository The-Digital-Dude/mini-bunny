"use client"

import { createContext, useContext } from "react"

export type StoreInfo = {
  whatsapp: string
  deliveryDhaka: string
  deliveryOutside: string
  ages: { code: string; label: string; note: string }[]
  giftWrap: { enabled: boolean; charge: number; text: string; messages: string[] }
  providers: ("google" | "facebook")[]
  signIn: { loginImage: string; loginTitle: string; loginText: string; registerImage: string; registerTitle: string; registerText: string }
}

const Ctx = createContext<StoreInfo>({
  whatsapp: "", deliveryDhaka: "", deliveryOutside: "", ages: [],
  giftWrap: { enabled: false, charge: 0, text: "", messages: [] },
  providers: [],
  signIn: { loginImage: "", loginTitle: "", loginText: "", registerImage: "", registerTitle: "", registerText: "" },
})

export const useStoreInfo = () => useContext(Ctx)

export function StoreInfoProvider({ value, children }: { value: StoreInfo; children: React.ReactNode }) {
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}
