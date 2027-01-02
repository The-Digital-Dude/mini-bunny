import { Linking, Pressable, View } from "react-native"
import { Button, Card, colors, Icon, money, T } from "./ui"

export type Cards = {
  profit: { today: number; month: number; costMissing: boolean }
  cod: { onRoad: number; delivered: number; parcels: number }
  dues: { total: number; count: number }
  returns: { returned: number; finished: number; rate: number }
  best: { id: string; name: string; sold: number; stock: number }[]
  reorder: { count: number; rows: { id: string; name: string; stock: number; suggested: number }[] }
  carts: { count: number; rows: { id: string; name: string; phone: string; total: number; whatsapp?: string }[] }
  missing: { noPhoto: number; noCost: number }
}

type Props = { cards: Cards; onMoney: (tab: "sales" | "cod" | "dues") => void; onProducts: () => void; onStockRoom: () => void; onProduct: (id: string) => void; onReturns: () => void; onCarts: () => void }

export default function HomeCards({ cards, onMoney, onProducts, onStockRoom, onProduct, onReturns, onCarts }: Props) {
  const tile = (title: string, value: string, sub: string, onPress: () => void, color = colors.ink) => (
    <Pressable key={title} accessibilityRole="button" onPress={onPress} style={({ pressed }) => [{ width: "48.8%" }, pressed && { opacity: 0.6 }]}>
      <Card style={{ gap: 0, minHeight: 92 }}>
        <T size={12} color={colors.muted}>{title}</T>
        <T w="display" size={21} color={color} numberOfLines={1} adjustsFontSizeToFit>{value}</T>
        <T size={11} color={colors.muted}>{sub}</T>
      </Card>
    </Pressable>
  )
  const list = <R extends { id: string }>(title: string, rows: R[], line: (r: R) => [string, string], onRow: (r: R) => void, more?: () => void) => rows.length > 0 && (
    <Card style={{ gap: 0 }}>
      <Pressable accessibilityRole="button" disabled={!more} onPress={more} style={{ flexDirection: "row", justifyContent: "space-between", paddingBottom: 4 }}>
        <T w="bold">{title}</T>
        {more && <Icon name="chevron-right" size={18} color={colors.muted} />}
      </Pressable>
      {rows.map((r) => {
        const [name, detail] = line(r)
        return (
          <Pressable key={r.id} accessibilityRole="button" onPress={() => onRow(r)} style={({ pressed }) => [{ flexDirection: "row", gap: 10, paddingVertical: 8, borderTopWidth: 1, borderColor: colors.line }, pressed && { opacity: 0.5 }]}>
            <T size={14} style={{ flex: 1 }} numberOfLines={1}>{name}</T>
            <T size={13} color={colors.muted}>{detail}</T>
          </Pressable>
        )
      })}
    </Card>
  )
  const { profit, cod, dues, returns, missing } = cards
  return (
    <>
      <View style={{ flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between", rowGap: 8 }}>
        {tile("Profit from today", money(profit.today), profit.costMissing ? "Some cost prices missing" : "Before courier fees", () => onMoney("sales"), profit.today < 0 ? colors.red : colors.green)}
        {tile("Profit this month", money(profit.month), profit.costMissing ? "Some cost prices missing" : "Delivered, less costs", () => onMoney("sales"), profit.month < 0 ? colors.red : colors.green)}
        {tile("COD on the way", money(cod.onRoad), `${money(cod.delivered)} delivered, unpaid`, () => onMoney("cod"))}
        {tile("Customer dues", money(dues.total), `${dues.count} ${dues.count === 1 ? "order" : "orders"}`, () => onMoney("dues"))}
        {tile("Returns this month", `${returns.rate}%`, `${returns.returned} of ${returns.finished} parcels`, onReturns, returns.rate >= 15 ? colors.red : colors.ink)}
        {tile("Missing info", `${missing.noPhoto} / ${missing.noCost}`, "No photo / no cost price", onProducts)}
      </View>
      {list("Best sellers this week", cards.best, (p) => [p.name, `${p.sold} sold, ${p.stock} left`], (p) => onProduct(p.id))}
      {list(`Reorder now (${cards.reorder.count})`, cards.reorder.rows, (r) => [r.name, `${r.stock} left, order ${r.suggested}`], onStockRoom, onStockRoom)}
      {cards.carts.rows.length > 0 && (
        <Card>
          <Pressable accessibilityRole="button" onPress={onCarts} style={{ flexDirection: "row", justifyContent: "space-between" }}>
            <T w="bold">Unfinished carts ({cards.carts.count})</T>
            <T size={13} color={colors.muted}>See all</T>
          </Pressable>
          {cards.carts.rows.map((c) => (
            <View key={c.id} style={{ gap: 6, paddingTop: 8, borderTopWidth: 1, borderColor: colors.line }}>
              <T size={14} numberOfLines={1}>{c.name}, {money(c.total)}, {c.phone}</T>
              <View style={{ flexDirection: "row", gap: 8 }}>
                <Button title="Call" icon="phone" tone="plain" style={{ flex: 1 }} onPress={() => Linking.openURL(`tel:${c.phone}`)} />
                {!!c.whatsapp && <Button title="WhatsApp" icon="message-circle" tone="soft" style={{ flex: 1 }} onPress={() => Linking.openURL(c.whatsapp!)} />}
              </View>
            </View>
          ))}
        </Card>
      )}
    </>
  )
}
