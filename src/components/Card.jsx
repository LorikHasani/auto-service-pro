import { classNames } from '../utils/helpers'

export const Card = ({ children, className = '' }) => {
  return (
    <div
      className={classNames(
        'bg-white rounded-2xl shadow-soft p-6 animate-slide-up',
        className
      )}
    >
      {children}
    </div>
  )
}

export const StatCard = ({ label, value, trend, icon: Icon, color = 'primary' }) => {
  const colors = {
    primary: 'from-primary-400 to-primary-500',
    success: 'from-green-400 to-green-500',
    warning: 'from-yellow-400 to-yellow-500',
    danger: 'from-red-400 to-red-500',
  }

  return (
    <Card className="relative overflow-hidden">
      <div className={`absolute top-0 left-0 w-1.5 h-full bg-gradient-to-b ${colors[color]}`} />
      <div className="pl-4">
        <div className="flex items-start justify-between">
          <div>
            <p className="text-sm font-medium text-gray-500 uppercase tracking-wide">
              {label}
            </p>
            <p className="text-3xl font-bold text-dark-500 mt-2">{value}</p>
            {trend && (
              <p className="text-sm text-gray-600 mt-1">{trend}</p>
            )}
          </div>
          {Icon && (
            <div className={`p-3 bg-gradient-to-br ${colors[color]} rounded-xl`}>
              <Icon className="w-6 h-6 text-white" />
            </div>
          )}
        </div>
      </div>
    </Card>
  )
}
