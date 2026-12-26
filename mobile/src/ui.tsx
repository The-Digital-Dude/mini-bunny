import { createContext, useCallback, useContext, useRef, useState, type ReactNode } from "react"
import { ActivityIndicator, KeyboardAvoidingView, Modal, Pressable, StyleSheet, Text, TextInput, View, type TextInputProps, type TextProps, type ViewStyle, type StyleProp } from "react-native"
import { useSafeAreaInsets } from "react-native-safe-area-context"
import { Feather } from "@expo/vector-icons"

export const colors = {
  paper: "#F2F6FA", card: "#FFFFFF", ink: "#10243A", muted: "#5B6B7F", line: "#E3EAF2",
  blue: "#1F74B2", navy: "#0D3B66", navySoft: "#BBD3EA", blush: "#F7A1B3", fur: "#FDF0E6",
  green: "#167A52", red: "#B4232F", pink: "#A32450",
  softBlue: "#E4F0FA", softGreen: "#E2F4EC", softRed: "#FCE9EB", softPink: "#FDE8EE",
}
export type IconName = keyof typeof Feather.glyphMap
export const Icon = ({ name, size = 22, color = colors.ink }: { name: IconName; size?: number; color?: string }) => <Feather name={name} size={size} color={color} />

// each weight is its own font file, so weight is chosen by family name
export const font = {
  body: "HindSiliguri_400Regular", medium: "HindSiliguri_500Medium", bold: "HindSiliguri_700Bold",
  display: "Nunito_900Black", head: "Nunito_800ExtraBold",
}

export function T({ w = "body", size = 15, color = colors.ink, style, ...props }: TextProps & { w?: keyof typeof font; size?: number; color?: string }) {
  return <Text {...props} style={[{ fontFamily: font[w], fontSize: size, color }, style]} />
}

export const STATUS: Record<string, string> = {
  PENDING: "New", CONFIRMED: "Confirmed", PROCESSING: "Processing", PACKED: "Packed", SHIPPED: "With courier",
  DELIVERED: "Delivered", PARTIALLY_DELIVERED: "Partly delivered", CANCELLED: "Cancelled", RETURNED: "Returned",
}
export const money = (n: number) => `৳${Math.round(n).toLocaleString("en-US")}`

const bd = (iso: string | number) => new Date(new Date(iso).getTime() + 6 * 3600_000)
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"]
const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"]
/** Bangladesh time, whatever the phone is set to. */
export function time(iso: string) {
  const d = bd(iso), h = d.getUTCHours()
  return `${h % 12 || 12}:${String(d.getUTCMinutes()).padStart(2, "0")} ${h < 12 ? "AM" : "PM"}`
}
export function day(iso: string) {
  const d = bd(iso), key = d.toISOString().slice(0, 10)
  if (key === bd(Date.now()).toISOString().slice(0, 10)) return "Today"
  if (key === bd(Date.now() - 86_400_000).toISOString().slice(0, 10)) return "Yesterday"
  return `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]}`
}
export const todayLong = () => { const d = bd(Date.now()); return `${DAYS[d.getUTCDay()]} ${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]}` }
export const when = (iso: string) => `${day(iso)}, ${time(iso)}`

/** The navy bar at the top of every screen. */
export function Header({ title, sub, onBack, action, children }: { title: string; sub?: string; onBack?: () => void; action?: ReactNode; children?: ReactNode }) {
  const top = useSafeAreaInsets().top
  return (
    <View style={{ backgroundColor: colors.navy, paddingTop: top + 8, borderBottomLeftRadius: 26, borderBottomRightRadius: 26 }}>
      <View style={styles.headRow}>
        {onBack && <RoundButton icon="chevron-left" label="Back" onPress={onBack} />}
        <View style={{ flex: 1 }}>
          <T w="display" size={24} color="#fff" numberOfLines={1}>{title}</T>
          {!!sub && <T size={13} color={colors.navySoft}>{sub}</T>}
        </View>
        {action}
      </View>
      {children}
    </View>
  )
}

