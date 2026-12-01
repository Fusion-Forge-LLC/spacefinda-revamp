import { differenceInCalendarDays, format, parseISO } from 'date-fns'
import RaiseClaimForm from '@/components/host/damage-claims/raise-claim-form'
import { getDamageClaims, getHostBookings } from '@/lib/host/api'

// The backend accepts a claim up to 7 days after check-out, and only one per booking
const CLAIM_WINDOW_DAYS = 7

export default async function Page() {
  const [completed, claims] = await Promise.all([getHostBookings({ status: 'completed' }), getDamageClaims()])
  const claimed = new Set(claims.map((c) => (typeof c.booking === 'string' ? c.booking : c.booking?._id)))
  const today = new Date()

  const bookings = completed
    .filter((b) => b.paymentStatus !== 'unpaid' && !claimed.has(b._id))
    .filter((b) => differenceInCalendarDays(today, parseISO(b.checkOut)) <= CLAIM_WINDOW_DAYS)
    .map((b) => ({
      id: b._id,
      label: [
        b.guest?.fullName ?? b.guest?.fullname ?? 'Guest',
        b.apartment?.title ?? 'Your listing',
        `Checked out ${format(parseISO(b.checkOut), 'd MMM')}`,
      ].join(' · '),
    }))

  return <RaiseClaimForm bookings={bookings} />
}
