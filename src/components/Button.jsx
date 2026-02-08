import { classNames } from '../utils/helpers'

const variants = {
  primary: 'bg-primary-400 hover:bg-primary-500 text-white shadow-md hover:shadow-lg',
  secondary: 'bg-dark-600 hover:bg-dark-700 text-white shadow-md hover:shadow-lg',
  success: 'bg-green-500 hover:bg-green-600 text-white shadow-md hover:shadow-lg',
  danger: 'bg-red-500 hover:bg-red-600 text-white shadow-md hover:shadow-lg',
  outline: 'border-2 border-gray-300 hover:border-gray-400 text-gray-700 hover:bg-gray-50',
}

const sizes = {
  sm: 'px-3 py-1.5 text-sm',
  md: 'px-4 py-2 text-base',
  lg: 'px-6 py-3 text-lg',
}

export const Button = ({
  children,
  variant = 'primary',
  size = 'md',
  className = '',
  disabled = false,
  ...props
}) => {
  return (
    <button
      className={classNames(
        'rounded-lg font-semibold transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed transform hover:-translate-y-0.5 active:translate-y-0',
        variants[variant],
        sizes[size],
        className
      )}
      disabled={disabled}
      {...props}
    >
      {children}
    </button>
  )
}
