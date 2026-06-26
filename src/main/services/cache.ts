import Database from 'better-sqlite3'
import { app } from 'electron'
import { join } from 'path'
import type { DashboardData } from '../../types/index.js'

const dbPath = join(app.getPath('userData'), 'cache.db')
let db: Database.Database | null = null

export function initializeCache(): void {
  db = new Database(dbPath)

  db.exec(`
    CREATE TABLE IF NOT EXISTS cache (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL,
      timestamp INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS emails (
      id TEXT PRIMARY KEY,
      data TEXT NOT NULL,
      cached_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS meetings (
      id TEXT PRIMARY KEY,
      data TEXT NOT NULL,
      cached_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS issues (
      id TEXT PRIMARY KEY,
      data TEXT NOT NULL,
      cached_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS infrastructure (
      id TEXT PRIMARY KEY,
      data TEXT NOT NULL,
      cached_at INTEGER NOT NULL
    );
  `)
}

export function getCache(key: string): unknown | null {
  if (!db) return null

  const result = db
    .prepare('SELECT value, timestamp FROM cache WHERE key = ?')
    .get(key) as { value: string; timestamp: number } | undefined

  if (!result) return null

  // Cache expires after 1 hour
  const oneHourAgo = Date.now() - 60 * 60 * 1000
  if (result.timestamp < oneHourAgo) {
    db.prepare('DELETE FROM cache WHERE key = ?').run(key)
    return null
  }

  return JSON.parse(result.value)
}

export function setCache(key: string, value: unknown): void {
  if (!db) return

  db.prepare('INSERT OR REPLACE INTO cache (key, value, timestamp) VALUES (?, ?, ?)')
    .run(key, JSON.stringify(value), Date.now())
}

export function getCachedEmails(): unknown | null {
  if (!db) return null

  const emails = db
    .prepare('SELECT data FROM emails ORDER BY cached_at DESC LIMIT 100')
    .all() as { data: string }[]

  return emails.map((e) => JSON.parse(e.data))
}

export function setCachedEmails(emails: unknown[]): void {
  if (!db) return

  db.prepare('DELETE FROM emails').run()

  const stmt = db.prepare('INSERT INTO emails (id, data, cached_at) VALUES (?, ?, ?)')
  const now = Date.now()

  for (const email of emails) {
    const emailObj = email as Record<string, unknown>
    stmt.run(emailObj.id, JSON.stringify(email), now)
  }
}

export function getCachedMeetings(): unknown | null {
  if (!db) return null

  const meetings = db
    .prepare('SELECT data FROM meetings ORDER BY cached_at DESC')
    .all() as { data: string }[]

  return meetings.map((m) => JSON.parse(m.data))
}

export function setCachedMeetings(meetings: unknown[]): void {
  if (!db) return

  db.prepare('DELETE FROM meetings').run()

  const stmt = db.prepare('INSERT INTO meetings (id, data, cached_at) VALUES (?, ?, ?)')
  const now = Date.now()

  for (const meeting of meetings) {
    const meetingObj = meeting as Record<string, unknown>
    stmt.run(meetingObj.id, JSON.stringify(meeting), now)
  }
}

export function getCachedIssues(): unknown | null {
  if (!db) return null

  const issues = db
    .prepare('SELECT data FROM issues ORDER BY cached_at DESC')
    .all() as { data: string }[]

  return issues.map((i) => JSON.parse(i.data))
}

export function setCachedIssues(issues: unknown[]): void {
  if (!db) return

  db.prepare('DELETE FROM issues').run()

  const stmt = db.prepare('INSERT INTO issues (id, data, cached_at) VALUES (?, ?, ?)')
  const now = Date.now()

  for (const issue of issues) {
    const issueObj = issue as Record<string, unknown>
    stmt.run(String(issueObj.id), JSON.stringify(issue), now)
  }
}

export function getCachedInfrastructure(): unknown | null {
  if (!db) return null

  const services = db
    .prepare('SELECT data FROM infrastructure ORDER BY cached_at DESC')
    .all() as { data: string }[]

  return services.map((s) => JSON.parse(s.data))
}

export function setCachedInfrastructure(services: unknown[]): void {
  if (!db) return

  db.prepare('DELETE FROM infrastructure').run()

  const stmt = db.prepare('INSERT INTO infrastructure (id, data, cached_at) VALUES (?, ?, ?)')
  const now = Date.now()

  for (const service of services) {
    const serviceObj = service as Record<string, unknown>
    stmt.run(String(serviceObj.id), JSON.stringify(service), now)
  }
}

export function closeCache(): void {
  if (db) {
    db.close()
    db = null
  }
}
