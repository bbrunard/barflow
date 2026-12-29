import { ArrowDownLeft, ArrowLeft, ArrowUpRight, CircleCheck, ClipboardList, HandCoins, Pencil, Plus, Power, ReceiptText, Store as StoreIcon, UserRound, Wallet } from 'lucide-react'
import { useState } from 'react'
import { Metric } from './Dashboard'
import { matches, OrderStatus, ProductIcon, type Execute, type Update } from './Orders'
import { activeRegister, cashBalance, cents, credit, customerDebt, dateLabel, debt, expenseCategories, methods, money, orderNo, paidDebt, productLabel, saveSettings, sum, total, uid, type Customer, type ExpenseCategory, type Method, type Order, type Product, type RealMethod, type Store } from './domain'
import { Actions, Badge, Button, Empty, EventList, Field, Heading, Logo, Modal, SearchBox, SectionHead, field, panel, periods, timeline, type EventRow } from './ui'

export function Products({ store, update }: { store: Store; update: Update }) {
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState('')
  const [status, setStatus] = useState('')
  const [edit, setEdit] = useState<Product | 'new' | null>(null)
  const [toggle, setToggle] = useState<Product | null>(null)
  const products = store.products.filter(p => matches(`${productLabel(p)} ${p.description}`, query) && (!category || p.category === category) && (!status || p.active === (status === 'active')))
  return <>
    <Heading label="CADASTROS" title="Produtos" description="Organize o cardápio e gerencie os preços dos produtos." action={<Button variant="primary" onClick={() => setEdit('new')}><Plus size={19} /> Novo produto</Button>} />
    <section className={`${panel} p-4 sm:p-5`}>
      <div className="mb-4 grid gap-2 sm:grid-cols-[1.4fr_1fr_1fr]"><SearchBox value={query} change={setQuery} placeholder="Buscar produto" /><select className={field} aria-label="Categoria de produto" value={category} onChange={e => setCategory(e.target.value)}><option value="">Todas as categorias</option>{store.settings.categories.map(c => <option key={c}>{c}</option>)}</select><select className={field} aria-label="Situação do produto" value={status} onChange={e => setStatus(e.target.value)}><option value="">Todos os status</option><option value="active">Ativos</option><option value="inactive">Inativos</option></select></div>
      <SectionHead title="Catálogo" description={`${products.length} ${products.length === 1 ? 'produto encontrado' : 'produtos encontrados'}`} />
      <div className="mt-4 divide-y divide-line">
        {products.map(p => <div key={p.id} className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-2 rounded-md py-3 hover:bg-paper sm:gap-3 sm:px-2 lg:grid-cols-[auto_minmax(0,1fr)_minmax(0,10rem)_auto_auto]">
          <span className="grid h-10 w-10 place-items-center rounded-lg bg-gold-light text-[#78571d]"><ProductIcon category={p.category} size={19} /></span>
          <div className="min-w-0"><strong className="block break-words">{productLabel(p)}</strong><p className="break-words text-sm text-muted">{p.description || 'Sem descrição'}</p><div className="mt-1 lg:hidden"><Badge tone={p.active ? 'green' : 'neutral'}>{p.active ? 'Ativo' : 'Inativo'}</Badge></div></div>
          <span className="hidden text-sm text-muted lg:block">{p.category}</span>
          <div className="text-right"><strong className="block tabular-nums">{money(p.price)}</strong><span className="mt-1 hidden lg:inline-flex"><Badge tone={p.active ? 'green' : 'neutral'}>{p.active ? 'Ativo' : 'Inativo'}</Badge></span></div>
          <div className="col-span-full flex justify-end gap-2 lg:col-span-1"><Button className="!px-3" onClick={() => setEdit(p)} aria-label={`Editar ${productLabel(p)}`}><Pencil size={16} /><span>Editar</span></Button><Button variant="quiet" className="!px-3" onClick={() => setToggle(p)} aria-label={`${p.active ? 'Desativar' : 'Ativar'} ${productLabel(p)}`}><Power size={17} /><span className="lg:hidden xl:inline">{p.active ? 'Desativar' : 'Ativar'}</span></Button></div>
        </div>)}
        {!products.length && <Empty>Nenhum produto encontrado neste filtro.</Empty>}
      </div>
    </section>
    {edit && <ProductForm product={edit === 'new' ? undefined : edit} categories={store.settings.categories} close={() => setEdit(null)} save={value => {
      if (update(s => {
        if (!Number.isSafeInteger(value.price) || value.price <= 0 || !value.name || !s.settings.categories.includes(value.category)) throw new Error('Confira o nome, a categoria e o preço do produto.')
        const label = productLabel(value)
        if (s.products.some(p => p.id !== value.id && matches(productLabel(p), label) && matches(label, productLabel(p)))) throw new Error('Já existe um produto com esse nome e tamanho.')
        return { ...s, products: edit === 'new' ? [...s.products, value] : s.products.map(p => p.id === value.id ? { ...value, active: p.active } : p) }
      }, edit === 'new' ? 'Produto cadastrado.' : 'Produto atualizado. Os preços das comandas foram preservados.')) setEdit(null)
    }} />}
    {toggle && <Modal title={`${toggle.active ? 'Desativar' : 'Ativar'} produto?`} description={toggle.active ? `${productLabel(toggle)} sairá do cardápio de novas comandas. Seu histórico será preservado.` : `${productLabel(toggle)} voltará a aparecer no cardápio.`} close={() => setToggle(null)}><form onSubmit={e => { e.preventDefault(); if (update(s => ({ ...s, products: s.products.map(p => p.id === toggle.id ? { ...p, active: !toggle.active } : p) }), toggle.active ? 'Produto desativado.' : 'Produto ativado.')) setToggle(null) }}><Actions close={() => setToggle(null)} label={toggle.active ? 'Desativar produto' : 'Ativar produto'} danger={toggle.active} /></form></Modal>}
  </>
}
function ProductForm({ product, categories, close, save }: { product?: Product; categories: string[]; close: () => void; save: (p: Product) => void }) {
  const [id] = useState(() => product?.id ?? uid())
  const [name, setName] = useState(product?.name ?? '')
  const [size, setSize] = useState(product?.size ?? '')
  const [category, setCategory] = useState(product?.category ?? categories[0] ?? '')
  const [description, setDescription] = useState(product?.description ?? '')
  const [price, setPrice] = useState(product ? (product.price / 100).toFixed(2).replace('.', ',') : '')
  return <Modal title={product ? 'Editar produto' : 'Novo produto'} description="Cadastre cada tamanho como um produto separado. Nome e preço de itens já adicionados não mudam." close={close}><form className="grid gap-4" onSubmit={e => { e.preventDefault(); save({ id, name: name.trim(), size: size.trim() || undefined, description: description.trim(), category, price: cents(price), active: product?.active ?? true }) }}><Field label="Nome do produto"><input autoFocus required maxLength={90} className={field} value={name} onChange={e => setName(e.target.value)} /></Field><Field label="Embalagem ou tamanho (opcional)"><input maxLength={50} className={field} value={size} onChange={e => setSize(e.target.value)} placeholder="Ex.: Lata 350 ml" /></Field><Field label="Categoria"><select required className={field} value={category} onChange={e => setCategory(e.target.value)}>{categories.map(c => <option key={c}>{c}</option>)}</select></Field><Field label="Descrição"><textarea maxLength={300} className={field} value={description} onChange={e => setDescription(e.target.value)} /></Field><Field label="Preço (R$)"><input required inputMode="decimal" className={field} value={price} onChange={e => setPrice(e.target.value)} placeholder="0,00" /></Field><Actions close={close} label="Salvar produto" /></form></Modal>
}

