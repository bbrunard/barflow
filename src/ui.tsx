import { ArrowDownLeft, ArrowUpRight, Banknote, Beer, CalendarDays, Check, ChevronDown, CreditCard, HandCoins, QrCode, Search, X } from 'lucide-react'
import { createContext, useContext, useEffect, useRef, useState, type ButtonHTMLAttributes, type ReactNode } from 'react'
import { dateLabel, day, money, orderNo, rangeFor, type Method, type Store } from './domain'

export const field = 'min-h-11 w-full rounded-lg border border-line bg-white px-3 py-2 text-sm text-ink placeholder:text-muted focus:border-gold'
export const panel = 'min-w-0 rounded-xl border border-line bg-white shadow-[0_2px_4px_#35290f04]'
export const muted = 'text-sm text-muted'
export const Feedback = createContext<{ text: string; error: boolean } | null>(null)
export const methodIcons = { Pix: QrCode, Dinheiro: Banknote, 'Cartão de débito': CreditCard, 'Cartão de crédito': CreditCard, Fiado: HandCoins }
export function Button({ children, variant = 'secondary', className = '', ...props }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'secondary' | 'quiet' | 'danger' }) {
  const styles = { primary: 'border-[#ba8a1e] bg-[#c99727] text-[#201702] hover:bg-[#d4a739]', secondary: 'border-line bg-white text-ink hover:bg-[#f8f5ed]', quiet: 'border-transparent text-ink hover:bg-[#f5f1e8]', danger: 'border-red-700 bg-red-700 text-white hover:bg-red-800' }
  return <button type="button" className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border px-3.5 py-2 text-sm font-semibold transition active:scale-[.98] disabled:opacity-50 ${styles[variant]} ${className}`} {...props}>{children}</button>
}
export function Badge({ children, tone = 'neutral' }: { children: ReactNode; tone?: 'green' | 'gold' | 'red' | 'neutral' }) {
  return <span className={`inline-flex w-fit items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${ { green: 'bg-[#eaf1e6] text-[#3e6038]', gold: 'bg-[#faf0d5] text-[#78540d]', red: 'bg-[#fbe9e5] text-[#992f25]', neutral: 'bg-[#f1efea] text-[#565249]' }[tone]}`}>{children}</span>
}
export function Logo({ src, name, className = '' }: { src: string; name: string; className?: string }) {
  const [failed, setFailed] = useState(false)
  return <span className={`grid shrink-0 place-items-center overflow-hidden rounded-lg bg-[#28251e] text-gold ${className}`}>{src && !failed ? <img className="h-full w-full object-cover" src={src} alt={name} onError={() => setFailed(true)} /> : <Beer size={21} aria-label={name} />}</span>
}
export function Heading({ label, title, description, action }: { label?: string; title: string; description: string; action?: ReactNode }) {
  return <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
    <div>{label && <div className="mb-2 flex items-center gap-2 text-xs font-bold tracking-[.15em] text-[#78591f] uppercase"><span className="h-1.5 w-1.5 rounded-full bg-gold" />{label}</div>}
      <h1 className="text-[29px] leading-tight font-extrabold tracking-[-.045em] sm:text-[34px]">{title}</h1>
      <p className="mt-1.5 text-sm leading-relaxed text-muted">{description}</p>
    </div>{action && <div className="flex flex-wrap gap-2">{action}</div>}
  </div>
}
export function SectionHead({ title, description, action, icon }: { title: string; description?: string; action?: ReactNode; icon?: ReactNode }) {
  return <div className="flex flex-wrap items-center justify-between gap-2">
    <div><h2 className="flex items-center gap-2 text-[17px] font-bold tracking-[-.027em]">{icon}{title}</h2>{description && <p className="mt-1 text-sm text-muted">{description}</p>}</div>{action}
  </div>
}
export function Field({ label, children }: { label: string; children: ReactNode }) {
  return <label className="grid min-w-0 gap-1.5 text-sm font-semibold">{label}{children}</label>
}
export function SearchBox({ value, change, placeholder }: { value: string; change: (v: string) => void; placeholder: string }) {
  return <label className="relative block min-w-0"><Search size={17} className="pointer-events-none absolute top-3.5 left-3 text-muted" /><input className={`${field} pl-9`} value={value} onChange={e => change(e.target.value)} placeholder={placeholder} aria-label={placeholder} /></label>
}
export function Empty({ children }: { children: ReactNode }) {
  return <div className="rounded-lg border border-dashed border-line bg-paper px-4 py-7 text-center text-sm text-muted">{children}</div>
}
export function Modal({ title, description, close, children, wide }: { title: string; description?: string; close: () => void; children: ReactNode; wide?: boolean }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const feedback = useContext(Feedback)
  useEffect(() => {
    const element = dialog.current
    const previous = document.activeElement as HTMLElement | null
    element?.showModal()
    return () => { element?.close(); if (previous?.isConnected) previous.focus() }
  }, [])
  return <dialog ref={dialog} aria-labelledby="dialog-title" onCancel={e => { e.preventDefault(); close() }} className={`fixed inset-0 m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] ${wide ? 'max-w-3xl' : 'max-w-lg'} animate-arrive overflow-auto rounded-2xl border border-line bg-white p-5 text-ink shadow-xl backdrop:bg-[#171614]/55 sm:p-6`}>
    <div className="mb-5 flex items-start justify-between gap-3"><div><h2 id="dialog-title" className="text-xl font-bold tracking-tight">{title}</h2>{description && <p className="mt-1.5 text-sm text-muted">{description}</p>}</div><Button variant="quiet" className="shrink-0 !px-3" onClick={close} aria-label="Fechar janela"><X size={19} /></Button></div>
    {feedback?.error && <p role="alert" className="mb-4 rounded-lg bg-red-50 p-3 text-red-900">{feedback.text}</p>}
    {children}
  </dialog>
}
export function Actions({ close, label = 'Salvar', danger = false, disabled = false }: { close: () => void; label?: string; danger?: boolean; disabled?: boolean }) {
  return <div className="mt-2 flex flex-wrap justify-end gap-2 border-t border-line pt-4"><Button onClick={close}>Cancelar</Button><Button variant={danger ? 'danger' : 'primary'} type="submit" disabled={disabled}>{!danger && <Check size={16} />} {label}</Button></div>
}
export const periods = [['today', 'Hoje'], ['7', 'Últimos 7 dias'], ['30', 'Últimos 30 dias'], ['month', 'Este mês'], ['custom', 'Período personalizado']]
export function usePeriod(initial = '7') {
  const [period, setPeriod] = useState(initial)
  const [from, setFrom] = useState(day())
  const [to, setTo] = useState(day())
  return { period, setPeriod, from, setFrom, to, setTo, range: rangeFor(period, from, to) }
}
export function PeriodControl({ values, compact }: { values: ReturnType<typeof usePeriod>; compact?: boolean }) {
  return <div className="flex flex-wrap items-end gap-2">
    <label className="relative inline-block"><CalendarDays size={16} className="pointer-events-none absolute top-3.5 left-3 text-muted" /><select className={`${field} appearance-none pr-8 pl-9 font-semibold ${compact ? 'min-w-36' : ''}`} aria-label="Período" value={values.period} onChange={e => values.setPeriod(e.target.value)}>{periods.map(([id, label]) => <option key={id} value={id}>{label}</option>)}</select><ChevronDown size={15} className="pointer-events-none absolute top-3.5 right-2.5 text-muted" /></label>
    {values.period === 'custom' && <><Field label="Data inicial"><input className={field} type="date" value={values.from} max={values.to} onChange={e => values.setFrom(e.target.value)} /></Field><Field label="Data final"><input className={field} type="date" value={values.to} min={values.from} onChange={e => values.setTo(e.target.value)} /></Field></>}
  </div>
}
export type EventRow = { id: string; date: string; title: string; detail: string; amount: number; method?: Method; kind: string; orderId?: string; registerId?: string; payer?: string; category?: string }
export function timeline(s: Store): EventRow[] {
  return [
    ...s.receipts.map(r => { const o = s.orders.find(o => o.id === r.orderId); return { ...r, title: r.kind === 'debt' ? 'Recebimento de fiado' : `Comanda ${o ? orderNo(o) : ''}`, detail: r.kind === 'debt' && o ? `Comanda ${orderNo(o)}` : 'Recebimento', kind: r.kind === 'debt' ? 'Pagamento de fiado' : 'Recebimento de venda' } }),
    ...s.orders.filter(o => o.status === 'done').flatMap(o => o.portions.flatMap((p, i) => p.method === 'Fiado' ? [{ id: p.id ?? `credit-${o.id}-${i}`, date: p.date ?? o.ended!, title: `Comanda ${orderNo(o)}`, detail: 'Venda a prazo', amount: p.amount, method: p.method, kind: 'Venda no fiado', orderId: o.id }] : [])),
    ...s.movements.map(m => ({ ...m, title: m.reason, detail: m.category ?? (m.amount > 0 ? 'Entrada manual' : 'Retirada'), kind: m.category ? 'Despesa operacional' : 'Movimentação de caixa' })),
  ].sort((a, b) => b.date.localeCompare(a.date))
}
export function EventList({ rows, inspect, compact = false }: { rows: EventRow[]; inspect: (event: EventRow) => void; compact?: boolean }) {
  if (!rows.length) return <Empty>Nenhuma movimentação encontrada.</Empty>
  return <div className="divide-y divide-line">{rows.map(r => {
    const Icon = r.method ? methodIcons[r.method] : r.amount > 0 ? ArrowDownLeft : ArrowUpRight
    return <button key={r.id} onClick={() => inspect(r)} className="grid min-h-13 w-full grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-2.5 px-1 py-2 text-left transition hover:bg-paper sm:gap-3">
      <span className={`grid h-8 w-8 place-items-center rounded-lg ${r.method === 'Fiado' ? 'bg-gold-light text-[#775513]' : 'bg-[#eef1e9] text-[#46553b]'}`}><Icon size={16} /></span>
      <span className="min-w-0"><span className="block font-semibold">{r.title}</span><span className="block text-sm text-muted">{r.method || r.detail}{r.payer && ` · ${r.payer}`}{!compact && ` · ${dateLabel(r.date, true)}`}</span></span>
      <span className="text-right font-bold tabular-nums">{money(r.amount)}{compact && <span className="block text-sm font-normal text-muted">{dateLabel(r.date, true).split(', ').at(-1)}</span>}</span>
    </button>
  })}</div>
}