export function RoundButton({ icon, label, onPress, dot }: { icon: IconName; label: string; onPress: () => void; dot?: boolean }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} style={({ pressed }) => [styles.round, pressed && { opacity: 0.6 }]}>
      <Icon name={icon} color="#fff" />
      {dot && <View style={styles.dot} />}
    </Pressable>
  )
}

export function Button({ title, onPress, tone = "primary", icon, disabled, busy, style }: { title: string; onPress: () => void; tone?: "primary" | "plain" | "soft" | "danger"; icon?: IconName; disabled?: boolean; busy?: boolean; style?: StyleProp<ViewStyle> }) {
  const fg = tone === "primary" ? "#fff" : tone === "danger" ? colors.red : colors.navy
  return (
    <Pressable accessibilityRole="button" onPress={onPress} disabled={disabled || busy}
      style={({ pressed }) => [styles.button, tone === "primary" ? { backgroundColor: colors.navy } : tone === "soft" ? { backgroundColor: colors.softBlue } : styles.outline, (pressed || disabled || busy) && { opacity: 0.55 }, style]}>
      {busy ? <ActivityIndicator color={fg} /> : <>{icon && <Icon name={icon} size={19} color={fg} />}<T w="bold" color={fg}>{title}</T></>}
    </Pressable>
  )
}

export const Card = ({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) => <View style={[styles.card, style]}>{children}</View>

const TONES = { new: [colors.softPink, colors.pink], ok: [colors.softBlue, colors.navy], done: [colors.softGreen, colors.green], bad: [colors.softRed, colors.red] }
export type Tone = keyof typeof TONES
export const Tag = ({ text, tone }: { text: string; tone: Tone }) => (
  <View style={[styles.tag, { backgroundColor: TONES[tone][0] }]}><T w="bold" size={12} color={TONES[tone][1]}>{text}</T></View>
)
export const statusTone = (s: string): Tone => (s === "PENDING" ? "new" : s === "DELIVERED" ? "done" : s === "CANCELLED" || s === "RETURNED" ? "bad" : "ok")

const STEP: Record<string, number> = { PENDING: 1, CONFIRMED: 2, PROCESSING: 2, PACKED: 3, SHIPPED: 4, DELIVERED: 5, PARTIALLY_DELIVERED: 5, RETURNED: 4, CANCELLED: 1 }
const STEPS = ["New", "Confirmed", "Packed", "Courier", "Done"]
/** Where the parcel is, in five steps. */
export function Track({ status, labels }: { status: string; labels?: boolean }) {
  const n = STEP[status] ?? 0
  const on = statusTone(status) === "bad" ? colors.red : colors.blue
  return (
    <View accessibilityLabel={`Progress: ${STATUS[status] ?? status}`}>
      <View style={{ flexDirection: "row", gap: 4 }}>
        {STEPS.map((s, i) => <View key={s} style={{ flex: 1, height: 5, borderRadius: 5, backgroundColor: i < n ? on : colors.line }} />)}
      </View>
      {labels && (
        <View style={{ flexDirection: "row", justifyContent: "space-between", marginTop: 6 }}>
          {STEPS.map((s, i) => <T key={s} size={11} w={i === n - 1 ? "bold" : "body"} color={i === n - 1 ? on : colors.muted}>{s}</T>)}
        </View>
      )}
    </View>
  )
}

export function Chip({ title, on, onPress, disabled }: { title: string; on?: boolean; onPress: () => void; disabled?: boolean }) {
  return (
    <Pressable accessibilityRole="button" accessibilityState={{ selected: !!on, disabled }} disabled={disabled} onPress={onPress}
      style={[styles.chip, on && { backgroundColor: colors.navy, borderColor: colors.navy }, disabled && { opacity: 0.45 }]}>
      <T w="bold" size={13} color={on ? "#fff" : colors.ink}>{title}</T>
    </Pressable>
  )
}

export function Field({ label, style, ...props }: { label: string } & TextInputProps) {
  return (
    <View style={styles.field}>
      <T w="medium" size={12} color={colors.muted}>{label}</T>
      <TextInput accessibilityLabel={label} placeholderTextColor={colors.muted} {...props} style={[styles.input, props.multiline && { minHeight: 56, textAlignVertical: "top" }, style]} />
    </View>
  )
}

export function Search({ value, onChange, placeholder }: { value: string; onChange: (t: string) => void; placeholder: string }) {
  return (
    <View style={styles.search}>
      <Icon name="search" size={19} color={colors.muted} />
      <TextInput accessibilityLabel={placeholder} placeholder={placeholder} placeholderTextColor={colors.muted} value={value} onChangeText={onChange} style={[styles.input, { flex: 1 }]} />
      {!!value && <Pressable accessibilityRole="button" accessibilityLabel="Clear search" onPress={() => onChange("")} hitSlop={12}><Icon name="x" size={19} color={colors.muted} /></Pressable>}
    </View>
  )
}

export function Stepper({ value, onChange, label, min = 0, max = 100000 }: { value: number; onChange: (n: number) => void; label: string; min?: number; max?: number }) {
  const button = (icon: IconName, name: string, to: number) => (
    <Pressable accessibilityRole="button" accessibilityLabel={`${name} ${label}`} onPress={() => onChange(Math.max(min, Math.min(max, to)))} style={({ pressed }) => [styles.step, pressed && { opacity: 0.5 }]}>
      <Icon name={icon} size={18} color={colors.navy} />
    </Pressable>
  )
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
      {button("minus", "Less", value - 1)}
      <TextInput accessibilityLabel={label} keyboardType="number-pad" selectTextOnFocus value={String(value)} onChangeText={(t) => onChange(Math.min(max, Number(t.replace(/\D/g, "")) || 0))} style={styles.stepInput} />
      {button("plus", "More", value + 1)}
    </View>
  )
}

