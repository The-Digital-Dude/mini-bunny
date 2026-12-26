import { useState } from "react"
import { ActivityIndicator, Image, Pressable, ScrollView, View } from "react-native"
import { choosePhotos, takePhoto } from "./photos"
import { uploadPhoto } from "./api"
import { colors, Icon, IconName, T, useToast } from "./ui"

/** Pictures with camera and gallery tiles. New ones are uploaded at once. */
export default function PhotoRow({ urls, onAdd, onRemove }: { urls: string[]; onAdd: (urls: string[]) => Promise<void> | void; onRemove: (url: string) => void }) {
  const [busy, setBusy] = useState("")
  const toast = useToast()

  async function add(key: string, pick: () => Promise<string[]>) {
    setBusy(key)
    try {
      const picked = await pick()
      const uploaded: string[] = []
      for (const uri of picked) uploaded.push(await uploadPhoto(uri))
      if (uploaded.length) {
        await onAdd(uploaded)
        toast(uploaded.length === 1 ? "Photo added" : `${uploaded.length} photos added`)
      }
    } catch (e: any) {
      toast(e.message, true)
    }
    setBusy("")
  }

  const tile = (key: string, icon: IconName, label: string, pick: () => Promise<string[]>) => (
    <Pressable accessibilityRole="button" accessibilityLabel={label} disabled={!!busy} onPress={() => add(key, pick)}
      style={{ width: 100, height: 100, borderRadius: 16, borderWidth: 2, borderStyle: "dashed", borderColor: colors.navySoft, backgroundColor: colors.card, alignItems: "center", justifyContent: "center", gap: 4 }}>
      {busy === key ? <ActivityIndicator color={colors.navy} /> : <><Icon name={icon} color={colors.navy} /><T size={12} color={colors.navy}>{label}</T></>}
    </Pressable>
  )

  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 10, paddingTop: 2 }}>
      {urls.map((u) => (
        <View key={u}>
          <Image source={{ uri: u }} style={{ width: 100, height: 100, borderRadius: 16, backgroundColor: colors.fur }} />
          <Pressable accessibilityRole="button" accessibilityLabel="Remove photo" onPress={() => onRemove(u)} hitSlop={8}
            style={{ position: "absolute", top: 5, right: 5, width: 28, height: 28, borderRadius: 14, backgroundColor: "rgba(16,36,58,0.75)", alignItems: "center", justifyContent: "center" }}>
            <Icon name="x" size={16} color="#fff" />
          </Pressable>
        </View>
      ))}
      {tile("camera", "camera", "Camera", takePhoto)}
      {tile("gallery", "image", "Gallery", choosePhotos)}
    </ScrollView>
  )
}
