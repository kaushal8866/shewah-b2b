import { createClient } from '@supabase/supabase-js'

/**
 * Cached read-only Supabase client for public pages.
 *
 * Same project, same service-role key and same auth settings as lib/supabaseAdmin.ts,
 * because the public blog and catalogue reads rely on bypassing RLS.
 *
 * The only difference is the fetch cache policy: instead of `cache: 'no-store'` /
 * `revalidate: 0`, every read is cached for an hour. That is what lets the sitemap,
 * the blog index and the post pages be statically rendered instead of rebuilding on
 * every request.
 *
 * Never use this client for writes, admin screens, auth, partner or order data.
 * Those keep using supabaseAdmin.
 */
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://placeholder.supabase.co'
const supabaseServiceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY || 'placeholder-key'

export const PUBLIC_READ_REVALIDATE_SECONDS = 3600

export const supabasePublic = createClient(
  supabaseUrl,
  supabaseServiceRoleKey,
  {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
    global: {
      fetch: (url, options = {}) => {
        return fetch(url, {
          ...options,
          next: { revalidate: PUBLIC_READ_REVALIDATE_SECONDS },
        })
      },
    },
  }
)
