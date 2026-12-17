'use client'

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import Script from 'next/script'
import { Send, CheckCircle, MapPin, Mail, Phone, Building2, Linkedin } from 'lucide-react'

// NEW: types for the Google reCAPTCHA script
declare global {
  interface Window {
    grecaptcha?: {
      ready: (cb: () => void) => void
      render: (el: HTMLElement, opts: { sitekey: string }) => number
      getResponse: (widgetId?: number) => string
      reset: (widgetId?: number) => void
    }
  }
}

// NEW: change this if your route folder has a different name (e.g. app/api/contact/route.ts → '/api/contact')
const CONTACT_API_URL = '/api/contact'

// NEW: set NEXT_PUBLIC_DISABLE_CAPTCHA=true in .env.local to test without the captcha
const CAPTCHA_ENABLED = process.env.NEXT_PUBLIC_DISABLE_CAPTCHA !== 'true'

const helpOptions = [
  { value: '',        label: 'How can we help?' },
  { value: 'sales',   label: 'Sales' },
  { value: 'support', label: 'Technical Support' },
  { value: 'investor',label: 'Investor Opportunities' },
  { value: 'wallet',  label: "I'd like a FREE UNA Wallet account" },
]

const contactInfo = [
  { Icon: Phone,    label: 'Phone',  value: '336.544.4829',           href: 'tel:3365444829' },
  { Icon: Mail,     label: 'Email',  value: 'hello@unahealth.com',    href: 'mailto:hello@unahealth.com' },
  { Icon: Building2,label: 'Office', value: 'Available by appointment only', href: undefined },
  { Icon: MapPin,   label: 'Location', value: 'Greensboro, North Carolina', href: undefined },
]

const socials = [
  {
    label: 'Facebook',
    href: 'https://www.facebook.com/unahealth/',
    svg: <svg viewBox="0 0 24 24" fill="currentColor" className="w-4 h-4"><path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z"/></svg>,
  },
  {
    label: 'Instagram',
    href: 'https://www.instagram.com/unahealth_inc/',
    svg: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-4 h-4"><rect x="2" y="2" width="20" height="20" rx="5" ry="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none"/></svg>,
  },
  {
    label: 'LinkedIn',
    href: 'https://www.linkedin.com/company/unahealthinc',
    svg: <Linkedin size={18} />,
  },
  {
    label: 'X (Twitter)',
    href: 'https://x.com/unahealth_inc',
    svg: <svg viewBox="0 0 24 24" fill="currentColor" className="w-4 h-4"><path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/></svg>,
  },
   {
    href: 'https://www.youtube.com/@unahealth_inc', label: 'YouTube',
    svg: <svg viewBox="0 0 24 24" fill="currentColor" className="w-3.5 h-3.5"><path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.376.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.376-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z"/></svg>,
  },
]

const emptyForm = { name: '', email: '', phone: '', company: '', help: '', message: '' }

