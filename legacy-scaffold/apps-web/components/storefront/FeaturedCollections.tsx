import Link from 'next/link'

const collections = [
  {
    name: 'Ladies Bags',
    description: 'Timeless handbags crafted from premium leather',
    emoji: '👜',
    link: '/shop?category=handbags',
  },
  {
    name: 'Oil Perfumes',
    description: 'Luxurious concentrated fragrances',
    emoji: '🌹',
    link: '/shop?category=oil-perfumes',
  },
]

export default function FeaturedCollections() {
  return (
    <section className="section-padding bg-white">
      <div className="container-max">
        <div className="text-center mb-16">
          <div className="accent-line mx-auto mb-4"></div>
          <h2 className="text-section-title mb-4">Featured Collections</h2>
          <p className="text-body max-w-2xl mx-auto">
            Explore our curated collections of premium fashion and fragrance
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {collections.map((collection) => (
            <Link
              key={collection.name}
              href={collection.link}
              className="group relative overflow-hidden rounded-lg hover-lift"
            >
              <div className="bg-gradient-to-br from-gold-50 to-cream-100 rounded-lg p-12 md:p-16 text-center">
                <div className="text-6xl mb-6">{collection.emoji}</div>
                <h3 className="text-card-title mb-2 text-brown-900">
                  {collection.name}
                </h3>
                <p className="text-body text-sm text-brown-700 mb-6">
                  {collection.description}
                </p>
                <div className="inline-block text-gold-500 font-semibold text-sm group-hover:gap-2 transition flex items-center gap-1">
                  Explore →
                </div>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </section>
  )
}
