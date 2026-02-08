import { classNames } from '../utils/helpers'

export const Input = ({
  label,
  error,
  className = '',
  ...props
}) => {
  return (
    <div className="w-full">
      {label && (
        <label className="block text-sm font-medium text-gray-700 mb-2">
          {label}
        </label>
      )}
      <input
        className={classNames(
          'w-full px-4 py-2.5 border-2 border-gray-200 rounded-lg transition-all duration-200',
          'focus:outline-none focus:border-primary-400 focus:ring-4 focus:ring-primary-100',
          error && 'border-red-300 focus:border-red-400 focus:ring-red-100',
          className
        )}
        {...props}
      />
      {error && <p className="mt-1 text-sm text-red-600">{error}</p>}
    </div>
  )
}

export const Select = ({
  label,
  error,
  children,
  className = '',
  ...props
}) => {
  return (
    <div className="w-full">
      {label && (
        <label className="block text-sm font-medium text-gray-700 mb-2">
          {label}
        </label>
      )}
      <select
        className={classNames(
          'w-full px-4 py-2.5 border-2 border-gray-200 rounded-lg transition-all duration-200',
          'focus:outline-none focus:border-primary-400 focus:ring-4 focus:ring-primary-100',
          'bg-white',
          error && 'border-red-300 focus:border-red-400 focus:ring-red-100',
          className
        )}
        {...props}
      >
        {children}
      </select>
      {error && <p className="mt-1 text-sm text-red-600">{error}</p>}
    </div>
  )
}

export const TextArea = ({
  label,
  error,
  className = '',
  ...props
}) => {
  return (
    <div className="w-full">
      {label && (
        <label className="block text-sm font-medium text-gray-700 mb-2">
          {label}
        </label>
      )}
      <textarea
        className={classNames(
          'w-full px-4 py-2.5 border-2 border-gray-200 rounded-lg transition-all duration-200',
          'focus:outline-none focus:border-primary-400 focus:ring-4 focus:ring-primary-100',
          error && 'border-red-300 focus:border-red-400 focus:ring-red-100',
          className
        )}
        {...props}
      />
      {error && <p className="mt-1 text-sm text-red-600">{error}</p>}
    </div>
  )
}
