import { useState } from "react"
import { Alert, Image, ScrollView, StyleSheet, View } from "react-native"
import { choosePhotos, takePhoto } from "./photos"
import { uploadPhoto } from "./api"
import { Button, colors } from "./ui"

/** Existing pictures plus camera and gallery buttons. New ones are uploaded at once. */
export default function PhotoRow({ urls, onAdd }: { urls: string[]; onAdd: (urls: string[]) => Promise<void> | void }) {
  const [busy, setBusy] = useState("")

  async function add(key: string, pick: () => Promise<string[]>) {
    setBusy(key)
    try {
      const picked = await pick()
      const uploaded: string[] = []
      for (const uri of picked) uploaded.push(await uploadPhoto(uri))
      if (uploaded.length) await onAdd(uploaded)
    } catch (e: any) {
      Alert.alert("Photo not added", e.message)
    }
    setBusy("")
  }

  return (
    <View style={{ gap: 8 }}>
      {urls.length > 0 && (
        <ScrollView horizontal contentContainerStyle={{ gap: 8 }}>
          {urls.map((u) => <Image key={u} source={{ uri: u }} style={styles.photo} />)}
        </ScrollView>
      )}
      <View style={{ flexDirection: "row", gap: 10 }}>
        <View style={{ flex: 1 }}><Button title="Take photo" tone="plain" busy={busy === "camera"} disabled={!!busy} onPress={() => add("camera", takePhoto)} /></View>
        <View style={{ flex: 1 }}><Button title="From gallery" tone="plain" busy={busy === "gallery"} disabled={!!busy} onPress={() => add("gallery", choosePhotos)} /></View>
      </View>
    </View>
  )
}

const styles = StyleSheet.create({ photo: { width: 90, height: 90, borderRadius: 12, backgroundColor: colors.line } })
