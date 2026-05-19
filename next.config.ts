import type { NextConfig } from "next"

const nextConfig: NextConfig = {
  images: {
    // Whitelist specific trusted domains instead of wildcard "**".
    // Add your own S3 bucket, CDN, or image-hosting domain here.
    remotePatterns: [
      {
        protocol: "https",
        hostname: "*.amazonaws.com",
        pathname: "/**",
      },
      {
        protocol: "https",
        hostname: "*.cloudflare.com",
        pathname: "/**",
      },
      // Add your own domain:
      // { protocol: "https", hostname: "assets.yourbakery.com" },
    ],
  },

  // Content Security Policy — tightened per-environment in middleware.
  // Note: Next.js injects inline scripts so 'unsafe-inline' is required
  // for script-src unless you implement nonce-based CSP.
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          {
            key: "Content-Security-Policy",
            value: [
              "default-src 'self'",
              "script-src 'self' 'unsafe-inline' 'unsafe-eval'",
              "style-src 'self' 'unsafe-inline'",
              "img-src 'self' data: blob: https:",
              "font-src 'self' data:",
              "connect-src 'self'",
              "frame-ancestors 'none'",
            ].join("; "),
          },
        ],
      },
    ]
  },

  // Silence the punycode deprecation warning from @react-pdf/renderer
  webpack: (config) => {
    config.resolve.fallback = { ...config.resolve.fallback, punycode: false }
    return config
  },
}

export default nextConfig
