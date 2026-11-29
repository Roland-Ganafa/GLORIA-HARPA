import Link from 'next/link'

export default function BrandStory() {
  return (
    <section className="section-padding bg-white">
      <div className="container-max">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-16 items-center">
          {/* Image */}
          <div className="hidden lg:block">
            <div className="aspect-square rounded-2xl bg-gradient-to-br from-gold-100 via-cream-100 to-brown-50 flex items-center justify-center text-8xl">
              ✨
            </div>
          </div>

          {/* Content */}
          <div>
            <div className="accent-line mb-6"></div>
            <h2 className="text-section-title mb-6">The GLORIA HARPA Story</h2>

            <p className="text-body mb-4">
              GLORIA HARPA is a celebration of African luxury and personal elegance. Born in Kampala,
              we craft premium handbags and curate exceptional fragrances for the modern, confident woman.
            </p>

            <p className="text-body mb-6">
              Every handbag is handcrafted from the finest leather by skilled artisans. Every fragrance
              is carefully selected for its quality and sophistication. We believe elegance isn't about
              trends—it's about intention.
            </p>

            <div className="space-y-4 mb-8">
              <div className="flex gap-4">
                <span className="text-2xl">🌍</span>
                <div>
                  <p className="font-semibold text-brown-900">Locally Crafted</p>
                  <p className="text-sm text-brown-700">
                    Supporting African artisans and craftsmanship
                  </p>
                </div>
              </div>
              <div className="flex gap-4">
                <span className="text-2xl">✨</span>
                <div>
                  <p className="font-semibold text-brown-900">Premium Quality</p>
                  <p className="text-sm text-brown-700">
                    Finest materials and rigorous quality standards
                  </p>
                </div>
              </div>
              <div className="flex gap-4">
                <span className="text-2xl">❤️</span>
                <div>
                  <p className="font-semibold text-brown-900">Personal Service</p>
                  <p className="text-sm text-brown-700">
                    We treat every customer as an individual
                  </p>
                </div>
              </div>
            </div>

            <Link href="/about" className="btn-primary">
              Learn More About Us
            </Link>
          </div>
        </div>
      </div>
    </section>
  )
}
