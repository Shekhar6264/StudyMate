// lib/search.ts
import 'server-only'
import OpenAI from './openai'
import { searchEducationalVideos, YouTubeResource } from './youtubeServices'
import { aiResources, Resource } from './openai'

export type WebHit = { title: string; url: string; source?: string }
export type StudyResource = WebHit | YouTubeResource | Resource

// ------------------- Helpers -------------------

function normalizeHit(u: string, t: string): WebHit | null {
  try {
    const url = new URL(u).toString()
    return { title: (t || '').trim(), url, source: new URL(url).hostname }
  } catch {
    return null
  }
}

const urlCache = new Map<string, boolean>()

export async function urlExistsCached(url: string, timeoutMs = 6000): Promise<boolean> {
  if (urlCache.has(url)) return urlCache.get(url)!

  const rejectCodes = new Set([404, 410, 451])
  const timedFetch = async (init: RequestInit) => {
    const ctrl = new AbortController()
    const to = setTimeout(() => ctrl.abort(), timeoutMs)
    try { return await fetch(url, { ...init, signal: ctrl.signal }) } 
    finally { clearTimeout(to) }
  }

  let exists = false
  try {
    const head = await timedFetch({ method: 'HEAD', redirect: 'follow' })
    if (head && !rejectCodes.has(head.status)) exists = true
  } catch {}

  if (!exists) {
    try {
      const get = await timedFetch({ method: 'GET', redirect: 'follow' })
      if (get && !rejectCodes.has(get.status)) exists = true
      else {
        const text = (await get.text()).slice(0, 600).toLowerCase()
        if (!text.includes('404') && !text.includes('not found') && !text.includes('does not exist')) exists = true
      }
    } catch { exists = true }
  }

  urlCache.set(url, exists)
  setTimeout(() => urlCache.delete(url), 24 * 60 * 60 * 1000) // expire 24h
  return exists
}

export function getArchivedUrl(url: string): string {
  return `https://web.archive.org/web/*/${encodeURIComponent(url)}`
}

// ------------------- Google Custom Search -------------------

const GOOGLE_SEARCH_ENDPOINT = 'https://www.googleapis.com/customsearch/v1'

export async function googleWebSearch(query: string, count = 10): Promise<WebHit[]> {
  const apiKey = process.env.GOOGLE_API_KEY
  const cx = process.env.GOOGLE_CSE_ID
  if (!apiKey || !cx) return []

  const url = `${GOOGLE_SEARCH_ENDPOINT}?key=${apiKey}&cx=${cx}&q=${encodeURIComponent(query)}&num=${count}`
  const res = await fetch(url)
  if (!res.ok) throw new Error(`Google Custom Search failed: ${res.status}`)
  const json = await res.json()
  const items = json.items || []

  const raw: WebHit[] = items
    .map((item: any) => normalizeHit(item.link, item.title))
    .filter(Boolean) as WebHit[]

  const seen = new Set<string>()
  const out: WebHit[] = []
  for (const h of raw) {
    if (!seen.has(h.url)) { out.push(h); seen.add(h.url) }
  }

  const validated: WebHit[] = []
  for (const h of out) {
    const exists = await urlExistsCached(h.url)
    if (exists) validated.push(h)
    else validated.push({ ...h, url: getArchivedUrl(h.url), title: h.title + ' (archived)' })
  }

  return validated
}

// ------------------- OpenAI Query Generation -------------------

export async function generateQuery(topic: string): Promise<string> {
  const res = await aiResources(topic, '') // use aiResources as a lightweight query generator
  if (res._fallback) return topic
  const firstTitle = res.resources?.[0]?.title
  return firstTitle || topic
}

// ------------------- StudyMate Resource Fetcher -------------------

export async function fetchResources(topic: string, count = 10): Promise<StudyResource[]> {
  // Step 1: Generate query using OpenAI
  const query = await generateQuery(topic)

  // Step 2: Fetch Google web search
  const webResults = await googleWebSearch(query, count)

  // Step 3: Fetch YouTube educational videos
  const ytResults = await searchEducationalVideos(topic)

  // Step 4: Fetch OpenAI recommended resources
  const aiResultsRaw = await aiResources(topic, '')
  const aiResults: Resource[] = Array.isArray(aiResultsRaw.resources) ? aiResultsRaw.resources : []

  // Step 5: Deduplicate by URL
  const seenUrls = new Set<string>()
  const combined: StudyResource[] = []

  for (const r of [...aiResults, ...webResults, ...ytResults]) {
    if (!seenUrls.has(r.url)) {
      combined.push(r)
      seenUrls.add(r.url)
    }
  }

  return combined
}