/** A panel that slides up from the bottom. */
export function Sheet({ visible, onClose, title, children }: { visible: boolean; onClose: () => void; title: string; children: ReactNode }) {
  const bottom = useSafeAreaInsets().bottom
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose} statusBarTranslucent navigationBarTranslucent>
      <KeyboardAvoidingView behavior="padding" style={{ flex: 1, justifyContent: "flex-end", backgroundColor: "rgba(9,30,52,0.45)" }}>
        <Pressable accessibilityLabel="Close" onPress={onClose} style={{ flex: 1, minHeight: 60 }} />
        <View style={[styles.sheet, { paddingBottom: bottom + 14 }]}>
          <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
            <T w="head" size={18}>{title}</T>
            <Pressable accessibilityRole="button" accessibilityLabel="Close" onPress={onClose} hitSlop={12}><Icon name="x" /></Pressable>
          </View>
          {children}
        </View>
      </KeyboardAvoidingView>
    </Modal>
  )
}

/** Grey shapes while the first load is on its way. */
export const Skeleton = ({ rows = 4, height = 84 }: { rows?: number; height?: number }) => (
  <View style={{ gap: 10 }} accessibilityLabel="Loading">
    {Array.from({ length: rows }, (_, i) => <View key={i} style={{ height, borderRadius: 18, backgroundColor: colors.line, opacity: 1 - i * 0.18 }} />)}
  </View>
)

export function Problem({ text, onRetry }: { text: string; onRetry: () => void }) {
  return (
    <Card style={{ alignItems: "center", gap: 10 }}>
      <Icon name="wifi-off" color={colors.red} />
      <T color={colors.red} style={{ textAlign: "center" }}>{text}</T>
      <Button title="Try again" tone="plain" onPress={onRetry} style={{ alignSelf: "stretch" }} />
    </Card>
  )
}

export const Empty = ({ icon, text }: { icon: IconName; text: string }) => (
  <View style={{ alignItems: "center", gap: 10, paddingVertical: 48 }}><Icon name={icon} size={34} color={colors.navySoft} /><T color={colors.muted}>{text}</T></View>
)

