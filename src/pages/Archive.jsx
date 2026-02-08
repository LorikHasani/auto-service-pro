import { Printer, RotateCcw } from 'lucide-react'
import { Card } from '../components/Card'
import { Button } from '../components/Button'
import { Table, TableHeader, TableHeaderCell, TableBody, TableRow, TableCell, Badge } from '../components/Table'
import { Loading, EmptyState } from '../components/Loading'
import { useOrders } from '../hooks/useData'
import { formatCurrency, calculateOrderTotal, formatDate } from '../utils/helpers'
import { supabase } from '../services/supabase'

export const Archive = () => {
  const { orders, loading, refetch } = useOrders(true) // Include archived

  const archivedOrders = orders.filter(o => o.is_archived)

  const unarchiveOrder = async (id) => {
    if (!confirm('Move this order back to active orders?')) return
    try {
      const { error } = await supabase
        .from('orders')
        .update({ is_archived: false, archived_at: null })
        .eq('id', id)
      if (error) throw error
      refetch()
    } catch (error) {
      alert('Error unarchiving order: ' + error.message)
    }
  }

  const printOrder = (order) => {
    const total = calculateOrderTotal(order)
    const items = order.order_items || []
    
    const printWindow = window.open('', '', 'height=600,width=800')
    printWindow.document.write(`
      <html><head><title>Order #${order.id}</title>
      <style>
        body{font-family:Arial;padding:40px}
        h1{color:#FF6B35;margin-bottom:20px}
        .info{margin:20px 0;line-height:1.8}
        table{width:100%;border-collapse:collapse;margin:20px 0}
        th,td{padding:12px;text-align:left;border-bottom:1px solid #ddd}
        th{background:#f5f5f5;font-weight:600}
        .total-row{font-weight:bold;font-size:18px;background:#f9f9f9}
        .service-desc{color:#666;font-size:14px;margin-top:4px}
      </style>
      </head><body>
      <h1>Service Order #${order.id} (ARCHIVED)</h1>
      <div class="info">
        <p><strong>Client:</strong> ${order.clients.full_name}</p>
        <p><strong>Phone:</strong> ${order.clients.phone}</p>
        <p><strong>Vehicle:</strong> ${order.cars.make} ${order.cars.model} (${order.cars.license_plate})</p>
        <p><strong>Date:</strong> ${formatDate(order.created_at)}</p>
        <p><strong>Archived:</strong> ${formatDate(order.archived_at)}</p>
      </div>
      <table>
        <thead>
          <tr>
            <th>Service</th>
            <th>Qty</th>
            <th>Unit Price</th>
            <th>Labor</th>
            <th>Parts Cost</th>
            <th>Total</th>
          </tr>
        </thead>
        <tbody>
          ${items.map(item => `
            <tr>
              <td>
                <strong>${item.service_name}</strong>
                ${item.description ? `<div class="service-desc">${item.description}</div>` : ''}
              </td>
              <td>${item.quantity}</td>
              <td>${formatCurrency(item.unit_price)}</td>
              <td>${formatCurrency(item.labor_cost)}</td>
              <td>${formatCurrency(item.parts_cost)}</td>
              <td>${formatCurrency(item.quantity * item.unit_price)}</td>
            </tr>
          `).join('')}
          <tr class="total-row">
            <td colspan="5" style="text-align:right">TOTAL</td>
            <td>${formatCurrency(total)}</td>
          </tr>
        </tbody>
      </table>
      <p><strong>Payment Status:</strong> ${order.is_paid ? 'PAID' : 'UNPAID'}</p>
      </body></html>
    `)
    printWindow.document.close()
    printWindow.print()
  }

  if (loading) return <Loading />

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-4xl font-display text-dark-500 mb-2">Archived Orders</h1>
        <p className="text-gray-600">View and manage archived service orders</p>
      </div>

      <Card>
        {archivedOrders.length === 0 ? (
          <EmptyState 
            title="No archived orders" 
            description="Orders older than 1 day will automatically appear here"
          />
        ) : (
          <Table>
            <TableHeader>
              <TableHeaderCell>ID</TableHeaderCell>
              <TableHeaderCell>Client</TableHeaderCell>
              <TableHeaderCell>Vehicle</TableHeaderCell>
              <TableHeaderCell>Services</TableHeaderCell>
              <TableHeaderCell>Total</TableHeaderCell>
              <TableHeaderCell>Status</TableHeaderCell>
              <TableHeaderCell>Created</TableHeaderCell>
              <TableHeaderCell>Archived</TableHeaderCell>
              <TableHeaderCell>Actions</TableHeaderCell>
            </TableHeader>
            <TableBody>
              {archivedOrders.map((order) => (
                <TableRow key={order.id}>
                  <TableCell>
                    <span className="font-mono font-semibold">#{order.id}</span>
                  </TableCell>
                  <TableCell>
                    <span className="font-medium">{order.clients?.full_name}</span>
                  </TableCell>
                  <TableCell>
                    {order.cars?.make} {order.cars?.model}
                  </TableCell>
                  <TableCell>
                    <div className="text-sm">
                      {order.order_items?.map((item, idx) => (
                        <div key={idx} className="mb-1">
                          • {item.service_name} ({item.quantity}x)
                        </div>
                      ))}
                    </div>
                  </TableCell>
                  <TableCell>
                    <span className="font-semibold">{formatCurrency(calculateOrderTotal(order))}</span>
                  </TableCell>
                  <TableCell>
                    <Badge variant={order.is_paid ? 'success' : 'danger'}>
                      {order.is_paid ? 'Paid' : 'Unpaid'}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <span className="text-sm text-gray-600">{formatDate(order.created_at)}</span>
                  </TableCell>
                  <TableCell>
                    <span className="text-sm text-gray-600">{formatDate(order.archived_at)}</span>
                  </TableCell>
                  <TableCell>
                    <div className="flex gap-2">
                      <Button 
                        size="sm" 
                        variant="secondary" 
                        onClick={() => unarchiveOrder(order.id)}
                        title="Move to active orders"
                      >
                        <RotateCcw className="w-4 h-4" />
                      </Button>
                      <Button size="sm" variant="outline" onClick={() => printOrder(order)}>
                        <Printer className="w-4 h-4" />
                      </Button>
                    </div>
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
