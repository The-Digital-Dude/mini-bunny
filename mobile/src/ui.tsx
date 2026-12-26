import { ActivityIndicator, Pressable, StyleSheet, Text, TextInput, View, type TextInputProps } from "react-native"

export const colors = { navy: "#0d3b66", blue: "#1f74b2", bg: "#f7f6f3", card: "#ffffff", line: "#e6e2da", muted: "#667085", red: "#b42318" }

export const STATUS: Record<string, string> = {
  PENDING: "Pending", CONFIRMED: "Confirmed", PROCESSING: "Processing", PACKED: "Packed", SHIPPED: "Shipped",
  DELIVERED: "Delivered", PARTIALLY_DELIVERED: "Partly delivered", CANCELLED: "Cancelled", RETURNED: "Returned",
}
export const money = (n: number) => `৳${Math.round(n).toLocaleString("en-US")}`

/** Bangladesh time, whatever the phone is set to. */
export function when(iso: string) {
  const d = new Date(new Date(iso).getTime() + 6 * 3600_000)
  const month = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"][d.getUTCMonth()]
  const h = d.getUTCHours()
  return `${d.getUTCDate()} ${month}, ${h % 12 || 12}:${String(d.getUTCMinutes()).padStart(2, "0")} ${h < 12 ? "AM" : "PM"}`
}

export function Button({ title, onPress, tone = "primary", disabled, busy }: { title: string; onPress: () => void; tone?: "primary" | "plain" | "danger"; disabled?: boolean; busy?: boolean }) {
  const solid = tone === "primary"
  return (
    <Pressable accessibilityRole="button" onPress={onPress} disabled={disabled || busy}
      style={({ pressed }) => [styles.button, solid ? styles.solid : styles.plain, (pressed || disabled || busy) && { opacity: 0.6 }]}>
      {busy ? <ActivityIndicator color={solid ? "#fff" : colors.navy} /> : <Text style={[styles.buttonText, { color: solid ? "#fff" : tone === "danger" ? colors.red : colors.navy }]}>{title}</Text>}
    </Pressable>
  )
}

export function Card({ children }: { children: React.ReactNode }) {
  return <View style={styles.card}>{children}</View>
}

const styles = StyleSheet.create({
  label: { fontSize: 12, fontWeight: "700", color: colors.muted },
  input: { minHeight: 46, borderWidth: 1, borderColor: colors.line, borderRadius: 14, paddingHorizontal: 14, backgroundColor: colors.card, color: colors.navy, fontSize: 15 },
  chip: { minHeight: 40, paddingHorizontal: 14, borderRadius: 20, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.card, justifyContent: "center" },
  button: { minHeight: 48, borderRadius: 14, alignItems: "center", justifyContent: "center", paddingHorizontal: 16 },
  solid: { backgroundColor: colors.navy },
  plain: { borderWidth: 1, borderColor: colors.line, backgroundColor: colors.card },
  buttonText: { fontSize: 15, fontWeight: "700" },
  card: { backgroundColor: colors.card, borderRadius: 16, borderWidth: 1, borderColor: colors.line, padding: 14, gap: 8 },
})

export function Field({ label, ...props }: { label: string } & TextInputProps) {
  return (
    <View style={{ gap: 4 }}>
      <Text style={styles.label}>{label}</Text>
      <TextInput accessibilityLabel={label} placeholderTextColor={colors.muted} {...props} style={[styles.input, props.multiline && { minHeight: 90, textAlignVertical: "top", paddingTop: 12 }]} />
    </View>
  )
}

export function Chip({ title, on, onPress }: { title: string; on: boolean; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" accessibilityState={{ selected: on }} onPress={onPress} style={[styles.chip, on && { backgroundColor: colors.navy, borderColor: colors.navy }]}>
      <Text style={{ color: on ? "#fff" : colors.navy, fontWeight: "600" }}>{title}</Text>
    </Pressable>
  )
}