export default function ContactPage() {
  const [form, setForm] = useState(emptyForm)
  const [submitted, setSubmitted] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')                  // NEW
  const [captchaReady, setCaptchaReady] = useState(false) // NEW
  const captchaRef = useRef<HTMLDivElement>(null)         // NEW
  const widgetId = useRef<number | undefined>(undefined)  // NEW

  // NEW: draw the captcha whenever the form is on screen
  // (also works after "Send another message" and client-side navigation)
  useEffect(() => {
    if (!CAPTCHA_ENABLED || submitted || !captchaReady || !captchaRef.current || !window.grecaptcha) return
    if (captchaRef.current.childElementCount > 0) return
    widgetId.current = window.grecaptcha.render(captchaRef.current, {
      sitekey: process.env.NEXT_PUBLIC_COPPER_SITE_KEY ?? '',
    })
  }, [submitted, captchaReady])

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
    setForm({ ...form, [e.target.name]: e.target.value })

  // CHANGED: actually sends the form to the API route with the captcha token
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')

    let token: string | undefined
    if (CAPTCHA_ENABLED) {
      token = window.grecaptcha?.getResponse(widgetId.current)
      if (!token) {
        setError('Please tick “I’m not a robot” before sending.')
        return
      }
    }

    setLoading(true)
    try {
      const res = await fetch(CONTACT_API_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...form, token }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(data.error || 'Your message could not be sent. Please try again.')
      setSubmitted(true)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Your message could not be sent. Please try again.')
      window.grecaptcha?.reset(widgetId.current)
    } finally {
      setLoading(false)
    }
  }

  return (
    <>
      {/* NEW: load reCAPTCHA once; we render the widget ourselves */}
      {CAPTCHA_ENABLED && (
        <Script
          src="https://www.google.com/recaptcha/api.js?render=explicit"
          strategy="afterInteractive"
          onReady={() => window.grecaptcha?.ready(() => setCaptchaReady(true))}
        />
      )}

      {/* Hero */}
      <section className="relative bg-brand-navy overflow-hidden pt-36 pb-24">
        {/* Background decoration */}
        <div className="absolute inset-0 pointer-events-none">
          <div className="absolute top-0 right-0 w-[600px] h-[600px] rounded-full bg-brand-red/10 blur-3xl" />
          <div className="absolute bottom-0 left-0 w-[400px] h-[400px] rounded-full bg-brand-blue/10 blur-3xl" />
          <div className="absolute inset-0 opacity-[0.03]"
            style={{ backgroundImage: 'radial-gradient(circle, #fff 1px, transparent 1px)', backgroundSize: '28px 28px' }} />
        </div>
        <div className="relative max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <span className="inline-block text-xs font-bold uppercase tracking-widest text-brand-red bg-brand-red/10 px-4 py-1.5 rounded-full mb-5">
            Contact Us
          </span>
          <h1 className="text-5xl sm:text-6xl font-extrabold text-white tracking-tight mb-5">
            Let&apos;s connect
          </h1>
          <p className="text-lg text-slate-300 leading-relaxed max-w-xl mx-auto">
            Have questions or need to get in touch? We&apos;d love to hear from you.
          </p>
        </div>
      </section>

      {/* Main content */}
      <section className="py-20 bg-slate-50">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid lg:grid-cols-[1fr_1.6fr] gap-10 items-start">

            {/* Left — contact info */}
            <div className="flex flex-col gap-6">

              {/* Info cards */}
              <div className="bg-white rounded-3xl border border-slate-100 shadow-sm p-8">
                <h2 className="text-lg font-bold text-brand-navy mb-6">Contact Information</h2>
                <div className="space-y-5">
                  {contactInfo.map(({ Icon, label, value, href }) => (
                    <div key={label} className="flex items-start gap-4">
                      <div className="w-10 h-10 rounded-xl bg-brand-red/8 flex items-center justify-center flex-shrink-0">
                        <Icon size={18} className="text-brand-red" />
                      </div>
                      <div>
                        <p className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-0.5">{label}</p>
                        {href
                          ? <a href={href} className="text-sm font-medium text-brand-navy hover:text-brand-red transition-colors">{value}</a>
                          : <p className="text-sm font-medium text-brand-navy">{value}</p>}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Social links */}
              <div className="bg-white rounded-3xl border border-slate-100 shadow-sm p-8">
                <h2 className="text-lg font-bold text-brand-navy mb-5">Follow Us</h2>
                <div className="flex gap-3">
                  {socials.map(({ svg, label, href }) => (
                    <a key={label} href={href} target="_blank" rel="noopener noreferrer" aria-label={label}
                      className="w-11 h-11 rounded-xl border border-slate-200 flex items-center justify-center text-slate-400 hover:bg-brand-red hover:border-brand-red hover:text-white transition-all duration-200 shadow-sm">
                      {svg}
                    </a>
                  ))}
                </div>
              </div>

              {/* Note */}
              <div className="bg-brand-navy rounded-3xl p-8">
                <p className="text-sm font-semibold text-white mb-2">Our team is ready to help</p>
                <p className="text-sm text-slate-300 leading-relaxed">
                  Whether you&apos;re a hospital network, staffing agency, or healthcare professional — we&apos;re here to help you get the most out of UNA.
                </p>
              </div>
            </div>

            {/* Right — form */}
            <div className="bg-white rounded-3xl border border-slate-100 shadow-sm p-8 lg:p-10">
              {submitted ? (
                <div className="flex flex-col items-center justify-center text-center py-12">
                  <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mb-5">
                    <CheckCircle size={32} className="text-green-600" />
                  </div>
                  <h3 className="text-2xl font-bold text-brand-navy mb-2">Message received!</h3>
                  <p className="text-slate-500 text-sm max-w-xs">
                    Thanks! A member of our team will be in touch within one business day.
                  </p>
                  <button onClick={() => { setSubmitted(false); setError(''); setForm(emptyForm) }}
                    className="mt-6 text-sm font-semibold text-brand-red hover:underline">
                    Send another message
                  </button>
                </div>
              ) : (
                <>
                  <h2 className="text-2xl font-bold text-brand-navy mb-1">Send us a message</h2>
                  <p className="text-slate-500 text-sm mb-8">Fill out the form below and we&apos;ll get back to you shortly.</p>

                  <form onSubmit={handleSubmit} className="space-y-5">
                    <div className="grid sm:grid-cols-2 gap-5">
                      <div>
                        <label className="block text-xs font-semibold text-slate-600 mb-1.5" htmlFor="name">
                          Your name <span className="text-red-400">*</span>
                        </label>
                        <input id="name" name="name" type="text" required value={form.name} onChange={handleChange}
                          placeholder="Jane Smith"
                          className="w-full px-4 py-3 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-red/20 focus:border-brand-red transition-all placeholder-slate-300" />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-600 mb-1.5" htmlFor="email">
                          Your email <span className="text-red-400">*</span>
                        </label>
                        <input id="email" name="email" type="email" required value={form.email} onChange={handleChange}
                          placeholder="jane@hospital.com"
                          className="w-full px-4 py-3 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-red/20 focus:border-brand-red transition-all placeholder-slate-300" />
                      </div>
                    </div>

                    <div className="grid sm:grid-cols-2 gap-5">
                      <div>
                        <label className="block text-xs font-semibold text-slate-600 mb-1.5" htmlFor="phone">
                          Your phone number
                        </label>
                        <input id="phone" name="phone" type="tel" value={form.phone} onChange={handleChange}
                          placeholder="(555) 123-4567"
                          className="w-full px-4 py-3 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-red/20 focus:border-brand-red transition-all placeholder-slate-300" />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-600 mb-1.5" htmlFor="company">
                          Company
                        </label>
                        <input id="company" name="company" type="text" autoComplete="organization" maxLength={200}
                          value={form.company} onChange={handleChange}
                          placeholder="Hospital or agency name"
                          className="w-full px-4 py-3 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-red/20 focus:border-brand-red transition-all placeholder-slate-300" />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1.5" htmlFor="help">
                        How can we help? <span className="text-red-400">*</span>
                      </label>
                      <select id="help" name="help" required value={form.help} onChange={handleChange}
                        className="w-full px-4 py-3 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-red/20 focus:border-brand-red transition-all text-slate-600 bg-white">
                        {helpOptions.map(o => (
                          <option key={o.value} value={o.value} disabled={o.value === ''}>{o.label}</option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1.5" htmlFor="message">
                        Your message
                      </label>
                      <textarea id="message" name="message" rows={5} value={form.message} onChange={handleChange}
                        placeholder="Tell us about your organization..."
                        className="w-full px-4 py-3 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-red/20 focus:border-brand-red transition-all placeholder-slate-300 resize-none" />
                    </div>

                    {/* NEW: reCAPTCHA checkbox */}
                    {CAPTCHA_ENABLED && <div ref={captchaRef} className="min-h-[78px]" />}

                    {/* NEW: error message */}
                    {error && (
                      <p role="alert" className="text-sm text-red-600 bg-red-50 border border-red-100 rounded-xl px-4 py-3">
                        {error}
                      </p>
                    )}

                    <button type="submit" disabled={loading}
                      className="w-full flex items-center justify-center gap-2 px-6 py-3.5 bg-brand-red hover:bg-brand-redDark text-white font-bold rounded-xl transition-colors shadow-md text-sm disabled:opacity-70">
                      {loading
                        ? <><div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />Sending...</>
                        : <>Send Message <Send size={15} /></>}
                    </button>

                    <p className="text-xs text-slate-400 text-center">
                      By submitting, you agree to our{' '}
                      <Link href="/privacy-policy" className="text-brand-red hover:underline">Privacy Policy</Link>.
                    </p>
                  </form>
                </>
              )}
            </div>
          </div>
        </div>
      </section>
    </>
  )
}