export function Customers({ store: s, update, execute, openOrder, inspect }: { store: Store; update: Update; execute: Execute; openOrder: (id: string) => void; inspect: (e: EventRow) => void }) {
  const [query, setQuery] = useState('')
  const [pendingOnly, setPendingOnly] = useState(false)
  const [selected, setSelected] = useState('')
  const [edit, setEdit] = useState<Customer | 'new' | null>(null)
  const [pay, setPay] = useState('')
  const creditOrders = s.orders.filter(o => o.status === 'done' && credit(o))
  const outstanding = (id: string) => customerDebt(s, id)
  const customers = s.customers.filter(c => matches(`${c.name} ${c.phone}`, query) && (!pendingOnly || outstanding(c.id) > 0))
  const current = s.customers.find(c => c.id === selected)
  const personalCredit = creditOrders.filter(o => o.customerId === current?.id)
  const purchases = s.orders.filter(o => o.customerId === current?.id && o.status === 'done').sort((a, b) => b.ended!.localeCompare(a.ended!))
  const repayments = timeline(s).filter(r => r.kind === 'Pagamento de fiado' && personalCredit.some(o => o.id === r.orderId))
  const paymentOrder = personalCredit.find(o => o.id === pay)
  const credits = current ? personalCredit : creditOrders
  return <>
    {current && <Button variant="quiet" className="mb-2 !pl-0" onClick={() => setSelected('')}><ArrowLeft size={17} /> Todos os clientes</Button>}
    <Heading label="CADASTROS E CRÉDITO" title={current?.name ?? 'Clientes e fiado'} description={current ? `${current.phone || 'Sem telefone'}${current.notes ? ` · ${current.notes}` : ''}` : 'Cadastre clientes e controle as vendas a prazo e os recebimentos.'} action={current ? <Button onClick={() => setEdit(current)}><Pencil size={16} /> Editar cliente</Button> : <Button variant="primary" onClick={() => setEdit('new')}><Plus size={18} /> Novo cliente</Button>} />
    <div className="mb-5 grid grid-cols-2 gap-3 sm:grid-cols-3"><Metric label="Total no fiado" value={money(sum(credits, credit))} note="Valor original das dívidas" icon={HandCoins} /><Metric label="Pago no fiado" value={money(sum(credits, o => paidDebt(s, o.id)))} note="Pagamentos já recebidos" icon={CircleCheck} tone="green" /><Metric label="Saldo em aberto" value={money(sum(credits, o => debt(s, o)))} note="Valor ainda a receber" icon={Wallet} /></div>
    {current && outstanding(current.id) > 0 && <div className="mb-4"><Button variant="primary" onClick={() => setPay('customer')}><HandCoins size={17} /> Receber sobre o saldo total</Button></div>}
    {!current ? <section className={`${panel} p-4 sm:p-5`}><SectionHead title="Clientes cadastrados" description={`${customers.length} ${customers.length === 1 ? 'cliente encontrado' : 'clientes encontrados'}`} /><div className="my-4 flex flex-wrap items-center gap-3"><div className="w-full sm:max-w-80"><SearchBox value={query} change={setQuery} placeholder="Buscar por nome ou telefone" /></div><label className="inline-flex min-h-11 items-center gap-2"><input type="checkbox" checked={pendingOnly} onChange={e => setPendingOnly(e.target.checked)} className="size-4 accent-gold" /> Somente com saldo em aberto</label></div><div className="divide-y divide-line">{customers.map(c => <button key={c.id} onClick={() => setSelected(c.id)} className="grid min-h-15 w-full grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 rounded-md px-1 py-3 text-left hover:bg-paper"><span className="grid h-9 w-9 place-items-center rounded-lg bg-gold-light text-[#78571d]"><UserRound size={18} /></span><span><strong className="block">{c.name}</strong><span className="text-sm text-muted">{c.phone || 'Sem telefone'}</span></span><span className="text-right"><strong className="block">{money(outstanding(c.id))}</strong><span className="text-sm text-muted">{outstanding(c.id) ? 'Em aberto' : 'Sem pendência'}</span></span></button>)}{!customers.length && <Empty>Nenhum cliente encontrado.</Empty>}</div></section> : <>
      <section className={`${panel} mb-4 p-4 sm:p-5`}><SectionHead title="Dívidas por comanda" description="Registre um pagamento parcial ou integral para cada comanda." /><div className="mt-4 grid gap-3 sm:grid-cols-2">{personalCredit.map(o => <div key={o.id} className="rounded-xl border border-line p-3"><div className="flex flex-wrap items-center justify-between gap-2"><Button variant="quiet" className="!px-1" onClick={() => openOrder(o.id)}><ReceiptText size={16} /> Comanda {orderNo(o)}</Button><Badge tone={debt(s, o) > 0 ? 'gold' : 'green'}>{debt(s, o) > 0 ? 'Em aberto' : 'Quitada'}</Badge></div><p className="text-sm text-muted">{dateLabel(o.ended!)}</p><dl className="my-3 grid grid-cols-2 gap-1 text-sm"><dt>Valor original</dt><dd className="text-right">{money(credit(o))}</dd><dt>Pago</dt><dd className="text-right">{money(paidDebt(s, o.id))}</dd><dt className="font-bold">Restante</dt><dd className="text-right font-bold">{money(debt(s, o))}</dd></dl>{debt(s, o) > 0 && <Button variant="primary" className="w-full" onClick={() => setPay(o.id)}><HandCoins size={17} /> Registrar pagamento</Button>}</div>)}</div>{!personalCredit.length && <Empty>Este cliente não tem compras no fiado.</Empty>}</section>
      <div className="grid gap-4 xl:grid-cols-2"><section className={`${panel} p-4 sm:p-5`}><SectionHead title="Histórico de compras" /><div className="mt-3 divide-y divide-line">{purchases.length ? purchases.map(o => <button key={o.id} onClick={() => openOrder(o.id)} className="flex min-h-13 w-full items-center justify-between gap-2 rounded-md px-1 py-2 text-left hover:bg-paper"><span><strong className="block">Comanda {orderNo(o)}</strong><span className="text-sm text-muted">{dateLabel(o.ended!, true)}</span></span><OrderStatus status={o.status} /><strong>{money(total(o))}</strong></button>) : <Empty>Nenhuma compra registrada.</Empty>}</div></section><section className={`${panel} p-4 sm:p-5`}><SectionHead title="Histórico de pagamentos do fiado" /><div className="mt-3"><EventList rows={repayments} inspect={inspect} /></div></section></div>
    </>}
    {edit && <CustomerForm customer={edit === 'new' ? undefined : edit} close={() => setEdit(null)} save={c => { if (update(s => { if (!c.name) throw new Error('Informe o nome do cliente.'); return { ...s, customers: edit === 'new' ? [...s.customers, c] : s.customers.map(old => old.id === c.id ? c : old) } }, edit === 'new' ? 'Cliente cadastrado.' : 'Cliente atualizado.')) { setEdit(null); setSelected(c.id) } }} />}
    {current && (paymentOrder || pay === 'customer') && <DebtForm key={pay} store={s} customer={current} order={paymentOrder} close={() => setPay('')} execute={execute} />}
  </>
}
function CustomerForm({ customer, close, save }: { customer?: Customer; close: () => void; save: (c: Customer) => void }) {
  const [id] = useState(() => customer?.id ?? uid())
  const [name, setName] = useState(customer?.name ?? '')
  const [phone, setPhone] = useState(customer?.phone ?? '')
  const [notes, setNotes] = useState(customer?.notes ?? '')
  return <Modal title={customer ? 'Editar cliente' : 'Novo cliente'} close={close}><form className="grid gap-4" onSubmit={e => { e.preventDefault(); save({ id, name: name.trim(), phone: phone.trim(), notes: notes.trim() }) }}><Field label="Nome completo"><input autoFocus className={field} required maxLength={100} value={name} onChange={e => setName(e.target.value)} /></Field><Field label="Telefone (opcional)"><input type="tel" className={field} maxLength={25} value={phone} onChange={e => setPhone(e.target.value)} placeholder="(19) 99999-9999" /></Field><Field label="Observações (opcional)"><textarea className={field} maxLength={350} value={notes} onChange={e => setNotes(e.target.value)} /></Field><Actions close={close} label="Salvar cliente" /></form></Modal>
}
function DebtForm({ store, order, customer, close, execute }: { store: Store; order?: Order; customer: Customer; close: () => void; execute: Execute }) {
  const [token] = useState(uid)
  const available = store.settings.methods.filter((m): m is RealMethod => m !== 'Fiado')
  const [method, setMethod] = useState<RealMethod | ''>(available[0] ?? '')
  const balance = order ? debt(store, order) : customerDebt(store, customer.id)
  const [value, setValue] = useState((balance / 100).toFixed(2).replace('.', ','))
  const amount = cents(value)
  return <Modal title="Receber pagamento de fiado" description={`${order ? `Comanda ${orderNo(order)}` : customer.name} · Saldo atual de ${money(balance)}.`} close={close}><form className="grid gap-4" onSubmit={e => { e.preventDefault(); if (method && execute({ type: 'repay', id: order?.id, customerId: customer.id, amount, method }, 'Pagamento recebido e saldo do cliente atualizado.', token)) close() }}><Field label="Valor a receber (R$)"><input autoFocus required inputMode="decimal" className={field} value={value} onChange={e => setValue(e.target.value)} /></Field><Field label="Forma de pagamento"><select required className={field} value={method} onChange={e => setMethod(e.target.value as RealMethod)}>{!available.length && <option value="">Nenhuma forma ativa</option>}{available.map(m => <option key={m}>{m}</option>)}</select></Field>{!order && <p className="text-sm text-muted">O valor será distribuído pelas comandas pendentes, da mais antiga para a mais recente.</p>}<p className="text-sm text-muted">Saldo após o pagamento: <strong>{money(Math.max(0, balance - (amount || 0)))}</strong></p><Actions close={close} label="Confirmar recebimento" disabled={!method || !(amount > 0 && amount <= balance)} /></form></Modal>
}

