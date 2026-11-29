import Link from 'next/link'

export default function Footer() {
  return (
    <footer className="bg-brown-900 text-cream-50">
      <div className="container-max px-4 md:px-6 lg:px-8 py-16 md:py-24">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-12 mb-12">
          {/* Brand */}
          <div>
            <h3 className="font-display text-xl text-gold-500 mb-4">GLORIA HARPA</h3>
            <p className="text-sm text-cream-100">
              Premium ladies handbags and essential oil perfumes from Kampala, Uganda.
            </p>
          </div>

          {/* Shop */}
          <div>
            <h4 className="font-semibold mb-4">Shop</h4>
            <ul className="space-y-2 text-sm">
              <li>
                <Link href="/shop" className="hover:text-gold-500 transition">
                  All Products
                </Link>
              </li>
              <li>
                <Link href="/shop?category=handbags" className="hover:text-gold-500 transition">
                  Handbags
                </Link>
              </li>
              <li>
                <Link href="/shop?category=perfumes" className="hover:text-gold-500 transition">
                  Perfumes
                </Link>
              </li>
            </ul>
          </div>

          {/* About */}
          <div>
            <h4 className="font-semibold mb-4">About</h4>
            <ul className="space-y-2 text-sm">
              <li>
                <Link href="/about" className="hover:text-gold-500 transition">
                  Our Story
                </Link>
              </li>
              <li>
                <a href="https://wa.me/256700000000" target="_blank" rel="noopener noreferrer" className="hover:text-gold-500 transition">
                  Contact Us
                </a>
              </li>
              <li>
                <Link href="/dashboard" className="hover:text-gold-500 transition">
                  Merchant Dashboard
                </Link>
              </li>
            </ul>
          </div>

          {/* Contact */}
          <div>
            <h4 className="font-semibold mb-4">Connect</h4>
            <ul className="space-y-2 text-sm">
              <li>
                <a href="https://wa.me/256700000000" target="_blank" rel="noopener noreferrer" className="hover:text-gold-500 transition">
                  WhatsApp
                </a>
              </li>
              <li>
                <a href="mailto:hello@gloriaharpa.ug" className="hover:text-gold-500 transition">
                  Email
                </a>
              </li>
              <li>
                <p>Kampala, Uganda</p>
              </li>
            </ul>
          </div>
        </div>

        <div className="border-t border-brown-800 pt-8">
          <p className="text-center text-sm text-cream-200">
            © 2026 GLORIA HARPA. Elegance, Made Personal.
          </p>
        </div>
      </div>
    </footer>
  )
}
