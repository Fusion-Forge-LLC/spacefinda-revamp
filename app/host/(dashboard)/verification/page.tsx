import { redirect } from 'next/navigation'
import HostVerificationFlow from '@/components/host/verification/host-verification-flow'
import UnderReview from '@/components/host/verification/under-review'
import { getIdentityVerification } from '@/lib/verification/api'
import { verificationStatus } from '@/lib/verification/mappers'

const INTRO =
  'SpaceFinda requires identity verification to build trust between you and renters. This is a one-time process and takes about 3 minutes.'

export default async function Page() {
  const verification = await getIdentityVerification()
  const status = verificationStatus(verification)

  // Verification is once for life; the profile card shows the verified state
  if (status === 'approved') redirect('/host/profile')

  if (status === 'pending') {
    return (
      <div className='mx-auto w-full max-w-175 py-4 md:py-6'>
        <UnderReview />
      </div>
    )
  }

  // After a rejection the host goes through the flow again; lead with the reason so they know what to fix
  const reason = status === 'rejected' ? verification?.rejectionReason?.trim() : undefined
  const introDescription =
    status === 'rejected' ? `We couldn't verify your last submission${reason ? `: ${reason}` : '.'} Please send your documents again.` : INTRO

  return (
    // Cancel the dashboard's main padding so the stepper bar runs edge to edge under the topbar
    <div className='-mx-4 -my-6 md:-mx-6 md:-my-8'>
      <HostVerificationFlow introDescription={introDescription} />
    </div>
  )
}
