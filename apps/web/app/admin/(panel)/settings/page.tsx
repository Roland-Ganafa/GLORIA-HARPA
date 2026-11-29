import { db } from '@/lib/db'
import { requireAdminPage } from '@/lib/auth/guard'
import { can } from '@/lib/auth/permissions'
import { getSetting } from '@/lib/settings'
import { getPaymentProvider } from '@/lib/payments/providers'
import { getMessageProvider } from '@/lib/notifications/service'
import { dateTime } from '@/lib/format'
import { displayPhone } from '@/lib/phone'
import { Alert } from '@/components/ui/primitives'
import { ActionForm, Submit } from '@/components/admin/ActionForm'
import { GenericPill, PageHeader, Panel } from '@/components/admin/ui'
import {
  addZoneAction,
  changePasswordAction,
  saveContentPageAction,
  saveNotificationSettingsAction,
  savePaymentMethodsAction,
  saveStoreSettingsAction,
  saveUserAction,
  saveZoneAction,
} from '../../actions'

export const metadata = { title: 'Settings' }

const Check = ({ name, label, checked, value }: { name: string; label: string; checked?: boolean; value?: string }) => (
  <label className="flex min-h-[44px] items-center gap-3 text-[15px]">
    <input type="checkbox" name={name} value={value} defaultChecked={checked} className="h-5 w-5 accent-[#3B2418]" /> {label}
  </label>
)
const Input = ({ name, label, value, hint, inputMode, type = 'text' }: { name: string; label: string; value?: string | number | null; hint?: string; inputMode?: 'numeric' | 'tel' | 'email'; type?: string }) => (
  <div>
    <label htmlFor={`s-${name}`} className="field-label">{label}</label>
    <input id={`s-${name}`} name={name} type={type} defaultValue={value ?? ''} inputMode={inputMode} className="field-input" maxLength={200} />
    {hint && <p className="field-hint">{hint}</p>}
  </div>
)

