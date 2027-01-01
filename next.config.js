/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: '*.supabase.co',
      },
      {
        protocol: 'https',
        hostname: 'images.unsplash.com',
      },
      {
        protocol: 'https',
        hostname: 'res.cloudinary.com',
      },
    ],
  },
  // Type errors and lint errors MUST fail the build. These were previously
  // both set to ignore, which is how 21 guaranteed runtime crashes — undefined
  // variables and temporal-dead-zone reads that killed entire modules in
  // production — shipped while the build reported success. Do not re-enable.
  typescript: {
    ignoreBuildErrors: false,
  },
  eslint: {
    ignoreDuringBuilds: false,
  },
  experimental: {
    serverComponentsExternalPackages: ['pdfkit'],
  },
  // Journal paging and category filters are query-string URLs (/blog?page=2,
  // /blog?category=education). Reading searchParams in app/blog/page.tsx forced
  // the whole route to render dynamically (no-store, x-vercel-cache MISS, ~1.3s
  // per request). These beforeFiles rewrites hand those requests to a cached
  // route segment (app/blog/v/[...parts]) without changing any public URL.
  async rewrites() {
    return {
      beforeFiles: [
        {
          source: '/blog',
          has: [
            { type: 'query', key: 'page', value: '(?<page>\\d+)' },
            { type: 'query', key: 'category', value: '(?<category>[a-z0-9-]+)' },
          ],
          destination: '/blog/v/c/:category/:page',
        },
        {
          source: '/blog',
          has: [{ type: 'query', key: 'category', value: '(?<category>[a-z0-9-]+)' }],
          destination: '/blog/v/c/:category',
        },
        {
          source: '/blog',
          has: [{ type: 'query', key: 'page', value: '(?<page>\\d+)' }],
          destination: '/blog/v/:page',
        },
      ],
      afterFiles: [],
      fallback: [],
    }
  },
  async redirects() {
    return [
      {
        source: '/blog/navratna-jewellery-guide',
        destination: '/blog/navaratna-jewellery-meaning',
        permanent: true,
      },
      {
        source: '/collections',
        destination: '/jewellery',
        permanent: true,
      },
      {
        source: '/cart',
        destination: '/jewellery',
        permanent: false,
      },
      {
        source: '/checkout',
        destination: '/jewellery',
        permanent: false,
      },
      {
        source: '/:path*',
        has: [{ type: 'host', value: 'www.shewah.co' }],
        destination: 'https://shewah.co/:path*',
        permanent: true,
      },
    ]
  },
  async headers() {
    return [
      {
        source: '/editorial/:path*',
        headers: [
          { key: 'Cache-Control', value: 'no-store, no-cache, must-revalidate, max-age=0' },
          { key: 'X-Robots-Tag', value: 'noindex, nofollow, noarchive' },
          { key: 'Referrer-Policy', value: 'no-referrer' },
        ],
      },
      {
        source: '/login',
        headers: [
          { key: 'X-Robots-Tag', value: 'noindex, nofollow' },
        ],
      },
    ]
  },
}

module.exports = nextConfig