type CashAction = 'open' | 'close' | 'in' | 'out' | 'expense'
export function Cash({ store: s, execute, inspect }: { store: Store; execute: Execute; inspect: (e: EventRow) => void }) {
  const [action, setAction] = useState<CashAction | ''>('')
  const [selected, setSelected] = useState('')
  const reg = activeRegister(s)
  const current = (selected && s.registers.find(r => r.id === selected)) || reg || s.registers.at(-1)
  const expected = current ? cashBalance(s, current) : 0
  const transactionIds = new Set(current ? [...s.receipts.filter(r => r.registerId === current.id && r.method === 'Dinheiro').map(r => r.id), ...s.movements.filter(r => r.registerId === current.id).map(r => r.id)] : [])
  const rows = timeline(s).filter(r => transactionIds.has(r.id))
  const delta = (current?.counted ?? 0) - expected
  return <>
    <Heading label="OPERAÇÃO FINANCEIRA" title="Caixa" description="Controle o dinheiro físico, do troco inicial ao fechamento." action={reg ? <><Button onClick={() => setAction('in')}><ArrowDownLeft size={17} /> Entrada</Button><Button onClick={() => setAction('out')}><ArrowUpRight size={17} /> Retirada</Button><Button onClick={() => setAction('expense')}><ReceiptText size={17} /> Despesa</Button><Button variant="primary" onClick={() => setAction('close')}><Wallet size={17} /> Fechar caixa</Button></> : <Button variant="primary" onClick={() => setAction('open')}><Plus size={17} /> Abrir caixa</Button>} />
    <div className="mb-4 flex flex-wrap items-center gap-3"><Badge tone={reg ? 'green' : 'neutral'}>{reg ? 'Caixa aberto' : 'Caixa fechado'}</Badge><span className="text-sm text-muted">Pix, cartões e vendas a prazo não alteram o saldo físico.</span></div>
    {current && <><div className="mb-4 grid grid-cols-2 gap-3 sm:grid-cols-3"><Metric label="Saldo inicial" value={money(current.initial)} note={dateLabel(current.opened, true)} icon={Wallet} /><Metric label="Saldo esperado" value={money(expected)} note="Somente dinheiro físico" icon={HandCoins} tone="green" /><Metric label={current.closed ? 'Diferença no fechamento' : 'Movimentações'} value={current.closed ? money(delta) : rows.length} note={current.closed ? `Contado: ${money(current.counted ?? 0)}` : 'Nesta sessão do caixa'} icon={ClipboardList} tone={current.closed && delta !== 0 ? 'red' : 'neutral'} /></div>
      <section className={`${panel} p-4 sm:p-5`}><SectionHead title="Histórico do caixa" description={current.closed ? `Sessão fechada em ${dateLabel(current.closed, true)}${delta === 0 ? ' · Sem diferença' : delta < 0 ? ' · Faltou dinheiro' : ' · Sobrou dinheiro'}` : `Sessão aberta em ${dateLabel(current.opened, true)}`} action={<select className={field} aria-label="Sessão do caixa" value={current.id} onChange={e => setSelected(e.target.value)}>{[...s.registers].reverse().map(r => <option key={r.id} value={r.id}>{dateLabel(r.opened, true)} · {r.closed ? 'Fechado' : 'Aberto'}</option>)}</select>} /><div className="mt-3"><EventList rows={rows} inspect={inspect} /></div></section></>}
    {!current && <Empty>Abra um caixa para começar a registrar movimentações.</Empty>}
    {action && <CashForm key={action} mode={action} store={s} close={() => setAction('')} execute={execute} done={() => { setSelected(''); setAction('') }} />}
  </>
}
function CashForm({ mode, store, close, execute, done }: { mode: CashAction; store: Store; close: () => void; execute: Execute; done: () => void }) {
  const [token] = useState(uid)
  const [value, setValue] = useState(mode === 'open' ? '0,00' : '')
  const [reason, setReason] = useState('')
  const [category, setCategory] = useState<ExpenseCategory | ''>('')
  const reg = activeRegister(store)
  const [registerId] = useState(() => reg?.id ?? '')
  const expected = reg ? cashBalance(store, reg) : 0
  const amount = cents(value)
  const title = { open: 'Abrir caixa', close: 'Fechar caixa', in: 'Registrar entrada', out: 'Registrar retirada', expense: 'Registrar despesa operacional' }[mode]
  const message = { open: 'Caixa aberto.', close: 'Caixa fechado. Confira o resumo do fechamento.', in: 'Entrada de caixa registrada.', out: 'Retirada de caixa registrada.', expense: 'Despesa registrada no caixa.' }[mode]
  const movement = mode === 'in' || mode === 'out' || mode === 'expense'
  const delta = amount - expected
  return <Modal title={title} description={mode === 'close' ? 'Confira o dinheiro contado. Comandas abertas continuam disponíveis no próximo caixa.' : 'Confira o valor em dinheiro antes de confirmar.'} close={close}><form className="grid gap-4" onSubmit={e => { e.preventDefault(); if (mode === 'expense' && !category) return; const op = mode === 'open' ? { type: 'openRegister' as const, amount } : mode === 'close' ? { type: 'closeRegister' as const, registerId, amount } : { type: 'movement' as const, registerId, amount: mode === 'in' ? amount : -amount, reason, category: mode === 'expense' && category ? category : undefined }; if (execute(op, message, token)) done() }}><Field label={mode === 'close' ? 'Valor contado (R$)' : mode === 'open' ? 'Troco inicial (R$)' : 'Valor (R$)'}><input autoFocus required inputMode="decimal" className={field} value={value} onChange={e => setValue(e.target.value)} placeholder="0,00" /></Field>{movement && <Field label={mode === 'expense' ? 'Descrição da despesa' : 'Motivo'}><input required className={field} maxLength={140} value={reason} onChange={e => setReason(e.target.value)} placeholder={mode === 'in' ? 'Ex.: reforço de troco' : 'Ex.: compra de gelo'} /></Field>}{mode === 'expense' && <Field label="Categoria da despesa"><select required className={field} value={category} onChange={e => setCategory(e.target.value as ExpenseCategory)}><option value="">Selecione a categoria</option>{expenseCategories.map(c => <option key={c}>{c}</option>)}</select></Field>}{mode === 'close' && <div className="grid gap-1 rounded-lg bg-paper p-3"><p>Esperado: <strong>{money(expected)}</strong></p><p>Contado: <strong>{Number.isFinite(amount) ? money(amount) : '—'}</strong></p><p>Diferença: <strong>{Number.isFinite(delta) ? `${money(delta)} · ${delta < 0 ? 'Falta' : delta > 0 ? 'Sobra' : 'Sem diferença'}` : '—'}</strong></p></div>}<Actions close={close} label={`Confirmar ${mode === 'open' ? 'abertura' : mode === 'close' ? 'fechamento' : mode === 'in' ? 'entrada' : mode === 'expense' ? 'despesa' : 'retirada'}`} disabled={!Number.isFinite(amount) || (movement && (amount <= 0 || !reason.trim())) || (mode === 'expense' && !category)} /></form></Modal>
}

