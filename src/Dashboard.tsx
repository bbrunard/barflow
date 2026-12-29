import { ArrowDownToLine, ArrowRight, Banknote, CalendarDays, ChartNoAxesColumnIncreasing, CircleCheck, ClipboardList, HandCoins, Plus, ReceiptText, TrendingUp, Wallet, type LucideIcon } from 'lucide-react'
import { useState } from 'react'
import { activeRegister, cashBalance, dateLabel, day, finances, inRange, money, orderName, orderNo, remaining, shiftDay, sum, total, type Order, type Receipt, type Store } from './domain'
import { Badge, Button, Empty, EventList, Heading, PeriodControl, SectionHead, panel, timeline, usePeriod, type EventRow } from './ui'

const colors = ['#c99727', '#7d896f', '#d8bc75', '#525a49']
const payOrder = ['Pix', 'Dinheiro', 'Cartão de débito', 'Cartão de crédito'] as const
const dateFull = () => new Intl.DateTimeFormat('pt-BR', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'America/Sao_Paulo' }).format(new Date())
const shortMoney = (n: number) => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 }).format(n / 100)

export function Metric({ label, value, note, icon: Icon, tone = 'gold' }: { label: string; value: string | number; note: string; icon: LucideIcon; tone?: 'gold' | 'green' | 'neutral' | 'red' }) {
  const tones = { gold: 'bg-[#f8edcf] text-[#785715]', green: 'bg-[#eaf0e4] text-[#4c6341]', neutral: 'bg-[#eeece6] text-[#555148]', red: 'bg-[#faeae5] text-[#973a2c]' }
  return <div className={`${panel} animate-arrive px-4 py-3.5 transition hover:-translate-y-0.5 hover:shadow-sm`}>
    <div className={`mb-3 grid h-9 w-9 place-items-center rounded-lg ${tones[tone]}`}><Icon size={18} strokeWidth={1.9} /></div>
    <div className="text-sm font-medium text-muted">{label}</div>
    <div className="mt-1 text-[clamp(1.13rem,1.65vw,1.52rem)] leading-tight font-extrabold tracking-[-.05em] tabular-nums">{value}</div>
    <div className="mt-2 text-sm leading-snug text-muted">{note}</div>
  </div>
}

