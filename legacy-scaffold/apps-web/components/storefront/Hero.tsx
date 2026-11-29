import Link from 'next/link'

export default function Hero() {
  return (
    <section className="min-h-screen bg-gradient-to-b from-cream-100 via-cream-50 to-white flex items-center pt-20">
      <div className="container-max px-4 md:px-6 lg:px-8 w-full">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
          {/* Text Content */}
          <div className="space-y-8">
            <div>
              <div className="accent-line mb-6"></div>
              <h1 className="text-hero mb-6">Elegance,<br />Made Personal</h1>
            </div>

            <p className="text-body text-xl leading-relaxed max-w-xl">
              Discover GLORIA HARPA—curated premium ladies handbags and essential oil perfumes.
              Each piece is a celebration of African craftsmanship and timeless elegance.
            </p>

            <div className="flex gap-4 flex-wrap pt-4">
              <Link href="/shop" className="btn-primary">
                Shop Collection
              </Link>
              <Link href="/shop?category=oil-perfumes" className="btn-secondary">
                Explore Perfumes
              </Link>
            </div>

            {/* Trust Badges */}
            <div className="grid grid-cols-3 gap-4 pt-8 border-t border-cream-200">
              <div>
                <p className="text-sm font-semibold text-gold-500">Premium Quality</p>
                <p className="text-xs text-brown-600">Handcrafted with care</p>
              </div>
              <div>
                <p className="text-sm font-semibold text-gold-500">Fast Delivery</p>
                <p className="text-xs text-brown-600">Across Uganda</p>
              </div>
              <div>
                <p className="text-sm font-semibold text-gold-500">Secure Shopping</p>
                <p className="text-xs text-brown-600">WhatsApp inquiries</p>
              </div>
            </div>
          </div>

          {/* Image Placeholder */}
          <div className="hidden lg:flex items-center justify-center">
            <div className="w-full aspect-square rounded-2xl bg-gradient-to-br from-gold-100 via-cream-100 to-gold-50 flex items-center justify-center text-6xl">
              👜
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
