import { PublicNav } from '../../components/PublicNav'
import { PublicFooter } from '../../components/PublicFooter'

const QA = [
  {
    q: 'Does ZOOBI send messages for me?',
    a: 'No. ZOOBI never connects to your Instagram, WhatsApp or dating apps, and it never asks for a password. You copy a reply and send it yourself.',
  },
  {
    q: 'What happens to my screenshots?',
    a: 'A screenshot is read in memory to write your replies, then discarded. It is not saved to storage and not used to train models.',
  },
  {
    q: 'Which languages does it write in?',
    a: 'Nepanglish, Hindi-English and Maithili-English, always in Roman letters. You pick one in onboarding and can change it in Settings.',
  },
  {
    q: 'What if the screenshot is unreadable?',
    a: 'ZOOBI tells you it cannot read it and does not use up your daily limit for that attempt.',
  },
  {
    q: 'How much does Premium cost?',
    a: 'Prices are in NPR and shown on the Pricing page. They are set for Nepal and can be changed in the admin panel.',
  },
  {
    q: 'How do I pay for Premium?',
    a: 'Message us on WhatsApp at +977 981-544-8231, pay for the plan you want, and we send a one-use coupon code. Redeem it in Upgrade and Premium turns on immediately. One coupon = one period, no auto-renew.',
  },
  {
    q: 'Is there a free trial?',
    a: 'The free tier is the trial: 3 screenshot analyses and 10 pickup lines every day, no card needed.',
  },
  {
    q: 'Is ZOOBI only for dating?',
    a: 'Mostly, but people use it for story replies, group chat comebacks and DMs that went quiet. If it is a conversation, ZOOBI can help.',
  },
  {
    q: 'Who is ZOOBI for?',
    a: 'Adults 18 and over in Nepal. It is not built for minors and it will not write anything sexual or harassing.',
  },
  {
    q: 'Can I delete my account?',
    a: 'Yes, from Settings. That removes your profile, usage records and history. Payment records are kept only as long as Nepali law requires.',
  },
]

export function Faq() {
  return (
    <div className="min-h-dvh bg-ink">
      <PublicNav />
      <div className="mx-auto max-w-3xl px-4 py-12">
        <h1 className="display text-4xl text-white">FAQ</h1>
        <p className="mt-3 text-mist">Straight answers, no marketing fog.</p>
        <div className="mt-8 space-y-3">
          {QA.map((item) => (
            <details key={item.q} className="group rounded-2xl border border-line bg-charcoal p-4">
              <summary className="cursor-pointer list-none text-[15px] font-medium text-white">
                <span className="mr-2 text-punch group-open:hidden">+</span>
                <span className="mr-2 hidden text-punch group-open:inline">−</span>
                {item.q}
              </summary>
              <p className="mt-3 text-sm leading-relaxed text-mist">{item.a}</p>
            </details>
          ))}
        </div>
      </div>
      <PublicFooter />
    </div>
  )
}
