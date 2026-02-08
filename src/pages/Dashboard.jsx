import { DollarSign, TrendingUp, Package, AlertCircle } from 'lucide-react'
import { Card, StatCard } from '../components/Card'
import { 
  Table, 
  TableHeader, 
  TableHeaderCell, 
  TableBody, 
  TableRow, 
  TableCell,
  Badge 
} from '../components/Table'
import { Loading } from '../components/Loading'
import { useDashboardStats, useOrders } from '../hooks/useData'
import { formatCurrency, formatDate, calculateOrderTotal } from '../utils/helpers'

export const Dashboard = () => {
  const { stats, loading: statsLoading } = useDashboardStats()
  const { orders, loading: ordersLoading } = useOrders()

  if (statsLoading || ordersLoading) {
    return <Loading />
  }

  const recentOrders = orders.slice(0, 10)

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-4xl font-display text-dark-500 mb-2">Dashboard</h1>
        <p className="text-gray-600">Welcome back! Here's your business overview.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard
          label="Total Revenue"
          value={formatCurrency(stats.totalRevenue)}
          icon={DollarSign}
          color="primary"
        />
        <StatCard
          label="Net Profit"
          value={formatCurrency(stats.netProfit)}
          icon={TrendingUp}
          color="success"
        />
        <StatCard
          label="COGS"
          value={formatCurrency(stats.totalCOGS)}
          icon={Package}
          color="warning"
        />
        <StatCard
          label="Pending Orders"
          value={stats.pendingOrders}
          icon={AlertCircle}
          color="danger"
        />
      </div>

      <Card>
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-2xl font-display text-dark-500">Recent Orders</h2>
        </div>

        {recentOrders.length === 0 ? (
          <p className="text-center text-gray-500 py-8">No orders yet</p>
        ) : (
          <Table>
            <TableHeader>
              <TableHeaderCell>Order ID</TableHeaderCell>
              <TableHeaderCell>Client</TableHeaderCell>
              <TableHeaderCell>Vehicle</TableHeaderCell>
              <TableHeaderCell>Total</TableHeaderCell>
              <TableHeaderCell>Status</TableHeaderCell>
              <TableHeaderCell>Date</TableHeaderCell>
            </TableHeader>
            <TableBody>
              {recentOrders.map((order) => (
                <TableRow key={order.id}>
                  <TableCell>
                    <span className="font-mono font-semibold text-dark-500">
                      #{order.id}
                    </span>
                  </TableCell>
                  <TableCell>
                    <span className="font-medium">{order.clients?.full_name || 'N/A'}</span>
                  </TableCell>
                  <TableCell>
                    <span className="text-gray-600">
                      {order.cars?.make} {order.cars?.model}
                    </span>
                  </TableCell>
                  <TableCell>
                    <span className="font-semibold text-dark-500">
                      {formatCurrency(calculateOrderTotal(order))}
                    </span>
                  </TableCell>
                  <TableCell>
                    <Badge variant={order.is_paid ? 'success' : 'danger'}>
                      {order.is_paid ? 'Paid' : 'Unpaid'}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <span className="text-gray-600">{formatDate(order.created_at)}</span>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </Card>
    </div>
  )
}
