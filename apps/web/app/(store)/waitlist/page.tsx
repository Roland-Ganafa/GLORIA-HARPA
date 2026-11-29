import type { Metadata } from 'next'
import { Field, SimpleForm } from '@/components/store/SimpleForm'
import { Badge } from '@/components/ui/primitives'
import { BottleArt } from '@/components/store/BottleArt'

export const metadata: Metadata = { title: 'Coming soon — join the waitlist' }

export default function WaitlistPage() {
  return (
    <div>
      <section className="bg-blush">
        <div className="container-shop flex items-center justify-between gap-6 py-10">
          <div>
            <Badge>Coming soon</Badge>
            <h1 className="mt-4 max-w-[13ch] text-[44px] md:text-[56px]">Smell like a million. Pay smart.</h1>
            <p className="mt-3 max-w-sm text-[16px]">Be first to shop Gloria Harpa when we launch in Kampala.</p>
          </div>
          <div className="hidden sm:block"><BottleArt label="Harpa Gold" size="lg" tilt /></div>
        </div>
      </section>
      <div className="container-shop max-w-xl pt-8">
        <SimpleForm
          action="/api/waitlist"
          submitLabel="Join the waitlist"
          success={<><strong>You&apos;re on the list.</strong> We&apos;ll let you know the moment we launch.</>}
        >
          <Field name="name" label="Your name" autoComplete="name" maxLength={80} />
          <Field name="phone" label="Phone number" type="tel" inputMode="tel" autoComplete="tel" placeholder="+256 7XX XXX XXX" maxLength={20} hint="Add a phone number or an email." />
          <Field name="email" label="Email" type="email" inputMode="email" autoComplete="email" />
          <div>
            <label htmlFor="f-interest" className="field-label">What are you most excited about? <span className="font-normal text-muted">(optional)</span></label>
            <select id="f-interest" name="interest" className="field-input" defaultValue="">
              <option value="">Choose one</option>
              <option>Signature scents</option>
              <option>Classic scents</option>
              <option>15 ml minis</option>
              <option>Gift boxes</option>
              <option>Becoming a reseller</option>
            </select>
          </div>
          <div className="hidden" aria-hidden="true">
            <label htmlFor="f-website">Website</label>
            <input id="f-website" name="website" tabIndex={-1} autoComplete="off" />
          </div>
          <label className="flex min-h-[44px] items-start gap-3 text-[15px]">
            <input type="checkbox" name="marketingOptIn" className="mt-1 h-5 w-5 accent-[#3B2418]" />
            <span>Also send me news and offers. <span className="text-muted">(Optional — we&apos;ll only message you about the launch otherwise.)</span></span>
          </label>
          <p className="text-[13px] text-muted">We store your details only to contact you about Gloria Harpa. Ask us any time to remove them.</p>
        </SimpleForm>
      </div>
    </div>
  )
}
