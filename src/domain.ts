export const methods = ['Pix', 'Dinheiro', 'Cartão de débito', 'Cartão de crédito', 'Fiado'] as const
export type Method = typeof methods[number]
export type RealMethod = Exclude<Method, 'Fiado'>
export const productCategories = ['Cervejas', 'Outras bebidas', 'Refrigerantes e água', 'Destilados', 'Comidas e petiscos', 'Outros'] as const
export const expenseCategories = ['Insumos', 'Gelo', 'Materiais de limpeza', 'Outras despesas operacionais'] as const
export type ExpenseCategory = typeof expenseCategories[number]
export type Product = { id: string; name: string; size?: string; category: string; description: string; price: number; active: boolean }
export type Customer = { id: string; name: string; phone: string; notes: string }
export type Item = { productId: string; name: string; price: number; qty: number }
export type Allocation = { line: string; qty: number }
export type Portion = { method: Method; amount: number; id?: string; date?: string; payer?: string; allocations?: Allocation[] }
type PaymentInput = Pick<Portion, 'method' | 'amount' | 'payer'>
type OrderPayment = { id: string; portions: PaymentInput[]; allocations?: Allocation[] }
export type Order = { id: string; number: number; title: string; customerId: string; notes: string; items: Item[]; status: 'open' | 'done' | 'cancelled'; created: string; ended?: string; portions: Portion[] }
export type Receipt = { id: string; date: string; method: RealMethod; amount: number; orderId: string; kind: 'sale' | 'debt'; registerId?: string; payer?: string }
export type Register = { id: string; opened: string; initial: number; closed?: string; counted?: number; expected?: number }
export type Movement = { id: string; date: string; registerId: string; amount: number; reason: string; category?: ExpenseCategory }
export type Store = { products: Product[]; customers: Customer[]; orders: Order[]; receipts: Receipt[]; registers: Register[]; movements: Movement[]; version?: number; settings: { name: string; city: string; logo: string; defaultPeriod: string; categories: string[]; methods: Method[] } }
export type Operation =
  | ({ type: 'checkout' } & OrderPayment)
  | ({ type: 'payOrder' } & OrderPayment)
  | { type: 'repay'; id?: string; customerId?: string; method: RealMethod; amount: number }
  | { type: 'openRegister'; amount: number }
  | { type: 'closeRegister'; amount: number; registerId: string }
  | { type: 'movement'; amount: number; reason: string; registerId: string; category?: ExpenseCategory }

