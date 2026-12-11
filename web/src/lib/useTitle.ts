import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'

const TITLES: Record<string, string> = {
  '/': 'ZOOBI — Never Fumble the Conversation.',
  '/features': 'Features · ZOOBI',
  '/how-it-works': 'How it works · ZOOBI',
  '/pricing': 'Pricing in NPR · ZOOBI',
  '/faq': 'FAQ · ZOOBI',
  '/privacy': 'Privacy Policy · ZOOBI',
  '/terms': 'Terms of Service · ZOOBI',
  '/contact': 'Contact & support · ZOOBI',
  '/login': 'Log in · ZOOBI',
  '/signup': 'Create your account · ZOOBI',
  '/onboarding': 'Set up your wingman · ZOOBI',
  '/setup': 'Deployment setup · ZOOBI',
  '/app': 'ZOOBI',
  '/app/screenshot': 'Screenshot Analyzer · ZOOBI',
  '/app/manual': 'Manual Text Generator · ZOOBI',
  '/app/pickup': 'Pickup Lines · ZOOBI',
  '/app/upgrade': 'Go Premium · ZOOBI',
  '/app/profile': 'You · ZOOBI',
  '/app/settings': 'Settings · ZOOBI',
  '/app/admin': 'Admin · ZOOBI',
}

export function useTitle() {
  const { pathname } = useLocation()
  useEffect(() => {
    document.title = TITLES[pathname] ?? 'ZOOBI — Never Fumble the Conversation.'
  }, [pathname])
}