export function SalesChart({ sales, range }: { sales: Order[]; range: [string, string] }) {
  const [chosen, choose] = useState('')
  const [from, to] = range
  const length = from && to ? Math.round((Date.parse(to) - Date.parse(from)) / 86400000) + 1 : 0
  if (length < 1) return <Empty>Selecione um período válido.</Empty>
  const step = Math.ceil(length / 7)
  const bars = Array.from({ length: Math.ceil(length / step) }, (_, index) => {
    const start = shiftDay(from, index * step), end = shiftDay(from, Math.min(length - 1, (index + 1) * step - 1))
    const fmt = (v: string) => v.slice(8, 10) + '/' + v.slice(5, 7)
    const label = step === 1 && length > 1 && length <= 7 ? new Intl.DateTimeFormat('pt-BR', { weekday: 'short', timeZone: 'UTC' }).format(new Date(`${start}T12:00:00Z`)).replace('.', '') : step === 1 ? fmt(start) : `${fmt(start)}–${fmt(end)}`
    return { start, label, value: sum(sales.filter(o => inRange(o.ended!, [start, end])), total) }
  })
  const maxValue = Math.max(...bars.map(b => b.value), 10000)
  const tickStep = Math.pow(10, Math.floor(Math.log10(maxValue / 4)))
  const max = Math.ceil(maxValue / (tickStep * 4)) * tickStep * 4
  const active = bars.find(b => b.start === chosen) || bars.at(-1)!
  return <div className="mt-4">
    <div className="mb-3 flex flex-wrap items-baseline gap-x-3 gap-y-1"><span className="text-[25px] font-extrabold tracking-[-.055em] tabular-nums">{money(sum(sales, total))}</span><span className="text-sm text-muted">em vendas no período</span></div>
    <div className="grid grid-cols-[auto_minmax(0,1fr)] gap-3">
      <div className="relative h-[146px] min-w-14 text-right">{[4, 3, 2, 1, 0].map((level, i) => <span key={level} className="absolute right-0 -translate-y-1/2 text-xs text-muted" style={{ top: `${i * 25}%` }}>{shortMoney(max * level / 4)}</span>)}</div>
      <div className="relative">
        <div aria-hidden="true" className="absolute inset-x-0 top-0 h-[146px]">{[0, 25, 50, 75, 100].map(t => <div key={t} className="absolute w-full border-t border-dashed border-line" style={{ top: `${t}%` }} />)}</div>
        <div className="relative grid" style={{ gridTemplateColumns: `repeat(${bars.length},minmax(0,1fr))` }}>{bars.map(b => <button key={b.start} type="button" onClick={() => choose(b.start)} aria-pressed={b.start === active.start} aria-label={`${b.label}: ${money(b.value)}`} title={`${b.label}: ${money(b.value)}`} className="group flex min-w-0 flex-col items-center">
          <span className="flex h-[146px] w-full items-end justify-center"><span className={`block w-[63%] max-w-15 rounded-t-[5px] transition-all group-hover:bg-gold ${b.start === active.start ? 'bg-gold' : 'bg-[#e9d5a2]'}`} style={{ height: `${Math.max(1, b.value / max * 100)}%` }} /></span>
          <span className="mt-2.5 text-center text-xs text-muted first-letter:uppercase">{b.label}</span>
        </button>)}</div>
      </div>
    </div>
    {chosen && <p className="mt-2 text-right text-sm text-muted" aria-live="polite">{active.label}: <strong className="text-ink">{money(active.value)}</strong></p>}
  </div>
}

