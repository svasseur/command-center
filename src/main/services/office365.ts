import axios, { AxiosError } from 'axios'
import { config } from './config.js'
import { getValidAccessToken } from './auth.js'
import type { Email, Meeting } from '../../types/index.js'

// Force Graph à retourner les heures en UTC pour éviter les décalages
const PREFER_UTC = 'outlook.timezone="UTC"'

function toUtcDate(dateTime: string): string {
  // Graph retourne parfois "2026-06-23T10:00:00.0000000" sans Z
  // JS l'interprète alors comme heure locale → décalage +2h en France
  return dateTime.endsWith('Z') ? dateTime : dateTime + 'Z'
}

async function graphRequest<T>(endpoint: string, method = 'GET'): Promise<T> {
  const token = await getValidAccessToken(config.office365.tenantId, config.office365.clientId)
  const url = `https://graph.microsoft.com/v1.0${endpoint}`

  try {
    const response = await axios({
      method,
      url,
      headers: {
        Authorization: `Bearer ${token}`,
        Prefer: PREFER_UTC,
      },
    })
    return response.data
  } catch (err) {
    const e = err as AxiosError
    const body = e.response?.data as { error?: { code?: string; message?: string } } | undefined
    throw new Error(
      `Graph ${e.response?.status} — ${body?.error?.code}: ${body?.error?.message ?? e.message}`,
    )
  }
}

export async function getUrgentEmails(): Promise<Email[]> {
  const endpoint =
    `/me/messages` +
    `?$top=10` +
    `&$orderby=receivedDateTime desc` +
    `&$select=id,from,subject,bodyPreview,receivedDateTime,importance,isRead`

  const response = await graphRequest<{
    value: Array<{
      id: string
      from: { emailAddress: { address: string; name: string } }
      subject: string
      bodyPreview: string
      receivedDateTime: string
      importance: string
      isRead: boolean
    }>
  }>(endpoint)

  return response.value.map((email) => ({
    id: email.id,
    from: email.from.emailAddress.name || email.from.emailAddress.address,
    subject: email.subject,
    preview: email.bodyPreview,
    receivedDateTime: toUtcDate(email.receivedDateTime),
    importance: (email.importance.toLowerCase() as 'low' | 'normal' | 'high') || 'normal',
    isRead: email.isRead,
  }))
}

export async function getUpcomingMeetings(): Promise<Meeting[]> {
  const now = new Date()
  const weekFromNow = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000)

  const endpoint =
    `/me/calendarview` +
    `?startDateTime=${now.toISOString()}` +
    `&endDateTime=${weekFromNow.toISOString()}` +
    `&$top=20` +
    `&$select=id,subject,start,end,organizer,onlineMeetingUrl,attendees`

  const response = await graphRequest<{
    value: Array<{
      id: string
      subject: string
      start: { dateTime: string }
      end: { dateTime: string }
      organizer: { emailAddress: { address: string; name: string } }
      onlineMeetingUrl?: string
      attendees?: Array<{ emailAddress: { address: string } }>
    }>
  }>(endpoint)

  return response.value.map((meeting) => ({
    id: meeting.id,
    subject: meeting.subject,
    start: toUtcDate(meeting.start.dateTime),
    end: toUtcDate(meeting.end.dateTime),
    organizer: meeting.organizer.emailAddress.name || meeting.organizer.emailAddress.address,
    onlineMeetingUrl: meeting.onlineMeetingUrl,
    attendees: meeting.attendees?.map((a) => a.emailAddress.address) || [],
  }))
}

export async function markEmailAsRead(emailId: string): Promise<void> {
  await graphRequest(`/me/messages/${emailId}`, 'PATCH')
}
