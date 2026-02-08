import { classNames } from '../utils/helpers'

export const Table = ({ children, className = '' }) => {
  return (
    <div className="overflow-x-auto rounded-lg border border-gray-200">
      <table className={classNames('w-full', className)}>{children}</table>
    </div>
  )
}

export const TableHeader = ({ children }) => {
  return (
    <thead className="bg-gray-50">
      <tr>{children}</tr>
    </thead>
  )
}

export const TableHeaderCell = ({ children, className = '' }) => {
  return (
    <th
      className={classNames(
        'px-6 py-4 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider',
        className
      )}
    >
      {children}
    </th>
  )
}

export const TableBody = ({ children }) => {
  return <tbody className="bg-white divide-y divide-gray-200">{children}</tbody>
}

export const TableRow = ({ children, className = '' }) => {
  return (
    <tr className={classNames('hover:bg-gray-50 transition-colors', className)}>
      {children}
    </tr>
  )
}

export const TableCell = ({ children, className = '' }) => {
  return (
    <td className={classNames('px-6 py-4 whitespace-nowrap', className)}>
      {children}
    </td>
  )
}

export const Badge = ({ children, variant = 'default' }) => {
  const variants = {
    success: 'bg-green-100 text-green-800',
    danger: 'bg-red-100 text-red-800',
    warning: 'bg-yellow-100 text-yellow-800',
    info: 'bg-blue-100 text-blue-800',
    default: 'bg-gray-100 text-gray-800',
  }

  return (
    <span
      className={classNames(
        'inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold',
        variants[variant]
      )}
    >
      {children}
    </span>
  )
}
