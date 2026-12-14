import Link from 'next/link'
import { Star } from 'lucide-react'
import PageHeading from '@/components/dashboard/page-heading'
import EmptyState from '@/components/host/empty-state'
import RatingSummary from '@/components/host/reviews/rating-summary'
import ReviewCard from '@/components/host/reviews/review-card'
import { getHostListings } from '@/lib/host/api'
import { getReviews, getReviewSummary } from '@/lib/reviews/api'
import { reviewedListings, starDistribution, toHostReview } from '@/lib/reviews/mappers'
import { cn } from '@/lib/utils'

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`

export default async function Page({ searchParams }: { searchParams: Promise<{ listing?: string }> }) {
  const { listing } = await searchParams
  const apartmentId = listing || undefined

  // The summary and the list take the same apartmentId so their numbers match.
  // Only the latest 50 reviews are shown (the API's page limit); there's no pagination UI yet.
  const [summary, apiReviews, hostListings] = await Promise.all([getReviewSummary(apartmentId), getReviews({ apartmentId }), getHostListings()])
  const reviews = apiReviews.map(toHostReview)
  const listings = reviewedListings(hostListings, reviews)
  const selected = apartmentId ? (listings.find((l) => l.id === apartmentId) ?? { id: apartmentId, label: 'This listing' }) : undefined

  const heading = (
    <PageHeading className='mb-6' title='Reviews' description='All reviews across your listings. Reply publicly to build trust with future renters.' />
  )

  if (!selected && !summary?.totalReviews && reviews.length === 0) {
    return (
      <div>
        {heading}
        <EmptyState
          icon={Star}
          className='py-16'
          title='No reviews yet'
          description='Renters can review your space after their stay is completed. Your rating and replies show on your listing and help future renters decide.'
        />
      </div>
    )
  }

  const distribution = starDistribution(summary)
  const total = summary?.totalReviews ?? distribution.reduce((sum, n) => sum + n, 0)
  const listingCount = summary?.totalListings ?? listings.length
  const caption = selected ? plural(total, 'review') : `${plural(total, 'review')} across ${plural(listingCount, 'listing')}`

  const filters = [{ id: undefined, label: 'All listings' }, ...(selected && !listings.some((l) => l.id === selected.id) ? [...listings, selected] : listings)]

  return (
    <div>
      {heading}

      <section className='rounded-2xl border border-gray-100 bg-white p-4 md:p-5'>
        <nav className='flex gap-2 overflow-x-auto pb-1'>
          {filters.map(({ id, label }) => {
            const isActive = id === selected?.id
            return (
              <Link
                key={id ?? 'all'}
                href={id ? `/host/reviews?listing=${encodeURIComponent(id)}` : '/host/reviews'}
                aria-current={isActive ? 'page' : undefined}
                className={cn(
                  'shrink-0 rounded-full border px-3 py-1.5 text-xs md:text-sm whitespace-nowrap transition-colors',
                  isActive ? 'border-primary bg-primary text-white' : 'border-gray-100 text-Text-body-text hover:bg-gray-50'
                )}
              >
                {label}
              </Link>
            )
          })}
        </nav>

        <div className='mt-4 border-y border-gray-100 py-5'>
          <RatingSummary distribution={distribution} caption={caption} average={summary?.averageRating} />
        </div>

        {reviews.length === 0 ? (
          <EmptyState icon={Star} title='No written reviews yet' description='Reviews renters write for this listing will show here.' />
        ) : (
          <div className='divide-y divide-gray-100 pt-5'>
            {reviews.map((review) => (
              <ReviewCard key={review.id} review={review} />
            ))}
          </div>
        )}
      </section>
    </div>
  )
}
