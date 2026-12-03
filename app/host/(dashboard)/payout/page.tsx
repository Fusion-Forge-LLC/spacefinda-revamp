import { CreditCard, ShieldCheck, TrendingDown, TrendingUp } from 'lucide-react'
import PageHeading from '@/components/dashboard/page-heading'
import EmptyState from '@/components/host/empty-state'
import SectionCard from '@/components/host/section-card'
import AddBankForm from '@/components/host/payout/add-bank-form'
import BankAccountCard from '@/components/host/payout/bank-account-card'
import ExportButton from '@/components/host/payout/export-button'
import PayoutHistory from '@/components/host/payout/payout-history'
import PayoutTable from '@/components/host/payout/payout-table'
import { getCurrentUser } from '@/lib/auth/session'
import type { HostBank } from '@/lib/dummy'
import { getEarningsOverview } from '@/lib/host/api'
import { getBankChangeRequests, getBanks, getPayoutMethods, getPayouts } from '@/lib/payout/api'
import { toHostPayout, UPCOMING_PAYOUT } from '@/lib/payout/mappers'
import { cn, formatNaira } from '@/lib/utils'

export default async function Page() {
  const [methods, banks, apiPayouts, earnings, changeRequests, user] = await Promise.all([
    getPayoutMethods(),
    getBanks(),
    getPayouts(),
    getEarningsOverview(),
    getBankChangeRequests(),
    getCurrentUser(),
  ])
  // The most recently added account is the one payouts go to
  const method = methods.at(-1)
  const bank: HostBank | undefined = method && { accountName: method.account_name, bankName: method.bank_name, last4: method.account_number.toString().slice(-4) }
  const hasBank = !!bank
  const pendingChange = changeRequests.find((r) => r.status === 'pending')

  const payouts = apiPayouts.map(toHostPayout)
  const upcoming = payouts.filter((p) => UPCOMING_PAYOUT.includes(p.status))
  const history = payouts.filter((p) => !UPCOMING_PAYOUT.includes(p.status))
  const pending = earnings?.pendingPayouts.amount ?? upcoming.reduce((sum, p) => sum + p.amount, 0)
  const pendingCount = earnings?.pendingPayouts.count ?? upcoming.length
  const hasEarnings = payouts.length > 0 || (earnings?.allTime.earnings ?? 0) > 0

  const listings = earnings?.allTime.listings ?? 0
  const change = earnings?.comparison
  const changeNote =
    !change || change.direction === 'no_change'
      ? 'Same as last month'
      : change.changePercent === null
        ? `${formatNaira(change.changeAmount)} more than last month`
        : `${change.direction === 'increase' ? '+' : '−'}${change.changePercent}% vs last month`

  const summary = [
    { label: 'Total earned (All time)', value: earnings?.allTime.earnings ?? 0, note: `Across ${listings} ${listings === 1 ? 'listing' : 'listings'}`, className: 'bg-navy text-white border-navy', noteClass: 'text-green-400' },
    { label: 'This month', value: earnings?.thisMonth.earnings ?? 0, note: changeNote, className: 'bg-white', noteClass: change?.direction === 'decrease' ? 'text-red-600' : 'text-green-600', trend: change?.direction },
    { label: 'Pending release', value: pending, note: `${pendingCount} ${pendingCount === 1 ? 'payout' : 'payouts'} to be released`, className: 'bg-amber-50/60 border-amber-100', noteClass: 'text-amber-700' },
  ]

  const bankCard = bank && (
    <BankAccountCard
      bank={bank}
      banks={banks}
      email={user?.email}
      pendingRequest={pendingChange && { reference: pendingChange.reference, bankName: pendingChange.bank_name, last4: pendingChange.account_number.slice(-4) }}
    />
  )

  return (
    <div className='flex flex-col gap-4 md:gap-6'>
      <div className='flex flex-wrap items-start justify-between gap-4'>
        <PageHeading className='mb-0' title='Payout' description='Your earnings history and bank account details for receiving payouts.' />
        {history.length > 0 && <ExportButton payouts={history} />}
      </div>

      {!hasBank && <AddBankForm banks={banks} />}

      {!hasEarnings ? (
        <>
          {bankCard}
          <EmptyState
            icon={CreditCard}
            title='No earnings yet'
            description='Your payout history and earnings will appear here once renters start booking your space. Payouts are released automatically on the day your guest checks in.'
          />
        </>
      ) : (
        <>
          <div className='grid gap-3 md:grid-cols-3 md:gap-4'>
            {summary.map(({ label, value, note, className, noteClass, trend }) => (
              <div key={label} className={cn('rounded-2xl border border-gray-100 p-4 md:p-5', className)}>
                <p className='text-xs md:text-sm opacity-80'>{label}</p>
                <p className='mt-1 text-xl md:text-2xl font-medium'>{formatNaira(value)}</p>
                <p className={cn('mt-2 flex items-center gap-1 text-xs', noteClass)}>
                  {trend === 'increase' && <TrendingUp className='size-3' />}
                  {trend === 'decrease' && <TrendingDown className='size-3' />}
                  {note}
                </p>
              </div>
            ))}
          </div>

          {upcoming.length > 0 && (
            <SectionCard
              title='Upcoming payouts'
              action={<span className='shrink-0 whitespace-nowrap rounded-full bg-primary px-3 py-1.5 text-xs md:text-sm text-white'>{formatNaira(pending)}<span className='max-md:hidden'> total</span> pending</span>}
            >
              <div className='pt-3'>
                <PayoutTable payouts={upcoming} headerClassName='bg-primary-containers' />
              </div>
              <p className='mt-4 flex gap-2 rounded-lg bg-primary-containers px-3 py-2.5 text-xs md:text-sm text-primary'>
                <ShieldCheck className='mt-0.5 size-3.5 shrink-0' />
                {hasBank
                  ? "Funds are held in SpaceFinda's Paystack balance and released automatically on check-in day. You never need to request a payout manually."
                  : "Funds are held in SpaceFinda's Paystack balance. Add your bank account above so they're released automatically on check-in day."}
              </p>
            </SectionCard>
          )}

          {bankCard}
          {history.length > 0 && <PayoutHistory payouts={history} />}
        </>
      )}
    </div>
  )
}
