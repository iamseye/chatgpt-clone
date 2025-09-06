import { NextRequest } from 'next/server'
import { createGoogleGenerativeAI } from '@ai-sdk/google'
import { streamText, convertToCoreMessages, tool, stepCountIs } from 'ai'
import { z } from 'zod'
import { TavilyClient } from 'tavily'

export const runtime = 'edge'

const google = createGoogleGenerativeAI({ apiKey: process.env.GOOGLE_GENERATIVE_AI_API_KEY })

export async function POST(req: NextRequest) {
  try {
    if (!process.env.GOOGLE_GENERATIVE_AI_API_KEY) {
      return new Response(
        JSON.stringify({ error: 'Missing GOOGLE_GENERATIVE_AI_API_KEY. Set it in .env.local' }),
        { status: 500, headers: { 'Content-Type': 'application/json' } },
      )
    }
    const { messages } = await req.json()

    // Heuristic: if the latest user query looks time-sensitive, require web search.
    const userTexts: string[] = []
    try {
      for (const m of messages ?? []) {
        if (m?.role === 'user') {
          for (const p of m?.parts ?? []) {
            if (p?.type === 'text' && typeof p?.text === 'string') userTexts.push(p.text)
          }
        }
      }
    } catch {}
    const lastUser = userTexts.at(-1)?.toLowerCase() ?? ''
    const needsWeb = /\b(today|current|latest|now|news|weather|price|stock|trending|headline|update|score|forecast)\b/.test(lastUser)

    const result = await streamText({
      model: google('gemini-1.5-flash'),
      messages: convertToCoreMessages(messages),
      tools: {
        webSearch: tool({
          description: 'Search the web for up-to-date information and today\'s news. Returns concise JSON with title, url, and snippet.',
          inputSchema: z.object({
            query: z.string().describe('search query, e.g. today news about AI'),
            maxResults: z.number().int().min(1).max(10).default(5),
          }),
          execute: async ({ query, maxResults }) => {
            if (!process.env.TAVILY_API_KEY) {
              return {
                error: 'TAVILY_API_KEY missing. Add it to .env.local to enable web search.',
              }
            }
            const tavily = new TavilyClient({ apiKey: process.env.TAVILY_API_KEY })
            const res = await tavily.search({
              query,
              search_depth: 'advanced',
              include_answer: false,
              max_results: maxResults,
            })

            // Normalize to compact array of results
            type TavilyItem = { title: string; url: string; snippet?: string; content?: string; raw_content?: string; score?: number | string }
            const items = (res?.results ?? []).map((r: TavilyItem) => ({
              title: r.title,
              url: r.url,
              snippet: r.snippet ?? r.content?.slice(0, 180) ?? r.raw_content?.slice(0, 180),
              score: typeof r.score === 'string' ? Number(r.score) : r.score,
            }))
            return { results: items }
          },
        }),
      },
      toolChoice: 'auto',
      // Allow one tool-use step, then force a final answer
      stopWhen: stepCountIs(2),
      system: 'You are a helpful assistant. When a request requires current, real-time, or location-based info (e.g., today, now, latest, weather, stock, news), you MUST call the webSearch tool first and then answer with a concise summary that includes bullet points and source links (use the returned urls). For general questions, answer directly without webSearch.',
    })

    // Stream in AI SDK UI message format for useChat()
    return result.toUIMessageStreamResponse()
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Unknown error'
    return new Response(
      JSON.stringify({ error: message }),
      { status: 400, headers: { 'Content-Type': 'application/json' } },
    )
  }
}
