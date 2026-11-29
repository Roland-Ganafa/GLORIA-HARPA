'use client'

import Link from 'next/link'
import { useState } from 'react'

export default function Header() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)

  return (
    <header className="sticky-header">
      <div className="container-max px-4 md:px-6 lg:px-8">
        <div className="flex items-center justify-between h-20">
          {/* Logo */}
          <Link href="/" className="flex items-center gap-2">
            <span className="font-display text-2xl font-light text-gold-500">
              GLORIA HARPA
            </span>
          </Link>

          {/* Desktop Navigation */}
          <nav className="hidden md:flex items-center gap-8">
            <Link href="/shop" className="text-sm font-body text-brown-700 hover:text-gold-500 transition">
              Shop
            </Link>
            <Link href="/about" className="text-sm font-body text-brown-700 hover:text-gold-500 transition">
              About
            </Link>
            <a href="https://wa.me/256700000000" target="_blank" rel="noopener noreferrer" className="text-sm font-body text-brown-700 hover:text-gold-500 transition">
              Contact
            </a>
            <a href="https://wa.me/256700000000" target="_blank" rel="noopener noreferrer" className="btn-primary">
              Shop Now
            </a>
          </nav>

          {/* Mobile Menu Button */}
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="md:hidden text-brown-900"
          >
            {mobileMenuOpen ? (
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            ) : (
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
              </svg>
            )}
          </button>
        </div>

        {/* Mobile Menu */}
        {mobileMenuOpen && (
          <nav className="md:hidden pb-6 space-y-4">
            <Link href="/shop" className="block text-sm font-body text-brown-700">
              Shop
            </Link>
            <Link href="/about" className="block text-sm font-body text-brown-700">
              About
            </Link>
            <a href="https://wa.me/256700000000" target="_blank" rel="noopener noreferrer" className="block text-sm font-body text-brown-700">
              Contact
            </a>
            <a href="https://wa.me/256700000000" target="_blank" rel="noopener noreferrer" className="block btn-primary">
              Shop Now
            </a>
          </nav>
        )}
      </div>
    </header>
  )
}