type Show = (text: string, bad?: boolean, undo?: () => void) => void
const ToastContext = createContext<Show>(() => {})
/** A short message at the bottom that leaves by itself. */
export const useToast = () => useContext(ToastContext)
export function ToastProvider({ children }: { children: ReactNode }) {
  const [note, setNote] = useState<{ text: string; bad?: boolean; undo?: () => void } | null>(null)
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const bottom = useSafeAreaInsets().bottom
  const show = useCallback<Show>((text, bad, undo) => {
    clearTimeout(timer.current)
    setNote({ text, bad, undo })
    timer.current = setTimeout(() => setNote(null), bad || undo ? 5000 : 2500)
  }, [])
  return (
    <ToastContext.Provider value={show}>
      {children}
      {note && (
        <View accessibilityLiveRegion="polite" style={[styles.toast, { bottom: bottom + 96, backgroundColor: note.bad ? colors.red : colors.ink }]}>
          <Icon name={note.bad ? "alert-circle" : "check-circle"} size={18} color="#fff" />
          <T w="medium" color="#fff" style={{ flex: 1 }}>{note.text}</T>
          {note.undo && <Pressable accessibilityRole="button" hitSlop={14} onPress={() => { note.undo!(); setNote(null) }}><T w="head" color={colors.blush}>Undo</T></Pressable>}
        </View>
      )}
    </ToastContext.Provider>
  )
}

export const styles = StyleSheet.create({
  headRow: { flexDirection: "row", alignItems: "center", gap: 12, paddingHorizontal: 16, paddingBottom: 14 },
  round: { width: 44, height: 44, borderRadius: 14, alignItems: "center", justifyContent: "center", backgroundColor: "rgba(255,255,255,0.14)" },
  dot: { position: "absolute", top: 9, right: 9, width: 10, height: 10, borderRadius: 5, backgroundColor: colors.blush },
  button: { minHeight: 50, borderRadius: 15, flexDirection: "row", gap: 8, alignItems: "center", justifyContent: "center", paddingHorizontal: 16 },
  outline: { borderWidth: 1.5, borderColor: colors.line, backgroundColor: colors.card },
  card: { backgroundColor: colors.card, borderRadius: 20, padding: 15, gap: 8, boxShadow: "0px 8px 18px -12px rgba(13,59,102,0.35)" },
  tag: { alignSelf: "flex-start", borderRadius: 999, paddingHorizontal: 10, paddingVertical: 2 },
  chip: { minHeight: 42, paddingHorizontal: 15, borderRadius: 999, borderWidth: 1.5, borderColor: colors.line, backgroundColor: colors.card, justifyContent: "center" },
  field: { backgroundColor: colors.card, borderRadius: 15, borderWidth: 1.5, borderColor: colors.line, paddingHorizontal: 14, paddingTop: 7, paddingBottom: 4 },
  input: { fontFamily: font.body, fontSize: 16, color: colors.ink, paddingHorizontal: 0, paddingVertical: 4 },
  search: { minHeight: 50, flexDirection: "row", alignItems: "center", gap: 10, backgroundColor: colors.card, borderRadius: 15, borderWidth: 1.5, borderColor: colors.line, paddingHorizontal: 14 },
  step: { width: 40, height: 40, borderRadius: 13, backgroundColor: colors.softBlue, alignItems: "center", justifyContent: "center" },
  stepInput: { width: 46, textAlign: "center", fontFamily: font.display, fontSize: 16, color: colors.ink, paddingVertical: 4 },
  sheet: { backgroundColor: colors.paper, borderTopLeftRadius: 26, borderTopRightRadius: 26, padding: 16, gap: 12, maxHeight: "88%" },
  toast: { position: "absolute", left: 16, right: 16, flexDirection: "row", gap: 10, alignItems: "center", borderRadius: 14, padding: 14 },
})
