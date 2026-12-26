import { useState } from "react"
import { Image, KeyboardAvoidingView, StyleSheet, Text, TextInput, View } from "react-native"
import { supabase } from "./supabase"
import { Button, colors } from "./ui"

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
    <KeyboardAvoidingView behavior="padding" style={styles.screen}>
      <Image source={require("../assets/icon.png")} style={styles.logo} />
      <Text style={styles.title}>Mini Bunny Admin</Text>
      <View style={{ gap: 12, alignSelf: "stretch" }}>
        <TextInput style={styles.input} accessibilityLabel="Email" placeholder="Email" placeholderTextColor={colors.muted} autoCapitalize="none" autoComplete="email" keyboardType="email-address" value={email} onChangeText={setEmail} />
        <TextInput style={styles.input} accessibilityLabel="Password" placeholder="Password" placeholderTextColor={colors.muted} secureTextEntry autoComplete="password" value={password} onChangeText={setPassword} onSubmitEditing={submit} />
        {!!(error || message) && <Text style={{ color: colors.red }}>{error || message}</Text>}
        <Button title="Sign in" onPress={submit} busy={busy} disabled={!email || !password} />
      </View>
    </KeyboardAvoidingView>
  )
}

const styles = StyleSheet.create({
  screen: { flex: 1, alignItems: "center", justifyContent: "center", padding: 28, gap: 16 },
  logo: { width: 84, height: 84, borderRadius: 20 },
  title: { fontSize: 22, fontWeight: "800", color: colors.navy },
  input: { minHeight: 50, borderWidth: 1, borderColor: colors.line, borderRadius: 14, paddingHorizontal: 14, backgroundColor: colors.card, color: colors.navy, fontSize: 16 },
})