export function PaymentChart({ receipts }: { receipts: Receipt[] }) {
  const all = sum(receipts, r => r.amount)
  const split = payOrder.map((method, index) => ({ method, color: colors[index], amount: sum(receipts.filter(r => r.method === method), r => r.amount) }))
  let progress = 0
  const gradient = split.map(s => { const start = progress; progress += all ? s.amount / all * 100 : 0; return `${s.color} ${start}% ${progress}%` }).join(', ')
  return <div className="mt-5 flex flex-col items-center gap-4">
    <div className="relative grid h-[132px] w-[132px] shrink-0 place-items-center rounded-full" style={{ background: all ? `conic-gradient(${gradient})` : '#efebe3' }} aria-hidden="true">
      <div className="grid h-[101px] w-[101px] content-center rounded-full bg-white text-center"><span className="text-sm font-medium text-muted">Recebido</span><strong className="mt-1 text-sm tracking-tight">{money(all)}</strong></div>
    </div>
    <div className="grid w-full grid-cols-1 gap-1.5">{split.map(s => <div key={s.method} className="grid grid-cols-[auto_1fr_auto] items-center gap-2 text-sm"><span className="h-2 w-2 rounded-full" style={{ background: s.color }} /><span className="text-muted">{s.method}</span><strong className="tabular-nums">{money(s.amount)}</strong></div>)}</div>
  </div>
}
type FinanceSummary = ReturnType<typeof finances>
function FinanceMetrics({ summary: f, store: s }: { summary: FinanceSummary; store: Store }) {
  const reg = activeRegister(s)
  return <div className="mb-5 grid grid-cols-2 gap-3 sm:grid-cols-3 min-[1320px]:grid-cols-5">
    <Metric label="Total de vendas" value={money(f.salesTotal)} note={`${f.sales.length} comandas fechadas no período`} icon={TrendingUp} />
    <Metric label="Valor recebido" value={money(f.received)} note="Inclui recebimentos parciais e baixas de fiado" icon={Banknote} tone="green" />
    <Metric label="Fiado gerado" value={money(f.generated)} note="Vendas a prazo no período" icon={HandCoins} />
    <Metric label="Fiado em aberto" value={money(f.outstanding)} note="Saldo acumulado até o fim do período" icon={HandCoins} />
    <Metric label="Fiado recebido" value={money(f.repayments)} note="Baixas de dívidas, não são novas vendas" icon={CircleCheck} tone="green" />
    <Metric label="Despesas operacionais" value={money(f.expenses)} note="Despesas registradas no caixa" icon={ReceiptText} tone="neutral" />
    <Metric label="Resultado operacional simplificado" value={money(f.result)} note="Recebimentos menos despesas registradas" icon={ChartNoAxesColumnIncreasing} tone={f.result < 0 ? 'red' : 'green'} />
    <Metric label="Saldo físico atual" value={reg ? money(cashBalance(s, reg)) : 'Fechado'} note="Caixa atual, fora do filtro de período" icon={Wallet} tone="neutral" />
    <Metric label="Diferenças de fechamento" value={money(f.closingDifference)} note={`${f.closings.length} sessões fechadas · saldo de sobras e faltas`} icon={Wallet} tone={f.closingDifference < 0 ? 'red' : 'neutral'} />
    <Metric label="Comandas abertas" value={String(s.orders.filter(o => o.status === 'open').length).padStart(2, '0')} note="Atendimentos atuais, fora do filtro" icon={ClipboardList} />
  </div>
}
function Ranking({ ranking }: { ranking: FinanceSummary['ranking'] }) {
  return <section className={`${panel} p-4 sm:p-5`}><SectionHead title="Mais vendidos" description="Unidades em comandas fechadas no período." icon={<ChartNoAxesColumnIncreasing className="text-[#79591d]" size={18} />} /><div className="mt-3 grid gap-2">{ranking.length ? ranking.map((p, i) => <div key={p.id} className="flex items-center justify-between gap-3 rounded-lg bg-paper px-3 py-2.5"><span><strong className="mr-3 text-[#79591d]">{i + 1}.</strong>{p.name}</span><strong>{p.qty} un.</strong></div>) : <Empty>Sem produtos vendidos no período.</Empty>}</div></section>
}

