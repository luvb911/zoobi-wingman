import { useState } from 'react'
import { PublicNav } from '../../components/PublicNav'
import { PublicFooter } from '../../components/PublicFooter'
import { Button } from '../../components/ui/Button'
import { Card } from '../../components/ui/Card'
import { Input, Label, Textarea } from '../../components/ui/Field'
import { WHATSAPP_DISPLAY, whatsappLink } from '../../lib/copy'

const SUPPORT_EMAIL = 'support@zoobi.app'

export function Contact() {
  const [subject, setSubject] = useState('')
  const [body, setBody] = useState('')

  const mailto = `mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent(subject || 'ZOOBI support')}&body=${encodeURIComponent(body)}`

  return (
    <div className="min-h-dvh bg-ink">
      <PublicNav />
      <div className="mx-auto max-w-3xl px-4 py-12">
        <h1 className="display text-4xl text-white">Contact & support</h1>
        <p className="mt-3 text-mist">
          Real human, usually within a day. Payment problems get priority, especially if Premium did not activate.
        </p>

        <div className="mt-8 grid gap-4 md:grid-cols-2">
          <Card className="border-punch/30 bg-punch/5">
            <h2 className="display text-lg text-white">WhatsApp us</h2>
            <p className="mt-2 text-sm text-mist">
              Fastest for Premium. Message <span className="text-white">{WHATSAPP_DISPLAY}</span> — we share the plan,
              you pay, we send a one-use coupon code back.
            </p>
            <a
              href={whatsappLink('Hi ZOOBI! I need help with Premium.')}
              target="_blank"
              rel="noreferrer"
              className="mt-4 block"
            >
              <Button full>Open WhatsApp</Button>
            </a>
            <p className="mt-2 text-xs text-mist/70">
              Same human as the email below. Payments and coupon codes are handled here.
            </p>
          </Card>

          <Card>
            <h2 className="display text-lg text-white">Email us</h2>
            <p className="mt-2 text-sm text-mist">
              Write to <span className="text-white">{SUPPORT_EMAIL}</span>. Include the email you signed up with.
            </p>
            <div className="mt-4 space-y-3">
              <div>
                <Label>Subject</Label>
                <Input value={subject} onChange={(e) => setSubject(e.target.value)} placeholder="Premium did not activate" />
              </div>
              <div>
                <Label>Message</Label>
                <Textarea rows={4} value={body} onChange={(e) => setBody(e.target.value)} placeholder="What happened?" />
              </div>
              <a href={mailto}>
                <Button full>Open in your email app</Button>
              </a>
              <p className="text-xs text-mist/70">
                This opens your own email app. ZOOBI does not silently collect support messages.
              </p>
            </div>
          </Card>

          <Card>
            <h2 className="display text-lg text-white">Common fixes</h2>
            <ul className="mt-3 space-y-3 text-sm text-mist">
              <li>
                <span className="text-white">Paid but still free?</span> Open Upgrade, paste the coupon code we sent you,
                and tap Redeem. Premium turns on immediately.
              </li>
              <li>
                <span className="text-white">Screenshot not reading?</span> Crop to just the conversation bubbles and try
                again. Nothing is charged for a failed read.
              </li>
              <li>
                <span className="text-white">Wrong language?</span> Change it in Settings, the next reply uses it.
              </li>
              <li>
                <span className="text-white">Want your data gone?</span> Settings → Delete account.
              </li>
            </ul>
          </Card>
        </div>
      </div>
      <PublicFooter />
    </div>
  )
}
