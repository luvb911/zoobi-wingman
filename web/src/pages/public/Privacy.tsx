import { LegalPage } from './LegalPage'

export function Privacy() {
  return (
    <LegalPage title="Privacy Policy" updated="11 December 2026">
      <h2>What ZOOBI is</h2>
      <p>
        ZOOBI is an AI conversation assistant. You give it a chat, it suggests replies, you decide what to send. ZOOBI
        does not connect to your social or dating accounts and never sends messages on your behalf.
      </p>

      <h2>What we collect</h2>
      <ul>
        <li>Account details: email, display name, sign-in provider, and whether you signed in with Google or Apple.</li>
        <li>Preferences: your chatting language, your texting vibes, your timezone.</li>
        <li>Usage records: how many generations you used per day, per feature. Needed to run the free limits.</li>
        <li>Payment records: provider, transaction id, amount in NPR, status. We never see your wallet password or PIN.</li>
        <li>Technical error events: what failed and when, so we can fix it.</li>
      </ul>

      <h2>What we do not collect</h2>
      <ul>
        <li>Your screenshots are processed in memory to generate replies and are not stored.</li>
        <li>We do not store the text of your conversations in our database. Generation history records only the feature, language, vibe and time.</li>
        <li>We do not ask for, and cannot accept, your social media or dating app passwords.</li>
        <li>We do not sell your data.</li>
      </ul>

      <h2>AI processing</h2>
      <p>
        To write a reply, the screenshot or text you submit is sent to the AI model provider configured for ZOOBI. That
        provider processes it to return the completion. We configure the model with the lowest retention available to us
        and we do not use your content to train models.
      </p>

      <h2>Payments</h2>
      <p>
        Premium is sold over WhatsApp. We never see or store your card, wallet or bank details — payment happens between
        you and your own wallet or bank app, and we only record the transaction reference, the amount and the coupon
        code that unlocked your period.
      </p>

      <h2>Your controls</h2>
      <ul>
        <li>Change your language and vibes any time in Settings.</li>
        <li>Clear your generation history from Settings.</li>
        <li>Delete your account from Settings. This removes your profile, usage and history.</li>
        <li>Email us to request a copy of your data.</li>
      </ul>

      <h2>Children</h2>
      <p>ZOOBI is for adults 18 and over. We do not knowingly allow accounts for minors.</p>

      <h2>Security</h2>
      <p>
        Row Level Security in the database means a signed-in user can only read their own rows. API keys for AI and
        payment providers are stored server-side only. Payments activate Premium only after server-side verification with
        the provider.
      </p>

      <h2>Contact</h2>
      <p>Questions about privacy: see the Contact page.</p>
    </LegalPage>
  )
}
