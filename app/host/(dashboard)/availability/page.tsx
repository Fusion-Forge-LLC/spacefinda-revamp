import { Info } from 'lucide-react'
import PageHeading from '@/components/dashboard/page-heading'
import AvailabilityCalendar from '@/components/host/availability/availability-calendar'
import ListingSelect from '@/components/host/availability/listing-select'
import PricingRules from '@/components/host/availability/pricing-rules'
import { getAvailability, getHostListings } from '@/lib/host/api'
import { toCalendarAvailability, toHostListing } from '@/lib/host/mappers'

export default async function Page({ searchParams }: { searchParams: Promise<{ listing?: string }> }) {
  const { listing: requested } = await searchParams
  // The calendar only works on listings guests can see (or could, once resumed)
  const listings = (await getHostListings()).map(toHostListing).filter((l) => l.status === 'live' || l.status === 'paused')
  const selected = listings.find((l) => l.id === requested) ?? listings[0]
  const availability = selected ? await getAvailability(selected.id) : null
  const isLive = Boolean(selected)

  return (
    <div className='flex flex-col gap-4 md:gap-6'>
      <div className='flex flex-wrap items-start justify-between gap-4'>
        <PageHeading className='mb-0' title='Availability' description='Tap a date to block or unblock it. Booked dates cannot be changed while a booking is active.' />
        {selected && <ListingSelect listings={listings} value={selected.id} />}
      </div>

      {!isLive && (
        <p className='-mt-4 flex gap-2 rounded-lg border border-primary/40 bg-primary-containers px-3 py-2.5 text-xs md:text-sm text-primary'>
          <Info className='mt-0.5 size-3.5 shrink-0' />
          Your listing isn&apos;t live yet. Once published, this calendar will show your availability and bookings. You can also block dates to prevent reservations.
        </p>
      )}

      {/* key resets the calendar's local state when the host switches listing */}
      <AvailabilityCalendar
        key={selected?.id}
        listingId={selected?.id}
        initialAvailability={availability ? toCalendarAvailability(availability) : undefined}
      />
      {isLive && <PricingRules />}
    </div>
  )
}
