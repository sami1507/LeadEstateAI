/**
 * Next.js 14 stores the result of server-side `fetch` GET requests in its
 * Data Cache unless the request opts out, and it only opts out automatically
 * after `cookies()` or `headers()` has been read. The public chat never reads
 * cookies, so without this its database reads (office settings, chat history)
 * would be cached and served stale. Every Supabase request made on the server
 * therefore goes out with `cache: 'no-store'`.
 */
export const noStoreFetch: typeof fetch = (input, init) => fetch(input, { ...init, cache: 'no-store' })
