import React from 'react'
import MessagesShell from '@/components/host/messages/messages-shell'
import { getConversations } from '@/lib/messages/api'
import { toConversationSummary } from '@/lib/messages/mappers'

export default async function Layout({ children }: { children: React.ReactNode }) {
  // Only chats where the user is the host; the same account can also have guest chats
  const conversations = await getConversations({ role: 'host' })

  return (
    <MessagesShell conversations={conversations?.map(toConversationSummary) ?? []} loadFailed={!conversations}>
      {children}
    </MessagesShell>
  )
}
