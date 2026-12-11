import { Link } from 'react-router-dom'
import { PublicNav } from '../../components/PublicNav'
import { PublicFooter } from '../../components/PublicFooter'
import { Button } from '../../components/ui/Button'
import { Card } from '../../components/ui/Card'
import { DemoStrip } from '../../components/DemoStrip'

const STEPS = [
  { n: '01', title: 'Upload or type', body: 'Screenshot a chat, or type what they said if you are on Premium.' },
  { n: '02', title: 'Pick your vibe', body: 'Roast, funny, flirty, cute or confident. Or blend a few.' },
  { n: '03', title: 'ZOOBI reads it', body: 'It finds the latest message you actually need to answer. No invented context.' },
  { n: '04', title: 'You send it', body: 'Copy the reply you like, regenerate if none hit, paste it into your app.' },
]

export function HowItWorks() {
  return (
    <div className="min-h-dvh bg-ink">
      <PublicNav />
      <div className="mx-auto max-w-5xl px-4 py-12">
        <h1 className="display text-4xl text-white">How it works</h1>
        <p className="mt-3 max-w-2xl text-mist">
          Four steps, about fifteen seconds. ZOOBI is the friend who always knows what to say, minus the judgement.
        </p>

        <div className="mt-8 grid gap-6 md:grid-cols-2">
          <div className="space-y-3">
            {STEPS.map((step) => (
              <Card key={step.n} className="flex gap-4">
                <span className="display text-lg text-punch">{step.n}</span>
                <div>
                  <h2 className="display text-base text-white">{step.title}</h2>
                  <p className="mt-1 text-sm text-mist">{step.body}</p>
                </div>
              </Card>
            ))}
          </div>
          <DemoStrip />
        </div>

        <Card className="mt-8">
          <h2 className="display text-lg text-white">When ZOOBI can't read it</h2>
          <p className="mt-2 text-sm text-mist">
            Blurry screenshot, cropped chat, a photo of a wall? ZOOBI says it can't read it and does not charge you for
            that attempt. It will never invent a conversation that isn't there.
          </p>
        </Card>

        <div className="mt-10 flex flex-wrap gap-3">
          <Link to="/signup">
            <Button size="lg">Try ZOOBI</Button>
          </Link>
          <Link to="/faq">
            <Button size="lg" variant="outline">
              Read the FAQ
            </Button>
          </Link>
        </div>
      </div>
      <PublicFooter />
    </div>
  )
}