export function Settings({ store, update, error }: { store: Store; update: Update; error: (message: string) => void }) {
  const [settings, setSettings] = useState(store.settings)
  const [newCategory, setNewCategory] = useState('')
  const [remove, setRemove] = useState('')
  const [rename, setRename] = useState('')
  const [renameValue, setRenameValue] = useState('')
  const [renameMap, setRenameMap] = useState<Record<string, string>>({})
  const inUse = (name: string) => store.products.some(p => (Object.hasOwn(renameMap, p.category) ? renameMap[p.category] : p.category) === name)
  const set = <K extends keyof Store['settings']>(key: K, value: Store['settings'][K]) => setSettings(s => ({ ...s, [key]: value }))
  const add = () => {
    const name = newCategory.trim()
    if (!name) return error('Informe o nome da nova categoria.')
    if (settings.categories.some(c => matches(c, name) && matches(name, c))) return error('Já existe uma categoria com este nome.')
    set('categories', [...settings.categories, name]); setNewCategory('')
  }
  const save = () => { if (update(s => saveSettings(s, settings, renameMap), 'Configurações salvas neste navegador.')) setRenameMap({}) }
  const renameCategory = () => {
    const name = renameValue.trim()
    if (!name || settings.categories.some(c => c !== rename && matches(c, name) && matches(name, c))) return error('Informe um nome de categoria único.')
    const changes = Object.fromEntries(store.settings.categories.filter(c => (Object.hasOwn(renameMap, c) ? renameMap[c] : c) === rename).map(c => [c, name]))
    setRenameMap(previous => ({ ...previous, ...changes }))
    set('categories', settings.categories.map(c => c === rename ? name : c))
    setRename('')
  }
  return <>
    <Heading label="ADMINISTRAÇÃO" title="Configurações" description="Personalize as informações e preferências do estabelecimento." />
    <form className="grid gap-4" onSubmit={e => { e.preventDefault(); save() }}>
      <div className="grid gap-4 xl:grid-cols-2">
        <section className={`${panel} grid content-start gap-4 p-5`}><SectionHead title="Estabelecimento" icon={<StoreIcon size={18} />} />
          <div className="flex flex-wrap items-center gap-3"><Logo key={settings.logo} src={settings.logo} name={settings.name} className="h-16 w-16" /><Field label="Alterar logotipo"><input className={`${field} max-w-60 file:mr-2 file:font-semibold`} type="file" accept="image/png,image/jpeg,image/webp" onChange={e => { const file = e.target.files?.[0]; if (!file) return; if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type) || file.size > 1000000) { error('Use um arquivo PNG, JPG ou WebP de até 1 MB.'); e.target.value = ''; return } const reader = new FileReader(); reader.onload = () => { if (typeof reader.result === 'string') set('logo', reader.result) }; reader.onerror = () => error('Não foi possível ler a imagem.'); reader.readAsDataURL(file) }} /></Field><Button onClick={() => set('logo', '/kbritos.jpg')}>Usar logo padrão</Button></div>
          <Field label="Nome do estabelecimento"><input className={field} required maxLength={80} value={settings.name} onChange={e => set('name', e.target.value)} /></Field><Field label="Cidade e estado"><input required className={field} maxLength={80} value={settings.city} onChange={e => set('city', e.target.value)} /></Field><Field label="Período padrão dos gráficos"><select className={field} value={settings.defaultPeriod} onChange={e => set('defaultPeriod', e.target.value)}>{periods.filter(([id]) => id !== 'custom').map(([id, name]) => <option key={id} value={id}>{name}</option>)}</select></Field>
        </section>
        <section className={`${panel} p-5`}><SectionHead title="Formas de pagamento" description="Escolha o que estará disponível nas novas operações." /> <div className="mt-4 divide-y divide-line">{methods.map(m => <label key={m} className="flex min-h-11 cursor-pointer items-center justify-between gap-3 py-2 font-medium">{m}<input type="checkbox" className="size-4 accent-gold" checked={settings.methods.includes(m)} onChange={e => set('methods', methods.filter(method => method === m ? e.target.checked : settings.methods.includes(method)) as Method[])} /></label>)}</div></section>
      </div>
      <section className={`${panel} p-5`}><SectionHead title="Categorias de produtos" description="Renomear uma categoria atualiza os produtos do catálogo. Categorias em uso não podem ser removidas." /><div className="my-3 flex flex-wrap items-center gap-2">{settings.categories.map(c => <div key={c} className="flex items-center rounded-lg border border-line"><Button variant="quiet" aria-label={`Renomear categoria ${c}`} onClick={() => { setRename(c); setRenameValue(c) }}><Pencil size={15} /> {c}</Button><Button variant="quiet" className="!px-3" aria-label={`Remover categoria ${c}`} onClick={() => inUse(c) ? error('Esta categoria ainda está em uso no catálogo.') : setRemove(c)}>×</Button></div>)}</div><div className="flex flex-wrap items-end gap-2"><Field label="Nova categoria"><input className={field} maxLength={40} value={newCategory} onChange={e => setNewCategory(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); add() } }} /></Field><Button onClick={add}><Plus size={17} /> Adicionar categoria</Button></div></section>
      <div className="flex justify-end"><Button type="submit" variant="primary"><CircleCheck size={18} /> Salvar configurações</Button></div>
    </form>
    {remove && <Modal title="Remover categoria?" description={`A categoria “${remove}” será removida ao salvar as configurações.`} close={() => setRemove('')}><form onSubmit={e => { e.preventDefault(); set('categories', settings.categories.filter(c => c !== remove)); setRemove('') }}><Actions close={() => setRemove('')} label="Remover categoria" danger /></form></Modal>}
    {rename && <Modal title="Renomear categoria" description="A alteração será aplicada ao catálogo ao salvar as configurações." close={() => setRename('')}><form className="grid gap-3" onSubmit={e => { e.preventDefault(); renameCategory() }}><Field label="Nome da categoria"><input autoFocus required maxLength={40} className={field} value={renameValue} onChange={e => setRenameValue(e.target.value)} /></Field><Actions close={() => setRename('')} label="Aplicar novo nome" /></form></Modal>}
  </>
}
