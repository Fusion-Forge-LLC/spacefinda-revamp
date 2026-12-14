import { BarChart3 } from 'lucide-react'
import PageHeading from '@/components/dashboard/page-heading'
import EmptyState from '@/components/host/empty-state'
import BookingDemand from '@/components/host/insights/booking-demand'
import EarningsChart from '@/components/host/insights/earnings-chart'
import ExportReportButton from '@/components/host/insights/export-report-button'
import ListingPerformance from '@/components/host/insights/listing-performance'
import OccupancyHeatmap from '@/components/host/insights/occupancy-heatmap'
import ParamSelect from '@/components/host/insights/param-select'
import PeriodTabs, { PERIOD_LABELS } from '@/components/host/insights/period-tabs'
import ResponsePerformance from '@/components/host/insights/response-performance'
import ReviewTrend from '@/components/host/insights/review-trend'
import InsightStatCards from '@/components/host/insights/stat-cards'
import { getHostListings } from '@/lib/host/api'
import {
  getDemand,
  getEarningsTrend,
  getInsightsOverview,
  getListingPerformance,
  getOccupancyHeatmap,
  getResponsePerformance,
  getReviewTrend,
} from '@/lib/insights/api'
import {
  dayLabel,
  toDemand,
  toEarningsTrend,
  toInsightOverview,
  toListingRows,
  toOccupancyHeatmap,
  toResponsePerformance,
  toReviewTrend,
} from '@/lib/insights/mappers'
import { INSIGHT_PERIODS, InsightPeriod, PERIOD_TO_API } from '@/lib/insights/types'

const ALL_LISTINGS = 'all'
// How many past years the earnings chart offers (the API accepts 2020 onwards)
const YEARS_BACK = 3

type SearchParams = { period?: string; listing?: string; year?: string; city?: string }

export default async function Page({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const params = await searchParams
  const period = INSIGHT_PERIODS.includes(params.period as InsightPeriod) ? (params.period as InsightPeriod) : 'month'
  const periodLabel = PERIOD_LABELS[period]
  const apiPeriod = PERIOD_TO_API[period]

  const thisYear = new Date().getFullYear()
  const years = Array.from({ length: YEARS_BACK + 1 }, (_, i) => thisYear - i).filter((y) => y >= 2020)
  const year = years.find((y) => String(y) === params.year) ?? thisYear
  const listing = params.listing && params.listing !== ALL_LISTINGS ? params.listing : undefined
  const city = params.city?.trim() || undefined

  const [overview, performance, earnings, response, heatmap, reviews, demand, hostListings] = await Promise.all([
    getInsightsOverview(apiPeriod),
    getListingPerformance(apiPeriod),
    getEarningsTrend(year),
    getResponsePerformance(),
    // Without a listing the heatmap adds up all live listings
    getOccupancyHeatmap({ apartmentId: listing }),
    getReviewTrend(),
    getDemand(city),
    // Only used for the city picker on the demand card
    getHostListings(),
  ])

  const rows = performance ? toListingRows(performance) : []
  // The empty state shows until at least one listing has gone live
  const hasLiveListing = rows.some((l) => l.status === 'live' || l.status === 'paused' || l.status === 'suspended')

  const keep = { listing: params.listing, year: params.year, city: params.city }
  const header = (
    <div className='flex flex-wrap items-start justify-between gap-4'>
      <PageHeading className='mb-0' title='Insights' description='Performance data across your listings. Updated daily.' />
      <div className='flex max-w-full flex-wrap items-center gap-3'>
        <PeriodTabs active={period} keep={keep} />
        <ExportReportButton rows={hasLiveListing ? rows : []} periodLabel={periodLabel} />
      </div>
    </div>
  )

  if (!hasLiveListing) {
    return (
      <div className='flex flex-col gap-4 md:gap-6'>
        {header}
        <EmptyState
          icon={BarChart3}
          className='py-16'
          title='No data to show yet'
          description='Your insights dashboard will populate once your listing is live and receiving views. You will see booking conversion rates, revenue trends, occupancy rates, and how your listings compare to similar spaces in Ibadan.'
          action={{ label: 'Get your listing live', href: '/host/create-listing' }}
        />
      </div>
    )
  }

  // Views before `trackedSince` were never recorded, so a 0 there doesn't mean nobody looked
  const trackedSince = performance?.trackedSince
  const viewsNote = !trackedSince
    ? "Listing views aren't tracked yet, so they show as 0 for now."
    : performance?.current?.from && trackedSince > performance.current.from
      ? `Views are counted from ${dayLabel(trackedSince)}.`
      : undefined

  // The heatmap can only show listings that have been live
  const heatmapListings = rows.filter((r) => r.status !== 'review')
  const selectedListing = heatmapListings.find((r) => r.id === listing)
  const listingSelect = heatmapListings.length > 1 && (
    <ParamSelect
      param='listing'
      label='Listing'
      value={selectedListing?.id ?? ALL_LISTINGS}
      clearValue={ALL_LISTINGS}
      options={[{ value: ALL_LISTINGS, label: 'All listings' }, ...heatmapListings.map((r) => ({ value: r.id, label: r.title }))]}
    />
  )
  const heatmapLabel = selectedListing?.title ?? (heatmapListings.length === 1 ? heatmapListings[0].title : 'All live listings')

  const yearSelect = (
    <ParamSelect
      param='year'
      label='Year'
      value={String(year)}
      clearValue={String(thisYear)}
      options={years.map((y) => ({ value: String(y), label: String(y) }))}
    />
  )

  // Offer the other cities the host has listings in (drafts left out); the backend picks the main one by default
  const demandData = demand ? toDemand(demand) : null
  const cities = [
    ...new Set(
      [demandData?.city, ...hostListings.filter((l) => l.status !== 'draft').map((l) => l.address?.city?.trim())].filter((c): c is string => Boolean(c)),
    ),
  ]
  const citySelect = cities.length > 1 && demandData?.city && (
    <ParamSelect param='city' label='City' value={demandData.city} options={cities.map((c) => ({ value: c, label: c }))} />
  )

  return (
    <div className='flex flex-col gap-4 md:gap-6'>
      {header}
      <InsightStatCards overview={toInsightOverview(overview ?? {})} revenueLabel={`Revenue ${periodLabel.toLowerCase()}`} />
      <EarningsChart trend={toEarningsTrend(earnings ?? { year })} yearSelect={yearSelect} />
      <ListingPerformance rows={rows} note={viewsNote} />
      {/* The booking funnel and the insight tip are hidden until the API has endpoints for them (they showed dummy figures) */}
      <ResponsePerformance response={toResponsePerformance(response ?? {})} />
      <OccupancyHeatmap listing={heatmapLabel} data={heatmap ? toOccupancyHeatmap(heatmap) : null} listingSelect={listingSelect} />
      <BookingDemand demand={demandData} citySelect={citySelect} />
      <ReviewTrend months={reviews ? toReviewTrend(reviews) : []} />
    </div>
  )
}
