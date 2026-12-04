import type { NextConfig } from 'next'

/**
 * The site went from nine pages to six. Old addresses keep working: each one
 * lands on the page, and where there is one the view, that took its content.
 */
const config: NextConfig = {
  async redirects() {
    return [
      { source: '/share', destination: '/compare', permanent: true },
      { source: '/execution', destination: '/compare#execution', permanent: true },
      { source: '/funding', destination: '/markets?view=funding', permanent: true },
      { source: '/traders', destination: '/leaderboard', permanent: true },
      { source: '/calendar', destination: '/#this-week', permanent: true },
    ]
  },
}

export default config
