import Link from 'next/link'

export default function CallToAction() {
  return (
    <section className="section-padding bg-gradient-to-r from-gold-500 via-gold-600 to-brown-900 text-cream-50">
      <div className="container-max text-center">
        <h2 className="text-5xl md:text-6xl font-display font-light mb-6">
          Ready to Elevate Your Style?
        </h2>

        <p className="text-xl mb-8 max-w-2xl mx-auto text-cream-100">
          Discover premium handbags and fragrances that celebrate your individuality
        </p>

        <div className="flex gap-4 justify-center flex-wrap">
          <a
            href="/shop"
            className="px-8 py-4 bg-white text-gold-600 font-semibold rounded-lg hover:bg-cream-50 transition"
          >
            Start Shopping
          </a>
          <a
            href="https://wa.me/256700000000"
            target="_blank"
            rel="noopener noreferrer"
            className="px-8 py-4 border-2 border-white text-white font-semibold rounded-lg hover:bg-white hover:bg-opacity-10 transition"
          >
            Chat on WhatsApp
          </a>
        </div>

        {/* Social Proof */}
        <div className="mt-16 pt-16 border-t border-white border-opacity-20 grid grid-cols-1 md:grid-cols-3 gap-8">
          <div>
            <p className="text-3xl font-display font-semibold">500+</p>
            <p className="text-cream-100">Happy Customers</p>
          </div>
          <div>
            <p className="text-3xl font-display font-semibold">100%</p>
            <p className="text-cream-100">Premium Quality</p>
          </div>
          <div>
            <p className="text-3xl font-display font-semibold">30+</p>
            <p className="text-cream-100">Unique Products</p>
          </div>
        </div>
      </div>
    </section>
  )
}