export default function Dashboard({ store: s, newOrder, openOrder, navigate, inspect }: { store: Store; newOrder: () => void; openOrder: (id: string) => void; navigate: (view: 'pedidos' | 'relatorios' | 'caixa') => void; inspect: (e: EventRow) => void }) {
  const today = day()
  const { salesTotal, received, outstanding } = finances(s, [today, today])
  const open = s.orders.filter(o => o.status === 'open').sort((a, b) => b.number - a.number).slice(0, 5)
  const reg = activeRegister(s)
  const recent = timeline(s).slice(0, 4)
  return <>
    <Heading label="PAINEL OPERACIONAL" title="Visão geral" description={`Acompanhe o movimento do ${s.settings.name} em um só lugar.`} action={<><div className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-line bg-white px-3 text-sm font-medium text-muted"><CalendarDays size={16} /> <span className="first-letter:uppercase">{dateFull()}</span></div><Button variant="primary" onClick={newOrder}><Plus size={19} /> Nova comanda</Button></>} />
    <section aria-labelledby="resumo-operacional" className="mb-5">
      <h2 id="resumo-operacional" className="mb-3 text-[16px] font-bold tracking-tight">Resumo operacional</h2>
      <div className="grid gap-3 sm:grid-cols-3 sm:gap-4">
        <Metric label="Vendas de hoje" value={money(salesTotal)} note="Comandas fechadas hoje, incluindo fiado" icon={TrendingUp} />
        <Metric label="Recebido hoje" value={money(received)} note="Pagamentos recebidos hoje, incluindo baixas de fiado" icon={Banknote} tone="green" />
        <Metric label="Fiado em aberto" value={money(outstanding)} note="Saldo atual a receber de todos os clientes" icon={HandCoins} />
      </div>
    </section>
    <section className={`${panel} mb-5 flex flex-wrap items-center justify-between gap-3 p-4 sm:px-5`}>
      <div className="flex flex-wrap items-center gap-3">
        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-[#eeece6] text-[#555148]"><Wallet size={18} aria-hidden="true" /></span>
        <h2 className="text-[17px] font-bold tracking-[-.027em]">Status do caixa</h2>
        <Badge tone={reg ? 'green' : 'neutral'}><span className={`h-1.5 w-1.5 rounded-full ${reg ? 'bg-[#57734d]' : 'bg-[#777169]'}`} />{reg ? 'Aberto' : 'Fechado'}</Badge>
      </div>
      <Button onClick={() => navigate('caixa')}>Ir para o caixa <ArrowRight size={16} /></Button>
    </section>
    <div className="grid items-start gap-4 lg:grid-cols-2">
      <section className={`${panel} p-4 sm:p-5`}>
        <SectionHead title="Comandas em andamento" action={<Button variant="quiet" className="!px-1.5 text-[#79591d]" onClick={() => navigate('pedidos')}>Ver todas as comandas <ArrowRight size={15} /></Button>} />
        <div className="mt-2">
          {open.length === 0 ? <Empty>Nenhuma comanda em andamento.</Empty> : <div className="divide-y divide-line">{open.map(o => {
            const title = orderName(s, o)
            const customer = s.customers.find(c => c.id === o.customerId)?.name
            return <button key={o.id} onClick={() => openOrder(o.id)} className="grid min-h-15 w-full grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 px-1 py-2 text-left transition hover:bg-paper">
              <span className="grid h-8 w-8 place-items-center rounded-lg bg-[#f7efda] text-[#7e601d]"><ReceiptText size={16} aria-hidden="true" /></span>
              <span className="min-w-0 break-words"><strong className="block">{title}</strong><span className="text-sm text-muted">{orderNo(o)}{customer && customer !== title ? ` · ${customer}` : ''}</span></span>
              <span className="text-right"><strong className="block tabular-nums">{money(remaining(o))}</strong><span className="text-sm text-muted">A pagar</span></span>
            </button>
          })}</div>}
        </div>
      </section>
      <section className={`${panel} p-4 sm:p-5`}>
        <SectionHead title="Movimentações recentes" action={<Button variant="quiet" className="!px-1.5 text-[#79591d]" onClick={() => navigate('relatorios')}>Ver histórico <ArrowRight size={15} /></Button>} />
        <div className="mt-2"><EventList rows={recent} inspect={inspect} /></div>
      </section>
    </div>
  </>
}

export function Reports({ store: s, inspect, notify }: { store: Store; inspect: (r: EventRow) => void; notify: (text: string) => void }) {
  const period = usePeriod(s.settings.defaultPeriod)
  const [kind, setKind] = useState('all')
  const [limit, setLimit] = useState(12)
  const f = finances(s, period.range)
  const events = timeline(s).filter(r => inRange(r.date, period.range) && (kind === 'all' || r.kind === kind))
  const groups = ['Recebimento de venda', 'Pagamento de fiado', 'Venda no fiado', 'Movimentação de caixa', 'Despesa operacional']
  const exportCsv = () => {
    const quote = (value: unknown) => { let text = String(value ?? ''); if (typeof value === 'string' && /^[=+\-@\t\r\n]/.test(text) && !/^-\d+,\d{2}$/.test(text)) text = "'" + text; return `"${text.replaceAll('"', '""')}"` }
    const decimal = (value: number) => (value / 100).toFixed(2).replace('.', ',')
    const summary = [['Vendas', f.salesTotal], ['Recebido', f.received], ['Fiado gerado', f.generated], ['Fiado em aberto até o fim do período', f.outstanding], ['Fiado recebido', f.repayments], ['Despesas operacionais', f.expenses], ['Recebimentos menos despesas', f.result], ['Diferenças de fechamento', f.closingDifference]] as const
    const rows = [
      ['Seção', 'Data', 'Tipo', 'Descrição', 'Comanda', 'Forma', 'Pagador', 'Categoria', 'Caixa', 'Valor (R$)'],
      ...summary.map(([label, value]) => ['Resumo', `${period.range[0]} a ${period.range[1]}`, label, '', '', '', '', '', '', decimal(value)]),
      ...f.sales.map(o => ['Venda', dateLabel(o.ended!, true), 'Comanda fechada', orderName(s, o), o.number, '', '', '', '', decimal(total(o))]),
      ...events.map(r => ['Detalhes', dateLabel(r.date, true), r.kind, r.title, s.orders.find(o => o.id === r.orderId)?.number ?? '', r.method ?? '', r.payer ?? '', r.category ?? '', r.registerId ?? '', decimal(r.amount)]),
      ...f.closings.map(r => ['Fechamento', dateLabel(r.closed!, true), 'Diferença de caixa', `Esperado: ${money(cashBalance(s, r))} · Contado: ${money(r.counted ?? 0)}`, '', '', '', '', r.id, decimal((r.counted ?? 0) - cashBalance(s, r))]),
    ]
    const url = URL.createObjectURL(new Blob(['\uFEFF' + rows.map(row => row.map(quote).join(';')).join('\r\n')], { type: 'text/csv;charset=utf-8' }))
    const link = document.createElement('a'); link.href = url; link.download = `barflow-${period.range[0]}-${period.range[1]}.csv`; link.click(); setTimeout(() => URL.revokeObjectURL(url), 1000)
    notify('Relatório CSV exportado.')
  }
  return <>
    <Heading label="FINANCEIRO" title="Relatórios financeiros" description="Compare vendas, recebimentos e saldos em aberto." action={<Button variant="primary" onClick={exportCsv} disabled={!period.range[0] || period.range[0] > period.range[1]}><ArrowDownToLine size={18} /> Exportar CSV</Button>} />
    <div className="mb-4"><PeriodControl values={period} /></div>
    <FinanceMetrics summary={f} store={s} />
    <div className="mb-5 grid gap-4 xl:grid-cols-[1.8fr_1fr]"><section className={`${panel} p-5`}><SectionHead title="Desempenho de vendas" /><SalesChart sales={f.sales} range={period.range} /></section><section className={`${panel} p-5`}><SectionHead title="Formas de pagamento" /><PaymentChart receipts={f.receipts} /></section></div>
    <div className="mb-5 grid gap-4 xl:grid-cols-2"><Ranking ranking={f.ranking} /><section className={`${panel} p-5`}><SectionHead title="Fechamentos de caixa" description="Conferências realizadas no período." /><div className="mt-3 divide-y divide-line">{f.closings.length ? [...f.closings].reverse().map(r => <div className="flex flex-wrap justify-between gap-1 py-2" key={r.id}><span><strong className="block">{dateLabel(r.closed!, true)}</strong><span className="text-sm text-muted">Esperado {money(cashBalance(s, r))} · Contado {money(r.counted ?? 0)}</span></span><strong>{money((r.counted ?? 0) - cashBalance(s, r))}</strong></div>) : <Empty>Nenhum caixa fechado no período.</Empty>}</div></section></div>
    <section className={`${panel} p-5`}><SectionHead title="Histórico financeiro" description={`${events.length} registros encontrados`} action={<select className="min-h-11 rounded-lg border border-line bg-white px-3" aria-label="Tipo de transação" value={kind} onChange={e => { setKind(e.target.value); setLimit(12) }}><option value="all">Todos os tipos</option>{groups.map(g => <option key={g}>{g}</option>)}</select>} /><div className="mt-3"><EventList rows={events.slice(0, limit)} inspect={inspect} /></div>{events.length > limit && <Button className="mt-4" onClick={() => setLimit(n => n + 12)}>Mostrar mais registros</Button>}</section>
  </>
}
