import axios from 'axios'
import { config } from './config.js'
import type { RedmineIssue } from '../../types/index.js'

const client = axios.create({
  baseURL: config.redmine.baseUrl,
  headers: {
    'X-Redmine-API-Key': config.redmine.apiKey,
    'Content-Type': 'application/json',
  },
})

interface RedmineResponse {
  issues: Array<{
    id: number
    project: { id: number; name: string }
    tracker: { id: number; name: string }
    status: { id: number; name: string }
    priority: { id: number; name: string }
    assigned_to?: { id: number; name: string }
    subject: string
    description: string
    start_date?: string
    due_date?: string
    estimated_hours?: number
    spent_hours?: number
  }>
  total_count: number
}

export async function getAssignedIssues(): Promise<RedmineIssue[]> {
  const params = {
    project_id: 'norsysInfra',
    status_id: 'open',
    limit: 50,
    sort: 'priority:desc,due_date:asc',
  }

  const response = await client.get<RedmineResponse>('/issues.json', { params })

  return response.data.issues.map((issue) => ({
    id: issue.id,
    project: issue.project,
    tracker: issue.tracker,
    status: issue.status,
    priority: issue.priority,
    subject: issue.subject,
    description: issue.description,
    assignee: issue.assigned_to,
    startDate: issue.start_date,
    dueDate: issue.due_date,
    estimatedHours: issue.estimated_hours,
    spentHours: issue.spent_hours,
  }))
}

export async function getIssuesByProject(projectId: number): Promise<RedmineIssue[]> {
  const response = await client.get<RedmineResponse>('/issues.json', {
    params: {
      project_id: projectId,
      assigned_to_id: 'me',
      status_id: 'open',
      limit: 50,
    },
  })

  return response.data.issues.map((issue) => ({
    id: issue.id,
    project: issue.project,
    tracker: issue.tracker,
    status: issue.status,
    priority: issue.priority,
    subject: issue.subject,
    description: issue.description,
    startDate: issue.start_date,
    dueDate: issue.due_date,
    estimatedHours: issue.estimated_hours,
    spentHours: issue.spent_hours,
  }))
}

export async function updateIssueStatus(
  issueId: number,
  statusId: number,
): Promise<void> {
  await client.put(`/issues/${issueId}.json`, {
    issue: {
      status_id: statusId,
    },
  })
}
