import { Link } from 'react-router-dom'
import { Logo } from './brand/Logo'

export function PublicFooter() {
  return (
    <footer className="border-t border-line bg-charcoal/40">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 sm:grid-cols-3">
        <div>
          <div className="mb-3 flex items-center gap-2">
            <Logo className="h-8 w-8 rounded-lg" />
            <span className="display text-base text-white">ZOOBI</span>
          </div>
          <p className="text-sm text-mist">Never fumble the conversation.</p>
          <p className="mt-3 text-xs text-mist/70">Made in Nepal, for Nepal. For adults 18+.</p>
        </div>
        <div className="text-sm">
          <p className="mb-2 text-xs uppercase tracking-wider text-mist">Product</p>
          <ul className="space-y-1.5 text-mist">
            <li><Link to="/features" className="hover:text-white">Features</Link></li>
            <li><Link to="/how-it-works" className="hover:text-white">How it works</Link></li>
            <li><Link to="/pricing" className="hover:text-white">Pricing</Link></li>
            <li><Link to="/faq" className="hover:text-white">FAQ</Link></li>
          </ul>
        </div>
        <div className="text-sm">
          <p className="mb-2 text-xs uppercase tracking-wider text-mist">Legal & help</p>
          <ul className="space-y-1.5 text-mist">
            <li><Link to="/privacy" className="hover:text-white">Privacy Policy</Link></li>
            <li><Link to="/terms" className="hover:text-white">Terms of Service</Link></li>
            <li><Link to="/contact" className="hover:text-white">Contact / Support</Link></li>
          </ul>
        </div>
      </div>
      <div className="border-t border-line/60 px-4 py-4 text-center text-xs text-mist/70">
        © {new Date().getFullYear()} ZOOBI · Rizz responsibly.
      </div>
    </footer>
  )
}
