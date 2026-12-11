import { Link } from 'react-router-dom'
import { Button } from '../components/ui/Button'
import { Logo } from '../components/brand/Logo'

export function NotFound() {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center gap-4 bg-ink px-6 text-center">
      <Logo className="h-16 w-16 rounded-2xl" />
      <h1 className="display text-3xl text-white">Wrong chat.</h1>
      <p className="max-w-sm text-sm text-mist">That page does not exist. Let's get you back to something useful.</p>
      <Link to="/">
        <Button>Back home</Button>
      </Link>
    </div>
  )
}
