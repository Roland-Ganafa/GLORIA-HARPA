interface StatsCardProps {
  label: string
  value: number
  icon?: string
  color?: 'default' | 'green' | 'yellow' | 'red'
}

export default function StatsCard({
  label,
  value,
  icon,
  color = 'default',
}: StatsCardProps) {
  const colorClasses = {
    default: 'text-gold-500',
    green: 'text-green-600',
    yellow: 'text-yellow-600',
    red: 'text-red-600',
  }

  const bgColorClasses = {
    default: 'bg-gold-50',
    green: 'bg-green-50',
    yellow: 'bg-yellow-50',
    red: 'bg-red-50',
  }

  return (
    <div className={`${bgColorClasses[color]} rounded-lg p-6 shadow-sm`}>
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm text-brown-600 font-body">{label}</p>
          <p className={`text-3xl font-display font-semibold mt-2 ${colorClasses[color]}`}>
            {value}
          </p>
        </div>
        {icon && <span className="text-3xl">{icon}</span>}
      </div>
    </div>
  )
}
