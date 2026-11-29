import { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'About Us',
  description: 'Learn about GLORIA HARPA and our mission to bring elegance and quality to Ugandan fashion.',
}

export default function AboutPage() {
  return (
    <div className="min-h-screen bg-cream-100">
      {/* Hero Section */}
      <section className="section-padding bg-white">
        <div className="container-max">
          <div className="max-w-3xl">
            <h1 className="text-hero mb-6">About GLORIA HARPA</h1>
            <p className="text-body text-xl mb-4">
              Elegance, Made Personal.
            </p>
            <p className="text-body mb-4">
              GLORIA HARPA is more than just a brand—it's a celebration of African craftsmanship,
              quality, and the timeless elegance that defines modern luxury fashion.
            </p>
          </div>
        </div>
      </section>

      {/* Our Story */}
      <section className="section-padding">
        <div className="container-max">
          <div className="max-w-3xl">
            <h2 className="text-section-title mb-6">Our Story</h2>
            <p className="text-body mb-4">
              Founded in Kampala, GLORIA HARPA started with a simple vision: to create premium
              fashion accessories that celebrate African identity while meeting global standards of quality.
            </p>
            <p className="text-body mb-4">
              Every handbag is meticulously crafted from the finest leather. Every fragrance is
              carefully curated from essential oils and premium ingredients. We believe that luxury
              should be accessible, and that true elegance comes from intention and care.
            </p>
          </div>
        </div>
      </section>

      {/* Values */}
      <section className="section-padding bg-gold-50">
        <div className="container-max">
          <h2 className="text-section-title mb-12 text-center">Our Values</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-12">
            <div className="text-center">
              <span className="text-5xl mb-4 block">🌍</span>
              <h3 className="font-display text-xl mb-3">Authentic</h3>
              <p className="text-body text-sm">
                We celebrate African heritage and pride in our designs and sourcing.
              </p>
            </div>
            <div className="text-center">
              <span className="text-5xl mb-4 block">✨</span>
              <h3 className="font-display text-xl mb-3">Elegant</h3>
              <p className="text-body text-sm">
                Luxury is in the details. Every piece is designed to be timeless.
              </p>
            </div>
            <div className="text-center">
              <span className="text-5xl mb-4 block">🤝</span>
              <h3 className="font-display text-xl mb-3">Personal</h3>
              <p className="text-body text-sm">
                We build relationships with our customers, not just transactions.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Craftsmanship */}
      <section className="section-padding">
        <div className="container-max">
          <div className="max-w-3xl">
            <h2 className="text-section-title mb-6">Crafted for You</h2>
            <p className="text-body mb-4">
              Every product undergoes rigorous quality checks. We work with skilled artisans
              who have mastered their craft. Premium materials sourced responsibly. Every detail matters.
            </p>
            <p className="text-body">
              Your purchase is an investment in quality, elegance, and a brand that values
              the individual. Thank you for choosing GLORIA HARPA.
            </p>
          </div>
        </div>
      </section>

      {/* Contact CTA */}
      <section className="section-padding bg-gold-50">
        <div className="container-max text-center">
          <h2 className="text-section-title mb-4">Get In Touch</h2>
          <p className="text-body mb-8">
            Have questions? We'd love to hear from you.
          </p>
          <div className="flex gap-4 justify-center flex-wrap">
            <a href="https://wa.me/256700000000" target="_blank" rel="noopener noreferrer" className="btn-primary">
              WhatsApp Us
            </a>
            <a href="mailto:hello@gloriaharpa.ug" className="btn-secondary">
              Send Email
            </a>
          </div>
        </div>
      </section>
    </div>
  )
}
