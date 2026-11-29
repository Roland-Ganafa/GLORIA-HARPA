import type { Metadata } from 'next'
import { Quiz } from '@/components/store/Quiz'

export const metadata: Metadata = {
  title: 'Find my scent',
  description: "Can't smell through a screen? Four taps and we'll match you with your Gloria Harpa scent.",
}

export default function QuizPage() {
  return (
    <div className="container-shop pt-6">
      <Quiz />
    </div>
  )
}
