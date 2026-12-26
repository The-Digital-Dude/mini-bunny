import { useState } from "react"
import { Image, KeyboardAvoidingView, View } from "react-native"
import { supabase } from "./supabase"
import { Button, colors, Field, T } from "./ui"

export default function SignIn({ message }: { message: string }) {
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState("")

  async function submit() {
    setBusy(true)
    setError("")
    const { error: failed } = await supabase.auth.signInWithPassword({ email: email.trim(), password })
    if (failed) setError(failed.message)
    setBusy(false)
  }

  return (
    <KeyboardAvoidingView behavior="padding" style={{ flex: 1, backgroundColor: colors.brand, justifyContent: "flex-end" }}>
      <View style={{ alignItems: "center", gap: 10, paddingVertical: 36 }}>
        <Image source={require("../assets/icon.png")} style={{ width: 92, height: 92, borderRadius: 26 }} />
        <T w="display" size={26} color="#fff">Mini Bunny Admin</T>
      </View>
      <View style={{ backgroundColor: colors.paper, borderTopLeftRadius: 28, borderTopRightRadius: 28, padding: 24, paddingBottom: 44, gap: 12 }}>
        <Field label="Email" autoCapitalize="none" autoComplete="email" keyboardType="email-address" value={email} onChangeText={setEmail} />
        <Field label="Password" secureTextEntry autoComplete="password" value={password} onChangeText={setPassword} onSubmitEditing={submit} />
        {!!(error || message) && <T color={colors.red}>{error || message}</T>}
        <Button title="Sign in" onPress={submit} busy={busy} disabled={!email || !password} />
      </View>
    </KeyboardAvoidingView>
  )
}
