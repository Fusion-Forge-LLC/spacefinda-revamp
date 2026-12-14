import { notFound } from 'next/navigation'
import { MessageSquareMore } from 'lucide-react'
import EmptyState from '@/components/host/empty-state'
import ConversationThread from '@/components/host/messages/conversation-thread'
import { getHostBooking } from '@/lib/host/api'
import { getMessages } from '@/lib/messages/api'
import { toThread } from '@/lib/messages/mappers'

// The [id] segment is the booking id: every chat belongs to one booking
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  // The booking detail fills in the renter's phone/avatar and the amount; the chat still works without it
  const [res, booking] = await Promise.all([getMessages(id), getHostBooking(id)])

  // 404: not a booking this user is the host or guest of
  if (!res.ok && (res.status === 404 || res.status === 400)) notFound()
  if (!res.ok) {
    return (
      <EmptyState
        icon={MessageSquareMore}
        className='flex-1 justify-center bg-gray-50/50'
        title="Couldn't load this conversation"
        description={res.message}
      />
    )
  }

  // Keyed so switching conversations resets the thread's local messages and draft
  return <ConversationThread key={id} thread={toThread(id, res.data, booking)} />
}
