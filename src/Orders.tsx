import { ArrowLeft, Beer, CheckCircle2, ChevronRight, ClipboardList, CupSoda, Martini, Minus, Plus, ReceiptText, ShoppingBag, Trash2, Utensils, Wallet, XCircle } from 'lucide-react'
import { useState } from 'react'
import { addProduct, archived, cancelOrder, cents, changeOrderQuantity, credit, dateLabel, debt, lineKey, money, orderName, orderNo, paidQuantity, productLabel, receivedForOrder, remaining, selectionAmount, sum, total, uid, updateOrderDetails, type Method, type Operation, type Order, type Product, type Store } from './domain'
import { Actions, Badge, Button, Empty, Field, Heading, Modal, SearchBox, SectionHead, field, panel } from './ui'

export type Update = (fn: (store: Store) => Store, message?: string) => boolean
export type Execute = (op: Operation, message: string, token: string) => boolean
export const matches = (value: string, query: string) => {
  const normal = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
  return normal(value).includes(normal(query.trim()))
}
export function ProductIcon({ category, size = 23 }: { category: string; size?: number }) {
  const Icon = category === 'Cervejas' ? Beer : category === 'Refrigerantes e água' ? CupSoda : category === 'Outras bebidas' || category === 'Destilados' ? Martini : category === 'Outros' ? ShoppingBag : Utensils
  return <Icon size={size} strokeWidth={1.7} />
}
export function OrderStatus({ status }: { status: Order['status'] }) {
  return <Badge tone={status === 'open' ? 'gold' : status === 'done' ? 'green' : 'red'}>{status === 'open' ? <ClipboardList size={13} /> : status === 'done' ? <CheckCircle2 size={13} /> : <XCircle size={13} />}{status === 'open' ? 'Aberta' : status === 'done' ? 'Concluída' : 'Cancelada'}</Badge>
}
export function CustomerSelect({ store, value, change }: { store: Store; value: string; change: (value: string) => void }) {
  return <select className={field} value={value} onChange={e => change(e.target.value)}><option value="">Sem cliente cadastrado</option>{store.customers.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select>
}
export function NewOrder({ store, close, create }: { store: Store; close: () => void; create: (title: string, customer: string, notes: string) => void }) {
  const [title, setTitle] = useState('')
  const [customer, setCustomer] = useState('')
  const [notes, setNotes] = useState('')
  return <Modal title="Nova comanda" description="Digite um nome ou selecione um cliente. Não é necessário cadastrar o cliente para abrir a comanda." close={close}>
    <form className="grid gap-4" onSubmit={e => { e.preventDefault(); create(title.trim(), customer, notes.trim()) }}>
      <Field label="Nome da comanda"><input autoFocus required={!customer} className={field} value={title} onChange={e => setTitle(e.target.value)} placeholder="Ex.: Ana ou Mesa 04" maxLength={70} /></Field>
      <Field label="Cliente (opcional)"><CustomerSelect store={store} value={customer} change={setCustomer} /></Field>
      <Field label="Observações (opcional)"><textarea className={field} value={notes} onChange={e => setNotes(e.target.value)} placeholder="Ex.: servir tudo junto" maxLength={400} /></Field>
      <Actions close={close} label="Abrir comanda" disabled={!title.trim() && !customer} />
    </form>
  </Modal>
}
export function Orders({ store, selected, select, newOrder, update, execute }: { store: Store; selected: string; select: (id: string) => void; newOrder: () => void; update: Update; execute: Execute }) {
  const [filter, setFilter] = useState('open')
  const [query, setQuery] = useState('')
  const [limit, setLimit] = useState(15)
  const order = store.orders.find(o => o.id === selected)
  if (order) return <OrderView key={order.id} order={order} store={store} back={() => select('')} update={update} execute={execute} />
  const orders = store.orders.filter(o => {
    const isArchived = archived(store, o)
    return (filter === 'archive' ? isArchived : !isArchived && o.status === filter) && matches(`${orderNo(o)} ${orderName(store, o)} ${store.customers.find(c => c.id === o.customerId)?.name ?? ''}`, query)
  }).sort((a, b) => (b.ended ?? b.created).localeCompare(a.ended ?? a.created) || b.number - a.number)
  return <>
    <Heading label="ATENDIMENTO" title="Comandas" description="Abra comandas, adicione produtos e acompanhe os pagamentos." action={<Button variant="primary" onClick={newOrder}><Plus size={18} /> Nova comanda</Button>} />
    <div className="mb-4 flex flex-wrap gap-3"><div className="flex flex-wrap items-center gap-1 rounded-lg border border-line bg-white p-1" aria-label="Filtrar por status">{[['open', 'Abertas'], ['done', 'Concluídas'], ['cancelled', 'Canceladas'], ['archive', 'Arquivadas']].map(([id, label]) => <Button key={id} variant="quiet" aria-pressed={filter === id} className={filter === id ? '!bg-gold-light' : ''} onClick={() => { setFilter(id); setLimit(15) }}>{label}</Button>)}</div><div className="min-w-52 grow sm:max-w-80"><SearchBox value={query} change={v => { setQuery(v); setLimit(15) }} placeholder="Buscar comanda ou cliente" /></div></div>
    <section className={`${panel} p-3 sm:p-5`}><SectionHead title={filter === 'archive' ? 'Arquivo de comandas quitadas' : 'Histórico de comandas'} description={filter === 'archive' ? `${orders.length} registros · Comandas quitadas há 7 dias ou mais.` : `${orders.length} ${orders.length === 1 ? 'comanda encontrada' : 'comandas encontradas'}`} />
      <div className="mt-4 divide-y divide-line">{orders.length ? orders.slice(0, limit).map(o => <button key={o.id} onClick={() => select(o.id)} className="grid w-full grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 rounded-md px-1 py-3 text-left hover:bg-paper sm:grid-cols-[auto_minmax(0,1fr)_auto_auto_auto] sm:px-2"><span className="grid h-10 w-10 place-items-center rounded-lg bg-gold-light text-[#755415]"><ReceiptText size={19} /></span><span className="min-w-0"><strong className="block">{orderName(store, o)} · {orderNo(o)}</strong><span className="block text-sm text-muted">{dateLabel(o.created, true)}</span><span className="mt-1 block sm:hidden"><OrderStatus status={o.status} /></span></span><span className="hidden sm:block"><OrderStatus status={o.status} /></span><strong className="text-right tabular-nums sm:min-w-25">{money(total(o))}</strong><ChevronRight size={17} className="hidden text-muted sm:block" /></button>) : <Empty>Nenhuma comanda encontrada neste filtro.</Empty>}</div>
      {orders.length > limit && <Button className="mt-4" onClick={() => setLimit(n => n + 15)}>Mostrar mais comandas</Button>}
    </section>
  </>
}
function OrderView({ store, order, back, update, execute }: { store: Store; order: Order; back: () => void; update: Update; execute: Execute }) {
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState('')
  const [modal, setModal] = useState('')
  const [added, setAdded] = useState('')
  const [editTitle, setEditTitle] = useState(order.title)
  const [editCustomer, setEditCustomer] = useState(order.customerId)
  const [editNotes, setEditNotes] = useState(order.notes)
  const isOpen = order.status === 'open'
  const products = store.products.filter(p => p.active && (!category || p.category === category) && matches(productLabel(p), query))
  const add = (p: Product) => {
    if (update(s => addProduct(s, order.id, p.id))) { setAdded(p.id); window.setTimeout(() => setAdded(v => v === p.id ? '' : v), 350) }
  }
  const changeQty = (line: string, amount: number | 'remove') => update(s => changeOrderQuantity(s, order.id, line, amount), amount === 'remove' ? 'Produto removido da comanda.' : undefined)
  const person = store.customers.find(c => c.id === order.customerId)
  const removeLine = modal.startsWith('remove:') ? modal.slice(7) : ''
  return <>
    <Button variant="quiet" className="mb-2 !pl-0" onClick={back}><ArrowLeft size={17} /> Todas as comandas</Button>
    <Heading label="ATENDIMENTO" title={`Comanda ${orderNo(order)} · ${orderName(store, order)}`} description={`${dateLabel(order.created, true)}${person ? ` · ${person.name}` : ' · Sem cliente vinculado'}`} action={<OrderStatus status={order.status} />} />
    <div className={`grid items-start gap-4 ${isOpen ? 'lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]' : ''}`}>
      {isOpen && <section className={`${panel} p-4 sm:p-5`}><SectionHead title="Adicionar produtos" description="Toque em um produto para adicioná-lo à comanda." />
        <div className="mt-4 grid gap-2 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]"><SearchBox value={query} change={setQuery} placeholder="Buscar produto" /><select className={field} value={category} aria-label="Categoria" onChange={e => setCategory(e.target.value)}><option value="">Todas as categorias</option>{store.settings.categories.map(c => <option key={c}>{c}</option>)}</select></div>
        <div className="mt-4 grid grid-cols-2 gap-2 xl:grid-cols-3">{products.map(p => <button key={p.id} onClick={() => add(p)} aria-label={`Adicionar ${productLabel(p)} por ${money(p.price)}`} className={`flex min-h-28 flex-col items-start gap-1 rounded-xl border p-3 text-left transition active:scale-[.97] ${added === p.id ? 'border-gold bg-gold-light' : 'border-line bg-white hover:border-gold hover:bg-paper'}`}><span className="flex w-full items-center justify-between text-[#78571d]"><ProductIcon category={p.category} size={20} />{added === p.id ? <CheckCircle2 size={18} /> : <Plus size={17} />}</span><strong className="mt-1 leading-snug">{productLabel(p)}</strong><span className="text-sm text-muted">{p.category}</span><span className="mt-auto font-bold">{money(p.price)}</span></button>)}</div>
        {!products.length && <div className="mt-2"><Empty>Nenhum produto ativo neste filtro.</Empty></div>}
      </section>}
      <section className={`${panel} p-4 sm:p-5`}><SectionHead title="Resumo da comanda" action={isOpen && <Button onClick={() => { setEditTitle(order.title); setEditCustomer(order.customerId); setEditNotes(order.notes); setModal('details') }}>Editar dados</Button>} />
        {order.notes && <p className="mt-3 rounded-lg bg-paper px-3 py-2 text-sm break-words text-muted"><strong>Observações:</strong> {order.notes}</p>}
        <div className="mt-4 divide-y divide-line">{!order.items.length ? <Empty>Nenhum produto adicionado.</Empty> : order.items.map(i => {
          const line = lineKey(i), paid = paidQuantity(order, line)
          return <div key={line} className="flex flex-wrap items-center justify-between gap-2 py-2"><div className="min-w-0"><strong className="block">{i.name}</strong><span className="text-sm text-muted">{i.qty} × {money(i.price)}{paid > 0 && ` · ${paid} un. pagas por consumo`}</span></div><div className="ml-auto flex flex-wrap items-center justify-end gap-1"><strong className="mr-1 text-right tabular-nums">{money(i.price * i.qty)}</strong>{isOpen && <><Button className="!w-11 !px-0" disabled={i.qty <= paid} aria-label={`Diminuir quantidade de ${i.name}`} onClick={() => i.qty === 1 ? setModal(`remove:${line}`) : changeQty(line, -1)}><Minus size={15} /></Button><Button className="!w-11 !px-0" aria-label={`Aumentar quantidade de ${i.name}`} onClick={() => changeQty(line, 1)}><Plus size={15} /></Button><Button variant="quiet" disabled={paid > 0} className="!w-11 !px-0 text-red-800" aria-label={`Remover ${i.name}`} onClick={() => setModal(`remove:${line}`)}><Trash2 size={16} /></Button></>}</div></div>
        })}</div>
        <div className="mt-4 flex items-center justify-between gap-2 rounded-xl bg-paper p-3"><strong>Total da comanda</strong><strong className="text-2xl tracking-tight tabular-nums">{money(total(order))}</strong></div>
        {order.status !== 'cancelled' && <dl className="mt-3 grid grid-cols-[1fr_auto] gap-1"><dt>Recebido na comanda</dt><dd className="text-right">{money(receivedForOrder(order))}</dd>{isOpen ? <><dt className="font-bold">Saldo a pagar</dt><dd className="text-right font-bold">{money(remaining(order))}</dd></> : credit(order) > 0 && <><dt>Transferido para fiado</dt><dd className="text-right">{money(credit(order))}</dd><dt>Fiado ainda em aberto</dt><dd className="text-right">{money(debt(store, order))}</dd></>}</dl>}
        {isOpen ? <><Button className="mt-4 w-full" variant="primary" disabled={remaining(order) <= 0} onClick={() => setModal('payment')}><Wallet size={18} /> Registrar pagamento</Button><Button className="mt-2 w-full" disabled={!order.items.length} onClick={() => setModal('checkout')}>Fechar comanda</Button>{!order.portions.length ? <Button className="mt-2 w-full text-red-800" variant="quiet" onClick={() => setModal('cancel')}>Cancelar comanda</Button> : <p className="mt-2 text-sm text-muted">Com pagamentos registrados, a comanda não pode ser cancelada.</p>}</> : <p className="mt-4 text-sm text-muted">{order.status === 'done' ? 'Concluída' : 'Cancelada'} em {order.ended && dateLabel(order.ended, true)}. Esta comanda não pode ser alterada.</p>}
        {!!order.portions.length && <div className="mt-4"><SectionHead title="Histórico de pagamentos" />{order.portions.map((p, i) => <div key={p.id ?? i} className="flex justify-between gap-2 border-b border-line py-2"><div><strong className="block">{p.method}{p.payer && ` · ${p.payer}`}</strong><span className="text-sm text-muted">{dateLabel(p.date ?? order.ended ?? order.created, true)}</span>{p.allocations?.map(a => <div key={a.line} className="text-sm text-muted">{a.qty} × {order.items.find(item => lineKey(item) === a.line)?.name}</div>)}</div><strong>{money(p.amount)}</strong></div>)}</div>}
      </section>
    </div>
    {modal === 'details' && <Modal title="Editar dados da comanda" close={() => setModal('')}><form className="grid gap-4" onSubmit={e => { e.preventDefault(); if (update(s => updateOrderDetails(s, order.id, editTitle, editCustomer, editNotes), 'Dados da comanda atualizados.')) setModal('') }}><Field label="Nome da comanda"><input className={field} required={!editCustomer} maxLength={70} value={editTitle} onChange={e => setEditTitle(e.target.value)} /></Field><Field label="Cliente"><CustomerSelect store={store} value={editCustomer} change={setEditCustomer} /></Field><Field label="Observações"><textarea className={field} maxLength={400} value={editNotes} onChange={e => setEditNotes(e.target.value)} /></Field><Actions close={() => setModal('')} /></form></Modal>}
    {modal === 'payment' && isOpen && <PartialPayment order={order} store={store} close={() => setModal('')} execute={execute} />}
    {modal === 'checkout' && isOpen && <Checkout order={order} store={store} close={() => setModal('')} execute={execute} />}
    {modal === 'cancel' && isOpen && <Modal title="Cancelar comanda?" description="Nenhum valor será registrado. A comanda ficará no histórico como cancelada." close={() => setModal('')}><form onSubmit={e => { e.preventDefault(); if (update(s => cancelOrder(s, order.id), 'Comanda cancelada.')) setModal('') }}><Actions close={() => setModal('')} label="Confirmar cancelamento" danger /></form></Modal>}
    {removeLine && isOpen && <Modal title="Remover produto?" description={`Remover ${order.items.find(i => lineKey(i) === removeLine)?.name ?? 'este produto'} da comanda?`} close={() => setModal('')}><form onSubmit={e => { e.preventDefault(); if (changeQty(removeLine, 'remove')) setModal('') }}><Actions close={() => setModal('')} label="Remover produto" danger /></form></Modal>}
  </>
}
function PartialPayment({ order, store, close, execute }: { order: Order; store: Store; close: () => void; execute: Execute }) {
  const [token] = useState(uid)
  const [mode, setMode] = useState<'amount' | 'items'>('amount')
  const [quantities, setQuantities] = useState<Record<string, number>>({})
  const [value, setValue] = useState('')
  const [payer, setPayer] = useState('')
  const methods = store.settings.methods.filter(m => m !== 'Fiado')
  const [method, setMethod] = useState<Method>(methods[0])
  const balance = remaining(order)
  const allocations = mode === 'items' ? Object.entries(quantities).filter(([, qty]) => qty > 0).map(([line, qty]) => ({ line, qty })) : []
  let amount = mode === 'amount' ? cents(value) : 0
  if (mode === 'items') {
    try { amount = selectionAmount(order, allocations) } catch { amount = NaN }
  }
  return <Modal title="Registrar pagamento" description={`${orderNo(order)} · Saldo de ${money(balance)}. A comanda continua aberta após o pagamento.`} close={close}>
    <form className="grid gap-4" onSubmit={e => { e.preventDefault(); if (execute({ type: 'payOrder', id: order.id, portions: [{ method, amount, payer }], allocations }, 'Pagamento registrado. A comanda continua aberta.', token)) close() }}>
      <div className="flex flex-wrap gap-2" aria-label="Dividir por"><Button variant={mode === 'amount' ? 'primary' : 'secondary'} aria-pressed={mode === 'amount'} onClick={() => setMode('amount')}>Por valor</Button><Button variant={mode === 'items' ? 'primary' : 'secondary'} aria-pressed={mode === 'items'} onClick={() => setMode('items')}>Por consumo</Button></div>
      {mode === 'amount' ? <><Field label="Valor a receber (R$)"><input required inputMode="decimal" className={field} value={value} onChange={e => setValue(e.target.value)} placeholder="0,00" /></Field><p className="text-sm text-muted">Abate o saldo geral, sem marcar unidades específicas como pagas.</p></> : <div className="grid gap-2">
        {order.items.map(i => {
          const line = lineKey(i), available = i.qty - paidQuantity(order, line), selected = quantities[line] ?? 0
          return <div key={line} className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-paper p-2">
            <div><strong className="block">{i.name}</strong><span className="text-sm text-muted">{available} un. sem marcação · {money(i.price)} / un.</span></div>
            <div className="flex items-center gap-2"><Button className="!w-11 !px-0" aria-label={`Selecionar uma unidade a menos de ${i.name}`} disabled={!selected} onClick={() => setQuantities(q => ({ ...q, [line]: selected - 1 }))}><Minus size={16} /></Button><strong aria-live="polite">{selected}</strong><Button className="!w-11 !px-0" aria-label={`Selecionar uma unidade a mais de ${i.name}`} disabled={selected >= available} onClick={() => setQuantities(q => ({ ...q, [line]: selected + 1 }))}><Plus size={16} /></Button></div>
          </div>
        })}
        <p className="text-sm text-muted">Se já houve pagamento por valor, o total selecionado ainda deve caber no saldo.</p>
      </div>}
      <Field label="Forma de pagamento"><select className={field} value={method} onChange={e => setMethod(e.target.value as Method)}>{methods.map(m => <option key={m}>{m}</option>)}</select></Field>
      <Field label="Identificação do pagador (opcional)"><input className={field} maxLength={100} value={payer} onChange={e => setPayer(e.target.value)} placeholder="Ex.: Ana" /></Field>
      <p className="rounded-lg bg-paper p-3 font-semibold" aria-live="polite">{Number.isFinite(amount) ? `A receber: ${money(amount)}${amount > balance ? ' · Acima do saldo disponível' : ` · Restante: ${money(balance - amount)}`}` : 'Confira o valor ou as quantidades selecionadas.'}</p>
      <Actions close={close} label="Confirmar pagamento" disabled={!(amount > 0 && amount <= balance) || !methods.some(m => m === method)} />
    </form>
  </Modal>
}
function Checkout({ order, store, close, execute }: { order: Order; store: Store; close: () => void; execute: Execute }) {
  const [token] = useState(uid)
  const format = (amount: number) => (amount / 100).toFixed(2).replace('.', ',')
  const balance = remaining(order)
  const [parts, setParts] = useState<{ key: string; method: Method; value: string; payer: string }[]>(() => balance > 0 ? [{ key: uid(), method: store.settings.methods[0], value: format(balance), payer: '' }] : [])
  const allocated = sum(parts, p => cents(p.value) || 0)
  const remainder = balance - allocated
  const hasCredit = parts.some(p => p.method === 'Fiado')
  return <Modal title="Fechar comanda" description={`${orderNo(order)} · ${orderName(store, order)}. Confira as formas e os valores antes de confirmar.`} close={close}>
    <form className="grid gap-4" onSubmit={e => { e.preventDefault(); if (execute({ type: 'checkout', id: order.id, portions: parts.map(p => ({ method: p.method, amount: cents(p.value), payer: p.payer })) }, 'Comanda concluída. Histórico financeiro preservado.', token)) close() }}>
      <div className="flex justify-between rounded-lg bg-paper p-3"><strong>Saldo a fechar</strong><strong>{money(balance)}</strong></div>
      {parts.map((part, i) => <div key={part.key} className="grid grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)_auto] items-end gap-2"><Field label={`Forma ${i + 1}`}><select className={field} value={part.method} onChange={e => setParts(list => list.map(p => p.key === part.key ? { ...p, method: e.target.value as Method } : p))}>{store.settings.methods.map(m => <option key={m}>{m}</option>)}</select></Field><Field label="Valor (R$)"><input required inputMode="decimal" className={field} value={part.value} onChange={e => setParts(list => list.map(p => p.key === part.key ? { ...p, value: e.target.value } : p))} /></Field>{parts.length > 1 && <Button className="!px-3" aria-label={`Remover pagamento ${i + 1}`} onClick={() => setParts(list => list.filter(p => p.key !== part.key))}><Trash2 size={17} /></Button>}{part.method !== 'Fiado' && <div className="col-span-full"><Field label={`Pagador ${i + 1} (opcional)`}><input className={field} maxLength={100} value={part.payer} onChange={e => setParts(list => list.map(p => p.key === part.key ? { ...p, payer: e.target.value } : p))} /></Field></div>}</div>)}
      {balance > 0 && <Button className="justify-self-start" onClick={() => setParts(list => [...list, { key: uid(), method: store.settings.methods.find(m => m !== list.at(-1)?.method) ?? store.settings.methods[0], value: remainder > 0 ? format(remainder) : '', payer: '' }])}><Plus size={17} /> Dividir pagamento</Button>}
      <p className="text-sm text-muted" aria-live="polite">{balance === 0 ? 'O saldo já foi quitado. Nenhum novo recebimento será lançado.' : remainder > 0 ? `Falta distribuir ${money(remainder)}.` : remainder < 0 ? `O pagamento excede o saldo em ${money(-remainder)}.` : 'O saldo restante está distribuído.'}</p>
      {hasCredit && !order.customerId && <p className="rounded-lg bg-[#faf0d5] p-3 text-[#78540d]">Para registrar fiado, volte e vincule um cliente cadastrado.</p>}
      <Actions close={close} label="Confirmar fechamento" disabled={remainder !== 0 || parts.some(p => !(cents(p.value) > 0)) || (hasCredit && !order.customerId)} />
    </form>
  </Modal>
}
