import { Beer, ChartNoAxesColumnIncreasing, ChevronRight, CircleAlert, CircleCheck, HandCoins, LayoutDashboard, Menu, Package, ReceiptText, Settings as SettingsIcon, Wallet, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import Dashboard, { Reports } from './Dashboard'
import { activeRegister, createOrder, dateLabel, day, money, orderNo, repository, transact, uid, type Operation, type Store } from './domain'
import { Cash, Customers, Products, Settings } from './Management'
import { NewOrder, Orders, type Update } from './Orders'
import { Badge, Button, Feedback, Logo, Modal, type EventRow } from './ui'

const navGroups = [
  { label: 'OPERAÇÃO', items: [{ id: 'painel', name: 'Visão geral', icon: LayoutDashboard }, { id: 'pedidos', name: 'Comandas', icon: ReceiptText }, { id: 'produtos', name: 'Produtos', icon: Package }, { id: 'fiado', name: 'Clientes e fiado', icon: HandCoins }] },
  { label: 'FINANCEIRO', items: [{ id: 'caixa', name: 'Caixa', icon: Wallet }, { id: 'relatorios', name: 'Relatórios', icon: ChartNoAxesColumnIncreasing }] },
  { label: 'PREFERÊNCIAS', items: [{ id: 'configuracoes', name: 'Configurações', icon: SettingsIcon }] },
] as const
const entries = navGroups.flatMap(g => [...g.items])
type View = typeof entries[number]['id']
function readRoute(): { view: View; order: string } {
  const [key, order] = window.location.hash.replace(/^#\/?/, '').split('/')
  const view = entries.find(n => n.id === key)?.id ?? 'painel'
  return { view, order: view === 'pedidos' ? order ?? '' : '' }
}
export default function App() {
  const [store, setStore] = useState(repository.load)
  const storeRef = useRef(store)
  const [route, setRoute] = useState(readRoute)
  const [mobile, setMobile] = useState(false)
  const [newOpen, setNewOpen] = useState(false)
  const [event, setEvent] = useState<EventRow | null>(null)
  const [toast, setToast] = useState<{ text: string; error: boolean } | null>(null)
  const timer = useRef<number | undefined>(undefined)
  const [, setPageDay] = useState(() => day())
  const mainHeading = useRef<HTMLElement>(null)
  const first = useRef(true)
  useEffect(() => {
    const onHash = () => { setRoute(readRoute()); setMobile(false) }
    window.addEventListener('hashchange', onHash)
    const unsubscribe = repository.subscribe(next => { storeRef.current = next; setStore(next) })
    const dayTimer = window.setInterval(() => setPageDay(day()), 30000)
    return () => { window.removeEventListener('hashchange', onHash); unsubscribe(); window.clearInterval(dayTimer); window.clearTimeout(timer.current) }
  }, [])
  useEffect(() => {
    document.title = `BarFlow — ${store.settings.name}`
  }, [store.settings.name])
  useEffect(() => {
    if (first.current) { first.current = false; return }
    mainHeading.current?.focus({ preventScroll: true })
    window.scrollTo({ top: 0 })
  }, [route.view, route.order])
  const notify = (text: string, error = false) => {
    window.clearTimeout(timer.current)
    setToast({ text, error })
    timer.current = window.setTimeout(() => setToast(null), error ? 7200 : 4200)
  }
  const update: Update = (fn, message) => {
    let next: Store
    try { next = fn(repository.latest() ?? storeRef.current) }
    catch (err) { notify(err instanceof Error ? err.message : 'Não foi possível concluir a operação.', true); return false }
    try { repository.save(next) }
    catch { notify('Não foi possível salvar neste navegador. Libere espaço e tente novamente.', true); return false }
    storeRef.current = next
    setStore(next)
    if (message) notify(message)
    return true
  }
  const execute = (operation: Operation, message: string, token: string) => update(s => transact(s, operation, token), message)
  const go = (view: View, order = '') => {
    setMobile(false)
    const hash = `#/${view}${order ? `/${order}` : ''}`
    if (window.location.hash !== hash) window.location.hash = hash
  }
  const openOrder = (id: string) => go('pedidos', id)
  const create = (title: string, customerId: string, notes: string) => {
    const id = uid()
    if (update(s => createOrder(s, title, customerId, notes, id), 'Comanda aberta com sucesso.')) {
      setNewOpen(false); openOrder(id)
    }
  }
  const { view, order } = route
  const name = entries.find(n => n.id === view)?.name
  const reg = activeRegister(store)
  const openCount = store.orders.filter(o => o.status === 'open').length
  const detailOrder = event && store.orders.find(o => o.id === event.orderId)
  const detailRegister = event && store.registers.find(r => r.id === event.registerId)
  const navigation = (small: boolean) => <nav aria-label="Menu principal" className={small ? 'grid gap-4' : 'grid gap-6 px-2 lg:px-4'}>
    {navGroups.map(group => <div key={group.label}><div className={`mb-2 px-2.5 text-xs font-bold tracking-[.14em] text-[#b2a99a] ${small ? '' : 'hidden lg:block'}`}>{group.label}</div>
      <div className={small ? 'grid grid-cols-2 gap-1' : 'grid gap-1'}>{group.items.map(n => <a key={n.id} href={`#/${n.id}`} aria-current={view === n.id ? 'page' : undefined} onClick={() => setMobile(false)} aria-label={n.name} title={n.name} className={`group relative flex min-h-11 items-center gap-3 rounded-lg px-2.5 font-medium transition ${small ? '' : 'justify-center lg:justify-start'} ${view === n.id ? 'bg-[#c99727] font-bold text-[#211802]' : 'text-[#ddd8ce] hover:bg-[#2a2822] hover:text-white'}`}><n.icon size={19} className="shrink-0" strokeWidth={1.8} /><span className={small ? '' : 'hidden lg:block'}>{n.name}</span>{!small && n.id === 'pedidos' && openCount > 0 && <span className={`ml-auto hidden rounded-md px-1.5 py-0.5 text-xs lg:inline ${view === n.id ? 'bg-black/10' : 'bg-[#39342a] text-[#eed5a1]'}`}>{openCount}</span>}</a>)}</div>
    </div>)}
  </nav>
  const brand = <><span className="grid h-10 w-10 shrink-0 place-items-center rounded-[11px] bg-gold text-[#1d170a] shadow-[0_2px_10px_#c997272e]"><Beer size={23} strokeWidth={1.85} /></span><span><span className="block text-[22px] font-extrabold leading-none tracking-[-.055em] text-white">Bar<span className="text-[#e3b650]">Flow</span></span><span className="mt-1.5 block text-xs font-medium tracking-[.085em] text-[#c6bfb0] uppercase">Gestão de bar</span></span></>
  return <Feedback.Provider value={toast}>
    <a href="#conteudo" onClick={e => { e.preventDefault(); mainHeading.current?.focus() }} className="fixed top-2 left-2 z-50 -translate-y-20 rounded-lg bg-white px-4 py-3 focus:translate-y-0">Ir para o conteúdo</a>
    <aside className="fixed inset-y-0 left-0 z-20 hidden w-[72px] flex-col overflow-y-auto bg-[#171614] text-white md:flex lg:w-[234px]">
      <a href="#/painel" aria-label="BarFlow, visão geral" className="mx-3 mt-5 mb-7 flex min-h-12 items-center justify-center lg:mx-5 lg:mb-5 lg:justify-start lg:gap-3 [&>span:nth-child(2)]:hidden lg:[&>span:nth-child(2)]:block">{brand}</a>
      <div className="mx-4 mb-6 hidden items-center gap-2.5 rounded-xl border border-[#3b3529] bg-[#211f1a] p-2.5 lg:flex"><Logo key={store.settings.logo} src={store.settings.logo} name={store.settings.name} className="h-9 w-9" /><span className="min-w-0"><strong className="block truncate text-sm text-[#f5f0e6]">{store.settings.name}</strong><span className="block truncate text-sm text-[#c6bfb0]">{store.settings.city}</span></span></div>
      {navigation(false)}
      <div className="mt-auto px-3 pt-7 pb-4 lg:px-4">
        <div className="flex min-h-12 items-center justify-center gap-2 rounded-lg border border-[#39352c] bg-[#211f1a] px-2.5 lg:justify-start" title="Dados armazenados neste navegador"><span className="h-2 w-2 shrink-0 rounded-full bg-[#95a784]" /><span className="hidden text-sm font-medium text-[#dcd6c9] lg:block">Dados neste dispositivo</span></div>
      </div>
    </aside>
    <div className="min-h-screen md:ml-[72px] lg:ml-[234px]">
      <header className="relative z-10 border-b border-line bg-white">
        <div className="mx-auto flex min-h-16 max-w-[1680px] items-center justify-between gap-2 px-4 sm:px-7">
          <div className="hidden min-w-0 items-center gap-2.5 text-sm md:flex"><span className="truncate text-muted">BarFlow</span><ChevronRight size={14} className="shrink-0 text-muted" /><span className="truncate font-semibold">{name}</span></div>
          <a href="#/painel" className="flex items-center gap-2 rounded-xl bg-[#171614] px-2 py-1 md:hidden [&>span:nth-child(2)>span:last-child]:hidden [&>span:nth-child(2)>span:first-child]:pr-1 [&>span:nth-child(2)>span:first-child]:text-lg [&>span:first-child]:h-8 [&>span:first-child]:w-8" aria-label="BarFlow, visão geral">{brand}</a>
          <div className="flex items-center gap-2 sm:gap-3.5"><div className="hidden sm:block"><Badge tone="gold">Modo demonstração</Badge></div><div className="hidden h-6 w-px bg-line md:block" /><a href="#/caixa" aria-label={`Caixa ${reg ? 'aberto' : 'fechado'}, ir para caixa`} className="hidden min-h-11 items-center gap-2 rounded-lg px-1.5 text-sm font-medium text-muted hover:bg-paper md:inline-flex"><span className={`h-2 w-2 rounded-full ${reg ? 'bg-[#658158]' : 'bg-[#777169]'}`} /> Caixa {reg ? 'aberto' : 'fechado'}</a><Button variant="quiet" className="md:hidden" aria-expanded={mobile} aria-controls="mobile-menu" onClick={() => setMobile(v => !v)}>{mobile ? <X size={19} /> : <Menu size={19} />} Menu</Button></div>
        </div>
        {mobile && <div id="mobile-menu" className="border-t border-[#3b3529] bg-[#171614] p-4 md:hidden">{navigation(true)}</div>}
      </header>
      <main id="conteudo" ref={mainHeading} tabIndex={-1} className="mx-auto max-w-[1680px] px-4 pt-6 pb-8 outline-none sm:px-7 sm:pt-7">
        <div key={view} className="animate-arrive">
          {view === 'painel' && <Dashboard store={store} newOrder={() => setNewOpen(true)} openOrder={openOrder} navigate={go} inspect={setEvent} />}
          {view === 'pedidos' && <Orders store={store} selected={order} select={id => go('pedidos', id)} newOrder={() => setNewOpen(true)} update={update} execute={execute} />}
          {view === 'produtos' && <Products store={store} update={update} />}
          {view === 'fiado' && <Customers store={store} update={update} execute={execute} openOrder={openOrder} inspect={setEvent} />}
          {view === 'caixa' && <Cash store={store} execute={execute} inspect={setEvent} />}
          {view === 'relatorios' && <Reports store={store} inspect={setEvent} notify={notify} />}
          {view === 'configuracoes' && <Settings store={store} update={update} error={text => notify(text, true)} />}
        </div>
      </main>
    </div>
    {newOpen && <NewOrder store={store} close={() => setNewOpen(false)} create={create} />}
    {event && <Modal title={event.title} description={dateLabel(event.date, true)} close={() => setEvent(null)}><dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-3 rounded-lg bg-paper p-4"><dt>Tipo</dt><dd className="text-right font-semibold">{event.kind}</dd><dt>Descrição</dt><dd className="text-right font-semibold">{event.detail}</dd>{event.method && <><dt>Forma</dt><dd className="text-right font-semibold">{event.method}</dd></>}{event.payer && <><dt>Pagador</dt><dd className="text-right font-semibold break-words">{event.payer}</dd></>}{detailRegister && <><dt>Caixa</dt><dd className="text-right font-semibold">Aberto em {dateLabel(detailRegister.opened, true)}</dd></>}<dt>Valor</dt><dd className="text-right font-bold">{money(event.amount)}</dd></dl>{detailOrder && <Button className="mt-4" onClick={() => { setEvent(null); openOrder(detailOrder.id) }}>Ver comanda {orderNo(detailOrder)} <ChevronRight size={16} /></Button>}</Modal>}
    {toast && <div role={toast.error ? 'alert' : 'status'} className={`fixed right-4 bottom-4 left-4 z-40 flex animate-arrive items-center gap-2 rounded-xl border bg-white py-1 pr-1 pl-3 shadow-lg sm:left-auto sm:max-w-md ${toast.error ? 'border-red-300 text-red-900' : 'border-[#cddac5] text-[#304e2c]'}`}>{toast.error ? <CircleAlert className="shrink-0" size={20} /> : <CircleCheck className="shrink-0" size={20} />}<span className="grow font-semibold">{toast.text}</span><Button variant="quiet" className="!px-3" aria-label="Dispensar aviso" onClick={() => setToast(null)}><X size={16} /></Button></div>}
  </Feedback.Provider>
}
