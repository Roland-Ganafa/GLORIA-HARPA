import Link from 'next/link'
import type { Metadata } from 'next'
import { db } from '@/lib/db'
import { getReseller } from '@/lib/auth/guard'
import { RichText } from '@/components/store/RichText'
import { Field, SimpleForm } from '@/components/store/SimpleForm'
import { ButtonLink, Eyebrow } from '@/components/ui/primitives'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = { title: 'Resellers' }

export default async function ResellersPage() {
  const [page, reseller] = await Promise.all([db.contentPage.findUnique({ where: { slug: 'resellers' } }), getReseller()])
  return (
    <div className="container-shop max-w-3xl pt-6">
      <Eyebrow>Wholesale</Eyebrow>
      <h1 className="mt-1 text-[40px]">{page?.title ?? 'Sell Gloria Harpa'}</h1>
      {page && <div className="mt-4"><RichText body={page.body} /></div>}

      {reseller ? (
        <div className="card mt-6 p-5">
          <p className="text-[15px]">You&apos;re logged in as <strong>{reseller.name}</strong>.</p>
          <ButtonLink href="/resellers/wholesale" className="mt-3">See wholesale prices</ButtonLink>
        </div>
      ) : (
        <div className="mt-8 grid gap-8 md:grid-cols-2">
          <section aria-labelledby="apply-title">
            <h2 id="apply-title" className="text-[28px]">Apply to become a reseller</h2>
            <div className="mt-4">
              <SimpleForm
                action="/api/resellers/apply"
                submitLabel="Send application"
                success={<><strong>Application received.</strong> We&apos;ll review it and contact you on the number you gave us.</>}
              >
                <Field name="name" label="Your name" required autoComplete="name" maxLength={80} />
                <Field name="businessName" label="Business name" autoComplete="organization" />
                <Field name="phone" label="Phone number" required type="tel" inputMode="tel" autoComplete="tel" placeholder="+256 7XX XXX XXX" maxLength={20} />
                <Field name="email" label="Email" type="email" inputMode="email" autoComplete="email" />
                <Field name="location" label="Where are you based?" required placeholder="e.g. Ntinda, Kampala" />
                <Field name="monthlyUnits" label="About how many bottles a month?" placeholder="e.g. 20–50" maxLength={40} />
                <Field name="message" label="Anything else?" textarea maxLength={1000} />
                <div className="hidden" aria-hidden="true"><input name="website" tabIndex={-1} autoComplete="off" /></div>
              </SimpleForm>
            </div>
          </section>
          <section aria-labelledby="login-title">
            <h2 id="login-title" className="text-[28px]">Already approved?</h2>
            <p className="mt-1 text-[15px] text-muted">Log in to see wholesale prices and send a bulk order.</p>
            <div className="mt-4">
              <SimpleForm action="/api/resellers/login" submitLabel="Log in" success="Logged in." onSuccessRedirect="/resellers/wholesale">
                <Field name="phone" label="Phone number" required type="tel" inputMode="tel" autoComplete="tel" maxLength={20} />
                <Field name="code" label="Access code" required autoComplete="one-time-code" placeholder="XXXX-XXXX-XXXX" maxLength={20} hint="We send this when your application is approved." />
              </SimpleForm>
            </div>
            <p className="mt-4 text-sm text-muted">
              Lost your code? <Link href="/info/faq" className="underline">Contact us</Link> and we&apos;ll issue a new one.
            </p>
          </section>
        </div>
      )}
    </div>
  )
}