const zone = 'America/Sao_Paulo'
export const uid = () => crypto.randomUUID()
export const money = (n: number) => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(n / 100)
export const cents = (value: string) => /^\d+(?:[.,]\d{1,2})?$/.test(value.trim()) ? Math.round(Number(value.trim().replace(',', '.')) * 100) : NaN
export const day = (value: string | Date = new Date()) => new Intl.DateTimeFormat('en-CA', { timeZone: zone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(typeof value === 'string' ? new Date(value) : value)
export const dateLabel = (value: string, withTime = false) => new Intl.DateTimeFormat('pt-BR', { timeZone: zone, dateStyle: 'short', ...(withTime ? { timeStyle: 'short' } : {}) }).format(new Date(value))
export const clock = (value: string) => new Intl.DateTimeFormat('pt-BR', { timeZone: zone, hour: '2-digit', minute: '2-digit' }).format(new Date(value))
export const shiftDay = (date: string, amount: number) => { const d = new Date(date + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + amount); return d.toISOString().slice(0, 10) }
export const sum = <T,>(items: T[], select: (item: T) => number) => items.reduce((n, item) => n + select(item), 0)
export const total = (order: Order) => sum(order.items, item => item.price * item.qty)
export const productLabel = (p: Product) => p.size ? `${p.name} · ${p.size}` : p.name
export const lineKey = (item: Item) => JSON.stringify([item.productId, item.name, item.price])
export const paidQuantity = (o: Order, line: string) => sum(o.portions, p => sum(p.allocations?.filter(a => a.line === line) ?? [], a => a.qty))
export const receivedForOrder = (o: Order) => sum(o.portions.filter(p => p.method !== 'Fiado'), p => p.amount)
export const remaining = (o: Order) => total(o) - sum(o.portions, p => p.amount)
export const credit = (order: Order) => sum(order.portions.filter(p => p.method === 'Fiado'), p => p.amount)
export const paidDebt = (store: Store, id: string) => sum(store.receipts.filter(r => r.kind === 'debt' && r.orderId === id), r => r.amount)
export const debt = (store: Store, order: Order) => credit(order) - paidDebt(store, order.id)
export const outstandingOrders = (s: Store, customerId: string) => s.orders.filter(o => o.status === 'done' && o.customerId === customerId && debt(s, o) > 0).sort((a, b) => a.ended!.localeCompare(b.ended!) || a.number - b.number)
export const customerDebt = (s: Store, id: string) => sum(outstandingOrders(s, id), o => debt(s, o))
export const activeRegister = (store: Store) => store.registers.find(r => !r.closed)
export const cashBalance = (store: Store, reg: Register) => reg.expected ?? reg.initial + sum(store.movements.filter(m => m.registerId === reg.id), m => m.amount) + sum(store.receipts.filter(r => r.registerId === reg.id && r.method === 'Dinheiro'), r => r.amount)
export const orderNo = (o: Order) => '#' + String(o.number).padStart(3, '0')
export const orderName = (s: Store, o: Order) => o.title || s.customers.find(c => c.id === o.customerId)?.name || 'Balcão'
export const rangeFor = (period: string, from: string, to: string): [string, string] => {
  const today = day()
  if (period === 'custom') return [from, to]
  return [period === '7' ? shiftDay(today, -6) : period === '30' ? shiftDay(today, -29) : period === 'month' ? today.slice(0, 7) + '-01' : today, today]
}
export const inRange = (date: string, [from, to]: [string, string]) => !!from && !!to && day(date) >= from && day(date) <= to
export function archived(s: Store, o: Order, today = day()) {
  if (o.status !== 'done' || !o.ended || debt(s, o) > 0) return false
  const cleared = s.receipts.reduce((latest, r) => r.orderId === o.id && r.kind === 'debt' && r.date > latest ? r.date : latest, o.ended)
  return day(cleared) <= shiftDay(today, -7)
}
export function finances(s: Store, range: [string, string]) {
  const closed = s.orders.filter(o => o.status === 'done' && o.ended)
  const sales = closed.filter(o => inRange(o.ended!, range))
  const receipts = s.receipts.filter(r => inRange(r.date, range))
  const expenses = -sum(s.movements.filter(m => m.category && inRange(m.date, range)), m => m.amount) || 0
  const received = sum(receipts, r => r.amount)
  const balances = new Map<string, number>()
  const counts = new Map<string, { id: string; name: string; qty: number }>()
  const validRange = !!range[0] && range[0] <= range[1]
  if (validRange) {
    const throughEnd = (date: string) => day(date) <= range[1]
    for (const o of closed) if (credit(o) && throughEnd(o.ended!)) balances.set(o.id, credit(o))
    for (const r of s.receipts) if (r.kind === 'debt' && balances.has(r.orderId) && throughEnd(r.date)) balances.set(r.orderId, balances.get(r.orderId)! - r.amount)
  }
  for (const o of sales) for (const i of o.items) counts.set(i.productId, { id: i.productId, name: i.name, qty: (counts.get(i.productId)?.qty ?? 0) + i.qty })
  const closings = s.registers.filter(r => r.closed && inRange(r.closed, range))
  return { sales, receipts, expenses, received, salesTotal: sum(sales, total), generated: sum(sales, credit), outstanding: sum([...balances.values()], n => n), repayments: sum(receipts.filter(r => r.kind === 'debt'), r => r.amount), result: received - expenses, closings, closingDifference: sum(closings, r => (r.counted ?? 0) - cashBalance(s, r)), ranking: [...counts.values()].sort((a, b) => b.qty - a.qty).slice(0, 4) }
}

function check(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(message)
}
const validAmount = (amount: number, min = 1) => Number.isSafeInteger(amount) && amount >= min
export function createOrder(s: Store, title: string, customerId: string, notes: string, id = uid(), date = new Date().toISOString()): Store {
  const customer = s.customers.find(c => c.id === customerId)
  check(!customerId || customer, 'Selecione um cliente cadastrado válido.')
  const name = title.trim() || customer?.name
  check(name, 'Informe um nome para a comanda ou selecione um cliente.')
  return { ...s, orders: [...s.orders, { id, number: s.orders.reduce((n, o) => Math.max(n, o.number), 0) + 1, title: name, customerId, notes: notes.trim(), status: 'open', created: date, items: [], portions: [] }] }
}
function editOrder(s: Store, id: string, change: (order: Order) => Order): Store {
  const order = s.orders.find(o => o.id === id)
  check(order?.status === 'open', 'Esta comanda não está mais aberta.')
  const next = change(order)
  check(total(next) >= receivedForOrder(order), 'O total não pode ficar abaixo do que já foi recebido.')
  return { ...s, orders: s.orders.map(o => o.id === id ? next : o) }
}
export function updateOrderDetails(s: Store, id: string, title: string, customerId: string, notes: string): Store {
  const customer = s.customers.find(c => c.id === customerId)
  check(!customerId || customer, 'Selecione um cliente cadastrado válido.')
  const name = title.trim() || customer?.name
  check(name, 'Informe um nome para a comanda ou selecione um cliente.')
  return editOrder(s, id, o => ({ ...o, title: name, customerId, notes: notes.trim() }))
}
export function addProduct(s: Store, id: string, productId: string): Store {
  const product = s.products.find(p => p.id === productId && p.active)
  check(product, 'Este produto não está disponível.')
  const snapshot = { productId, name: productLabel(product), price: product.price, qty: 1 }
  const key = lineKey(snapshot)
  return editOrder(s, id, o => ({ ...o, items: o.items.some(i => lineKey(i) === key) ? o.items.map(i => lineKey(i) === key ? { ...i, qty: i.qty + 1 } : i) : [...o.items, snapshot] }))
}
export function changeOrderQuantity(s: Store, id: string, line: string, change: number | 'remove'): Store {
  return editOrder(s, id, o => {
    const item = o.items.find(i => lineKey(i) === line)
    check(item, 'Este item não está mais na comanda.')
    const qty = change === 'remove' ? 0 : item.qty + change
    check(validAmount(qty, 0) && qty >= paidQuantity(o, line), 'Não é possível retirar uma quantidade que já foi paga.')
    return { ...o, items: qty ? o.items.map(i => i === item ? { ...i, qty } : i) : o.items.filter(i => i !== item) }
  })
}
export function cancelOrder(s: Store, id: string, date = new Date().toISOString()): Store {
  return editOrder(s, id, o => {
    check(!o.portions.length, 'Uma comanda com pagamentos registrados não pode ser cancelada.')
    return { ...o, status: 'cancelled', ended: date }
  })
}
export function selectionAmount(o: Order, allocations: Allocation[]): number {
  const seen = new Set<string>()
  return sum(allocations, a => {
    const item = o.items.find(i => lineKey(i) === a.line)
    check(item && !seen.has(a.line) && validAmount(a.qty) && a.qty <= item.qty - paidQuantity(o, a.line), 'Confira as quantidades: algum item já foi pago ou não está mais disponível.')
    seen.add(a.line)
    return item.price * a.qty
  })
}
export function transact(s: Store, op: Operation, id: string = uid(), date = new Date().toISOString()): Store {
  const reg = activeRegister(s)
  const receipt = (orderId: string, method: RealMethod, amount: number, kind: Receipt['kind'], index = 0, payer?: string): Receipt => {
    check(method !== 'Dinheiro' || reg, 'Abra o caixa antes de receber em dinheiro.')
    return { id: `${id}:${index}`, orderId, date, method, amount, kind, registerId: reg?.id, payer }
  }
  const alreadyReceived = () => s.receipts.some(r => r.id.startsWith(`${id}:`))
  if (op.type === 'checkout' || op.type === 'payOrder') {
    const order = s.orders.find(o => o.id === op.id)
    check(order?.status === 'open', 'Esta comanda não está mais aberta.')
    check(!alreadyReceived(), 'Este recebimento já foi registrado.')
    const amount = sum(op.portions, p => p.amount)
    const balance = remaining(order)
    check(order.items.length && op.portions.every(p => validAmount(p.amount) && s.settings.methods.includes(p.method)), 'Informe valores válidos para todos os pagamentos.')
    if (op.type === 'payOrder') {
      check(validAmount(amount) && amount <= balance && op.portions.every(p => p.method !== 'Fiado'), 'O pagamento deve ser maior que zero, até o saldo disponível e sem fiado.')
      if (op.allocations?.length) check(selectionAmount(order, op.allocations) === amount, 'O pagamento deve ser igual ao total dos itens selecionados.')
    } else check(amount === balance && !op.allocations?.length, 'No fechamento, informe exatamente o saldo restante.')
    check(!op.portions.some(p => p.method === 'Fiado') || s.customers.some(c => c.id === order.customerId), 'Vincule um cliente cadastrado para usar fiado.')
    const portions = op.portions.map((p, index): Portion => ({ method: p.method, amount: p.amount, id: `${id}:${index}`, date, payer: p.payer?.trim() || undefined, allocations: index === 0 && op.allocations?.length ? op.allocations.map(a => ({ ...a })) : undefined }))
    const receipts = portions.flatMap((p, index) => p.method === 'Fiado' ? [] : [receipt(order.id, p.method, p.amount, 'sale', index, p.payer)])
    return { ...s, orders: s.orders.map(o => o.id === order.id ? { ...o, ...(op.type === 'checkout' ? { status: 'done' as const, ended: date } : {}), portions: [...o.portions, ...portions] } : o), receipts: [...s.receipts, ...receipts] }
  }
  if (op.type === 'repay') {
    const order = s.orders.find(o => o.id === op.id && o.status === 'done')
    const customerId = op.customerId ?? order?.customerId
    const debts = customerId ? outstandingOrders(s, customerId).filter(o => !op.id || o.id === op.id) : []
    check(!alreadyReceived(), 'Este recebimento já foi registrado.')
    check(validAmount(op.amount) && op.amount <= sum(debts, o => debt(s, o)) && op.method && methods.slice(0, 4).includes(op.method) && s.settings.methods.includes(op.method), 'Informe um valor maior que zero e até o saldo pendente, com uma forma ativa.')
    let left = op.amount
    const receipts = debts.flatMap((o, index) => {
      const amount = Math.min(left, debt(s, o))
      left -= amount
      return amount ? [receipt(o.id, op.method, amount, 'debt', index)] : []
    })
    return { ...s, receipts: [...s.receipts, ...receipts] }
  }
  if (op.type === 'openRegister') {
    check(!reg && !s.registers.some(r => r.id === id) && validAmount(op.amount, 0), 'Confira o valor inicial. Só pode haver um caixa aberto.')
    return { ...s, registers: [...s.registers, { id, opened: date, initial: op.amount }] }
  }
  check(reg && reg.id === op.registerId, 'Este caixa não está mais aberto.')
  if (op.type === 'closeRegister') {
    check(validAmount(op.amount, 0), 'Informe o valor contado no caixa.')
    return { ...s, registers: s.registers.map(r => r.id === reg.id ? { ...r, closed: date, counted: op.amount, expected: cashBalance(s, reg) } : r) }
  }
  check(op.type === 'movement' && !s.movements.some(m => m.id === id) && validAmount(Math.abs(op.amount)) && op.reason.trim(), 'Informe um valor válido e o motivo da movimentação.')
  check(!op.category || (expenseCategories.includes(op.category) && op.amount < 0), 'Registre a despesa como uma saída com categoria válida.')
  check(cashBalance(s, reg) + op.amount >= 0, 'A retirada é maior que o saldo físico disponível.')
  return { ...s, movements: [...s.movements, { id, date, amount: op.amount, reason: op.reason.trim(), registerId: reg.id, category: op.category }] }
}

export function saveSettings(s: Store, settings: Store['settings'], renamed: Record<string, string>): Store {
  check(settings.name.trim() && settings.city.trim(), 'Informe o nome e a cidade do estabelecimento.')
  check(settings.methods.some(m => m !== 'Fiado'), 'Mantenha pelo menos uma forma de recebimento ativa.')
  const products = s.products.map(p => Object.hasOwn(renamed, p.category) ? { ...p, category: renamed[p.category] } : p)
  check(settings.categories.length && products.every(p => settings.categories.includes(p.category)), 'Mantenha as categorias usadas no catálogo.')
  return { ...s, products, settings: { ...settings, name: settings.name.trim(), city: settings.city.trim() } }
}

export function seed(): Store {
  const now = new Date()
  const stamp = (back: number, time = '17:30') => new Date(`${shiftDay(day(now), -back)}T${time}:00-03:00`).toISOString()
  const recent = (minutes: number) => new Date(Math.max(now.getTime() - minutes * 60000, new Date(day(now) + 'T00:00:00-03:00').getTime())).toISOString()
  const categories = [...productCategories]
  const rows: [string, number, number, string][] = [
    ['Heineken 600 ml', 0, 1590, 'Cerveja puro malte, servida gelada.'], ['Original 600 ml', 0, 1390, 'Cerveja pilsen brasileira.'], ['Brahma 600 ml', 0, 1190, 'Cerveja pilsen leve.'],
    ['Coca-Cola lata', 2, 650, 'Refrigerante em lata de 350 ml.'], ['Água mineral', 2, 450, 'Garrafa de 500 ml.'], ['Caipirinha de limão', 1, 2190, 'Limão, cachaça e açúcar.'],
    ['Batata frita', 4, 2990, 'Porção crocante para compartilhar.'], ['Calabresa acebolada', 4, 3590, 'Servida com cebolas na chapa.'], ['Frango a passarinho', 4, 4290, 'Porção temperada da casa.'],
    ['X-Bacon', 4, 2690, 'Hambúrguer, queijo e bacon.'], ['Pastel de queijo', 4, 1090, 'Pastel feito na hora.'], ['Amendoim torrado', 5, 550, 'Porção individual.'],
  ]
  const products: Product[] = rows.map(([name, cat, price, description], i) => ({ id: `p${i}`, name, category: categories[cat], price, description, active: i !== 11 }))
  products.push({ id: 'p12', name: 'Heineken', size: 'Lata 350 ml', category: 'Cervejas', price: 990, active: true, description: '' }, { id: 'p13', name: 'Heineken', size: 'Long neck 330 ml', category: 'Cervejas', price: 1190, active: true, description: '' }, { id: 'p14', name: 'Cachaça da casa', size: 'Dose 50 ml', category: 'Destilados', price: 850, active: true, description: '' })
  const customers = ['Rafael Martins', 'Camila Rocha', 'João Oliveira', 'Mariana Costa', 'Bruno Almeida'].map((name, i) => ({ id: `c${i}`, name, phone: `(19) 99${20 + i}0-${1245 + i * 103}`, notes: i === 0 ? 'Cliente habitual.' : '' }))
  const item = (i: number, qty: number): Item => ({ productId: products[i].id, name: products[i].name, price: products[i].price, qty })
  const registers: Register[] = [{ id: 'reg0', opened: stamp(0, '00:00'), initial: 20000 }, { id: 'reg1', opened: stamp(1, '16:00'), initial: 15000, closed: stamp(1, '23:50'), expected: 40580, counted: 40580 }]
  const orders: Order[] = [], receipts: Receipt[] = []
  const addSale = (number: number, back: number, items: Item[], method: Method, customerId = '', title = '', split = false, minutes = 0) => {
    const id = `o${number}`, date = back ? stamp(back) : recent(minutes)
    const order: Order = { id, number, title, customerId, notes: '', items, status: 'done', created: date, ended: date, portions: [] }
    const value = total(order)
    order.portions = split ? [{ method, amount: value - 3000 }, { method: 'Dinheiro', amount: 3000 }] : [{ method, amount: value }]
    orders.push(order)
    order.portions.forEach((p, i) => { if (p.method !== 'Fiado') receipts.push({ id: `${id}:${i}`, orderId: id, date, amount: p.amount, method: p.method, kind: 'sale', registerId: p.method === 'Dinheiro' ? back === 0 ? 'reg0' : back === 1 ? 'reg1' : undefined : undefined }) })
  }
  let number = 1
  for (let back = 29; back >= 1; back--) {
    const counts = [12, 8, 15, 10, 13, 7, 10]
    for (let i = 0; i < (back <= 6 ? counts[(back - 1) % 7] : 3); i++) addSale(number++, back, [item(i % 3, 2 + i % 3), item(6 + i % 5, 1 + i % 2)], methods[i % 4], i % 3 === 0 ? customers[i % 5].id : '', `Mesa ${1 + i % 8}`)
  }
  addSale(176, 6, [item(0, 5), item(8, 2)], 'Fiado', 'c0', 'Mesa 04')
  addSale(177, 3, [item(1, 4), item(7, 2)], 'Fiado', 'c2', 'Mesa 02')
  addSale(178, 2, [item(5, 4), item(6, 2)], 'Fiado', 'c4', 'Mesa 08')
  receipts.push({ id: 'debt-example', date: stamp(2), method: 'Pix', amount: 4500, orderId: 'o176', kind: 'debt' })
  for (let i = 0; i < 14; i++) addSale(225 + i, 0, [item(i % 3, 2 + i % 5), item(6 + i % 5, 1 + i % 3)], i === 12 ? 'Fiado' : methods[i % 4], i === 12 ? 'c1' : i === 13 ? 'c0' : '', i === 13 ? 'Mesa 05' : `Mesa ${String(1 + i % 8).padStart(2, '0')}`, i === 8, (14 - i) * 11)
  ;[[239, 'Mesa 03', 'c1', 42], [240, 'Mesa 07', '', 28], [241, 'Balcão', 'c3', 15], [242, 'Mesa 09', '', 8]].forEach(([n, title, customerId, minutes], i) => {
    orders.push({ id: `o${n}`, number: Number(n), title: String(title), customerId: String(customerId), notes: i === 1 ? 'Servir a porção junto com as bebidas.' : '', items: [item(i, 2 + i), item(6 + i, 1)], status: 'open', created: recent(Number(minutes)), portions: [] })
  })
  const movements: Movement[] = [{ id: 'mov1', date: recent(120), amount: 5000, registerId: 'reg0', reason: 'Reforço de troco' }, { id: 'mov2', date: recent(80), amount: -3500, registerId: 'reg0', reason: 'Compra de gelo', category: 'Gelo' }]
  registers[1].expected = undefined
  registers[1].expected = cashBalance({ movements, receipts } as Store, registers[1])
  registers[1].counted = registers[1].expected
  return { version: 2, products, customers, orders, receipts, registers, movements, settings: { name: "Kbrito’s Bar", city: 'Sumaré, SP', logo: '/kbritos.jpg', defaultPeriod: '7', categories, methods: [...methods] } }
}

export function upgrade(s: Store): Store {
  if (s.version === 2) return s
  const legacy = new Map([['Bebidas', 'Refrigerantes e água'], ['Drinks', 'Outras bebidas'], ['Porções e petiscos', 'Comidas e petiscos'], ['Comidas', 'Comidas e petiscos']])
  return { ...s, version: 2, settings: { ...s.settings, categories: [...new Set([...productCategories, ...s.settings.categories.map(c => legacy.get(c) ?? c)])] }, products: s.products.map(p => ({ ...p, category: legacy.get(p.category) ?? p.category })) }
}
const storageKey = 'barflow-local-v1'
export const repository = {
  latest(): Store | undefined { try { const saved = localStorage.getItem(storageKey); if (saved) return upgrade(JSON.parse(saved)) } catch { /* No usable saved data. */ } },
  load(): Store { return repository.latest() ?? seed() },
  save(store: Store) { localStorage.setItem(storageKey, JSON.stringify(store)) },
  subscribe(listener: (store: Store) => void) {
    const onStorage = (event: StorageEvent) => { if (event.key === storageKey && event.newValue) { try { listener(upgrade(JSON.parse(event.newValue))) } catch { /* Ignore invalid stored data. */ } } }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  },
}