export default async function SettingsPage() {
  const user = await requireAdminPage('dashboard.view')
  const isOwner = can(user.role, 'settings.manage')

  const changePassword = (
    <Panel title="Your password">
      <ActionForm action={changePasswordAction} resetOnSuccess className="grid gap-3 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
        <div>
          <label htmlFor="cur" className="field-label">Current password</label>
          <input id="cur" name="current" type="password" required autoComplete="current-password" className="field-input" />
        </div>
        <div>
          <label htmlFor="new" className="field-label">New password (10+ characters)</label>
          <input id="new" name="next" type="password" required minLength={10} autoComplete="new-password" className="field-input" />
        </div>
        <Submit>Change</Submit>
      </ActionForm>
    </Panel>
  )

  if (!isOwner) {
    return (
      <>
        <PageHeader title="Settings" description="Store settings are managed by the owner." />
        {changePassword}
      </>
    )
  }

  const [store, wa, social, notifications, stock, zones, methods, pages, users] = await Promise.all([
    getSetting('store'),
    getSetting('whatsapp'),
    getSetting('social'),
    getSetting('notifications'),
    getSetting('stock'),
    db.deliveryZone.findMany({ orderBy: { sortOrder: 'asc' } }),
    db.paymentMethodConfig.findMany({ orderBy: { sortOrder: 'asc' } }),
    db.contentPage.findMany({ orderBy: { slug: 'asc' } }),
    db.user.findMany({ orderBy: { createdAt: 'asc' } }),
  ])
  const provider = getPaymentProvider()
  const sms = getMessageProvider('SMS')
  const whatsappApi = getMessageProvider('WHATSAPP')

  return (
    <>
      <PageHeader title="Settings" description="Store details, delivery, payments, notifications, page content and team." />
      <div className="space-y-4">
        <Panel title="Store and contact">
          <ActionForm action={saveStoreSettingsAction} className="grid gap-4 sm:grid-cols-2">
            <Input name="name" label="Store name" value={store.name} />
            <Input name="domain" label="Website" value={store.domain} />
            <Input name="location" label="Location" value={store.location} />
            <Input name="email" label="Contact email" value={store.email} type="email" inputMode="email" />
            <Input name="phone" label="Contact phone" value={store.phone} inputMode="tel" />
            <Input
              name="whatsapp"
              label="WhatsApp Business number"
              value={wa.number ? displayPhone(`+${wa.number}`) : ''}
              inputMode="tel"
              hint="Used by every WhatsApp button on the site. Until it's set, WhatsApp opens with the message ready and the customer picks the chat."
            />
            <Input name="tiktok" label="TikTok handle" value={social.tiktok} hint="Shown in the footer once set, e.g. gloriaharpa" />
            <Input name="instagram" label="Instagram handle" value={social.instagram} />
            <div className="sm:col-span-2"><Submit>Save store settings</Submit></div>
          </ActionForm>
        </Panel>

        <Panel title="Delivery zones and fees">
          <p className="mb-3 text-sm text-muted">Fees here are what customers pay at checkout. Tick &quot;Fee confirmed&quot; once your courier quotes are in.</p>
          <div className="space-y-3">
            {zones.map((z) => (
              <ActionForm key={z.id} action={saveZoneAction} className="rounded-2xl border border-line p-4">
                <input type="hidden" name="zoneId" value={z.id} />
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                  <Input name="name" label="Zone" value={z.name} />
                  <Input name="description" label="Shown under the name" value={z.description} />
                  <Input name="etaText" label="Delivery time" value={z.etaText} />
                  <Input name="feeUgx" label="Fee (UGX)" value={z.feeUgx} inputMode="numeric" />
                </div>
                <div className="mt-2 flex flex-wrap gap-x-6">
                  <Check name="quote" label="Courier quote (fee confirmed per order)" checked={z.feeUgx === null} />
                  <Check name="feeConfirmed" label="Fee confirmed" checked={z.feeConfirmed} />
                  <Check name="allowsCashOnDelivery" label="Cash on delivery allowed" checked={z.allowsCashOnDelivery} />
                  <Check name="isActive" label="Active" checked={z.isActive} />
                </div>
                <Submit variant="secondary" className="mt-2">Save zone</Submit>
              </ActionForm>
            ))}
          </div>
          <ActionForm action={addZoneAction} resetOnSuccess className="mt-3 flex flex-wrap items-end gap-2">
            <div className="flex-1"><Input name="name" label="New zone name" /></div>
            <Submit variant="ghost">Add zone</Submit>
          </ActionForm>
        </Panel>

        <Panel title="Payments">
          <div className="mb-3 flex flex-wrap items-center gap-2 text-[15px]">
            Gateway:
            {provider.name === 'none' ? (
              <GenericPill tone="warn">Not connected</GenericPill>
            ) : provider.isSandbox ? (
              <GenericPill tone="warn">Test mode ({provider.name}) — no real money</GenericPill>
            ) : (
              <GenericPill tone="good">{provider.name}</GenericPill>
            )}
          </div>
          <p className="mb-3 text-sm text-muted">
            MoMo, Airtel Money and card need a payment gateway account (e.g. Flutterwave or Pesapal). Gateway keys are set as server
            environment variables by your developer — never in this screen. Until then those methods show as &quot;coming soon&quot; at checkout.
          </p>
          <ActionForm action={savePaymentMethodsAction}>
            {methods.map((m) => (
              <Check key={m.method} name={`enabled_${m.method}`} label={`${m.label}${m.description ? ` — ${m.description}` : ''}`} checked={m.enabled} />
            ))}
            <Submit variant="secondary" className="mt-2">Save payment methods</Submit>
          </ActionForm>
        </Panel>

        <Panel title="Customer notifications and stock">
          <div className="mb-3 flex flex-wrap gap-2 text-sm">
            SMS: <GenericPill tone={sms ? 'warn' : 'neutral'}>{sms ? `${sms.name} (dev log only)` : 'No provider connected'}</GenericPill>
            WhatsApp API: <GenericPill tone={whatsappApi ? 'warn' : 'neutral'}>{whatsappApi ? `${whatsappApi.name} (dev log only)` : 'No provider connected'}</GenericPill>
          </div>
          <Alert tone="info" className="mb-3">
            Until an SMS or WhatsApp provider is connected, updates are recorded on each order but not sent. Use the &quot;Message on WhatsApp&quot; button on an order to send them yourself.
          </Alert>
          <ActionForm action={saveNotificationSettingsAction} className="space-y-2">
            <Check name="smsEnabled" label="Send SMS updates" checked={notifications.smsEnabled} />
            <Check name="whatsappEnabled" label="Send WhatsApp updates" checked={notifications.whatsappEnabled} />
            <fieldset className="mt-2">
              <legend className="field-label">Notify the customer when the order is…</legend>
              <div className="flex flex-wrap gap-x-6">
                {[
                  ['CONFIRMED', 'Confirmed'],
                  ['PAYMENT_CONFIRMED', 'Paid'],
                  ['PACKED', 'Packed'],
                  ['ON_THE_WAY', 'On the way'],
                  ['DELIVERED', 'Delivered'],
                  ['CANCELLED', 'Cancelled'],
                ].map(([v, l]) => (
                  <Check key={v} name="notifyOn" value={v} label={l} checked={notifications.notifyOn.includes(v)} />
                ))}
              </div>
            </fieldset>
            <div className="max-w-xs"><Input name="defaultReorderLevel" label="Default reorder level for new sizes" value={stock.defaultReorderLevel} inputMode="numeric" /></div>
            <Submit variant="secondary">Save</Submit>
          </ActionForm>
        </Panel>

        <Panel title="Page content">
          <p className="mb-3 text-sm text-muted">Use &quot;## &quot; for a heading and &quot;- &quot; for a list item. Leave &quot;complete&quot; unticked while a page still has parts to confirm.</p>
          <div className="space-y-4">
            {pages.map((p) => (
              <details key={p.slug} className="rounded-2xl border border-line p-4">
                <summary className="cursor-pointer text-[15px] font-semibold">
                  {p.title} {p.isPlaceholder && <GenericPill tone="warn">Needs your input</GenericPill>}
                  <span className="ml-2 text-sm font-normal text-muted">updated {dateTime(p.updatedAt)}</span>
                </summary>
                <ActionForm action={saveContentPageAction} className="mt-3 space-y-3">
                  <input type="hidden" name="slug" value={p.slug} />
                  <Input name="title" label="Title" value={p.title} />
                  <div>
                    <label htmlFor={`body-${p.slug}`} className="field-label">Text</label>
                    <textarea id={`body-${p.slug}`} name="body" defaultValue={p.body} rows={12} className="field-input font-mono text-sm" maxLength={20000} />
                  </div>
                  <Check name="complete" label="This page is complete" checked={!p.isPlaceholder} />
                  <Submit variant="secondary">Save page</Submit>
                </ActionForm>
              </details>
            ))}
          </div>
        </Panel>

        <Panel title="Team">
          <ul className="divide-y divide-line">
            {users.map((u) => (
              <li key={u.id} className="py-3">
                <ActionForm action={saveUserAction} className="flex flex-wrap items-center gap-3">
                  <input type="hidden" name="userId" value={u.id} />
                  <span className="min-w-[200px] flex-1">
                    <span className="font-semibold">{u.name}</span>
                    <span className="block text-sm text-muted">{u.email} · last sign-in {u.lastLoginAt ? dateTime(u.lastLoginAt) : 'never'}</span>
                  </span>
                  <label htmlFor={`role-${u.id}`} className="sr-only">Role</label>
                  <select id={`role-${u.id}`} name="role" defaultValue={u.role} className="field-input h-11 w-36">
                    <option value="OWNER">Owner</option>
                    <option value="MANAGER">Manager</option>
                    <option value="STAFF">Staff</option>
                  </select>
                  <Check name="isActive" label="Active" checked={u.isActive} />
                  <Submit variant="secondary">Save</Submit>
                </ActionForm>
              </li>
            ))}
          </ul>
          <details className="mt-3 rounded-2xl border border-dashed border-line p-4">
            <summary className="cursor-pointer text-[15px] font-semibold">Add a team member</summary>
            <ActionForm action={saveUserAction} resetOnSuccess className="mt-3 grid gap-3 sm:grid-cols-[1fr_1fr_auto_auto] sm:items-end">
              <Input name="name" label="Name" />
              <Input name="email" label="Email" type="email" inputMode="email" />
              <div>
                <label htmlFor="new-role" className="field-label">Role</label>
                <select id="new-role" name="role" defaultValue="STAFF" className="field-input">
                  <option value="STAFF">Staff — orders and stock</option>
                  <option value="MANAGER">Manager — plus products, costs, resellers</option>
                  <option value="OWNER">Owner — everything</option>
                </select>
              </div>
              <Submit>Add</Submit>
            </ActionForm>
          </details>
        </Panel>

        {changePassword}
      </div>
    </>
  )
}
