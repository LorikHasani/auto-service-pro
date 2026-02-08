import { useState } from 'react'
import { Plus, Trash2, Printer } from 'lucide-react'
import { Card } from '../components/Card'
import { Button } from '../components/Button'
import { Input, TextArea } from '../components/Input'
import { Modal } from '../components/Modal'
import { Table, TableHeader, TableHeaderCell, TableBody, TableRow, TableCell, Badge } from '../components/Table'
import { Loading, EmptyState } from '../components/Loading'
import { useLogs, useOrders } from '../hooks/useData'
import { formatDate, formatCurrency, calculateOrderTotal } from '../utils/helpers'
import { supabase } from '../services/supabase'
import { useAuth } from '../context/AuthContext'

export const Logs = () => {
  const { logs, loading, refetch } = useLogs()
  const { user } = useAuth()
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [formData, setFormData] = useState({
    log_date: new Date().toISOString().split('T')[0],
    description: '',
  })
  const [submitting, setSubmitting] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    setSubmitting(true)
    try {
      const { error } = await supabase.from('daily_logs').insert([{ ...formData, staff_email: user.email }])
      if (error) throw error
      setIsModalOpen(false)
      setFormData({ log_date: new Date().toISOString().split('T')[0], description: '' })
      refetch()
    } catch (error) {
      alert('Error adding log: ' + error.message)
    } finally {
      setSubmitting(false)
    }
  }

  const handleDelete = async (id) => {
    if (!confirm('Delete this log entry?')) return
    try {
      const { error } = await supabase.from('daily_logs').delete().eq('id', id)
      if (error) throw error
      refetch()
    } catch (error) {
      alert('Error deleting log: ' + error.message)
    }
  }

  if (loading) return <Loading />

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-4xl font-display text-dark-500 mb-2">Daily Logs</h1>
          <p className="text-gray-600">Track daily operational activities</p>
        </div>
        <Button onClick={() => setIsModalOpen(true)} className="flex items-center gap-2">
          <Plus className="w-5 h-5" />
          Add Log
        </Button>
      </div>

      <Card>
        {logs.length === 0 ? (
          <EmptyState title="No logs yet" description="Start tracking your daily activities"
            action={<Button onClick={() => setIsModalOpen(true)}><Plus className="w-5 h-5 mr-2" />Add First Log</Button>} />
        ) : (
          <Table>
            <TableHeader>
              <TableHeaderCell>Date</TableHeaderCell>
              <TableHeaderCell>Description</TableHeaderCell>
              <TableHeaderCell>Staff</TableHeaderCell>
              <TableHeaderCell>Actions</TableHeaderCell>
            </TableHeader>
            <TableBody>
              {logs.map((log) => (
                <TableRow key={log.id}>
                  <TableCell><span className="font-medium">{formatDate(log.log_date)}</span></TableCell>
                  <TableCell>{log.description}</TableCell>
                  <TableCell><span className="text-sm text-gray-600">{log.staff_email}</span></TableCell>
                  <TableCell>
                    <Button variant="danger" size="sm" onClick={() => handleDelete(log.id)}>
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </Card>

      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title="Add Daily Log">
        <form onSubmit={handleSubmit} className="space-y-4">
          <Input label="Date" type="date" value={formData.log_date} onChange={(e) => setFormData({ ...formData, log_date: e.target.value })} required />
          <TextArea label="Description" rows={4} value={formData.description} onChange={(e) => setFormData({ ...formData, description: e.target.value })} required />
          <div className="flex gap-3 justify-end pt-4">
            <Button type="button" variant="outline" onClick={() => setIsModalOpen(false)}>Cancel</Button>
            <Button type="submit" disabled={submitting}>{submitting ? 'Adding...' : 'Add Log'}</Button>
          </div>
        </form>
      </Modal>
    </div>
  )
}

export const Invoices = () => {
  const { orders, loading } = useOrders()

  const printInvoice = (order, showPrices) => {
    const total = calculateOrderTotal(order)
    const items = order.order_items || []
    
    const printWindow = window.open('', '', 'height=600,width=800')
    printWindow.document.write(`
      <html><head><title>Invoice INV-${order.id}</title>
      <style>
        body{font-family:Arial;padding:40px}
        .header{display:flex;justify-content:space-between;margin-bottom:30px}
        .company{font-size:24px;font-weight:bold;color:#FF6B35}
        table{width:100%;border-collapse:collapse;margin:20px 0}
        th,td{padding:12px;text-align:left;border-bottom:1px solid #ddd}
        th{background:#f5f5f5}
        .total-row{font-weight:bold;font-size:18px}
        .service-desc{color:#666;font-size:14px;margin-top:4px}
      </style>
      </head><body>
      <div class="header">
        <div class="company">AutoService Pro</div>
        <div><h2>INVOICE</h2><p>Invoice #: INV-${order.id}</p><p>Date: ${formatDate(order.created_at)}</p></div>
      </div>
      <h3>Bill To:</h3>
      <p>${order.clients.full_name}</p>
      <p>${order.clients.phone}</p>
      <p>${order.clients.email}</p>
      <h3>Vehicle:</h3>
      <p>${order.cars.make} ${order.cars.model} - ${order.cars.license_plate}</p>
      <table>
        <thead>
          <tr>
            <th>Service</th>
            <th>Qty</th>
            ${showPrices ? '<th>Unit Price</th><th>Total</th>' : ''}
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
              ${showPrices ? `
                <td>${formatCurrency(item.unit_price)}</td>
                <td>${formatCurrency(item.quantity * item.unit_price)}</td>
              ` : ''}
            </tr>
          `).join('')}
          ${showPrices ? `
            <tr class="total-row">
              <td colspan="3" style="text-align:right">TOTAL</td>
              <td>${formatCurrency(total)}</td>
            </tr>
            <tr>
              <td colspan="3" style="text-align:right"><strong>Status:</strong></td>
              <td>${order.is_paid ? 'PAID' : 'UNPAID'}</td>
            </tr>
          ` : ''}
        </tbody>
      </table>
      <p style="text-align:center;margin-top:40px;color:#666">Thank you for your business!</p>
      </body></html>
    `)
    printWindow.document.close()
    printWindow.print()
  }

  if (loading) return <Loading />

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-4xl font-display text-dark-500 mb-2">Invoices</h1>
        <p className="text-gray-600">View and print customer invoices</p>
      </div>

      <Card>
        {orders.length === 0 ? (
          <EmptyState title="No invoices yet" description="Invoices are generated from orders" />
        ) : (
          <Table>
            <TableHeader>
              <TableHeaderCell>Invoice #</TableHeaderCell>
              <TableHeaderCell>Order ID</TableHeaderCell>
              <TableHeaderCell>Client</TableHeaderCell>
              <TableHeaderCell>Amount</TableHeaderCell>
              <TableHeaderCell>Status</TableHeaderCell>
              <TableHeaderCell>Actions</TableHeaderCell>
            </TableHeader>
            <TableBody>
              {orders.map((order) => (
                <TableRow key={order.id}>
                  <TableCell><span className="font-mono font-semibold">INV-{order.id}</span></TableCell>
                  <TableCell><span className="font-mono">#{order.id}</span></TableCell>
                  <TableCell><span className="font-medium">{order.clients?.full_name}</span></TableCell>
                  <TableCell><span className="font-semibold">{formatCurrency(calculateOrderTotal(order))}</span></TableCell>
                  <TableCell><Badge variant={order.is_paid ? 'success' : 'danger'}>{order.is_paid ? 'Paid' : 'Unpaid'}</Badge></TableCell>
                  <TableCell>
                    <div className="flex gap-2">
                      <Button size="sm" variant="secondary" onClick={() => printInvoice(order, true)}>
                        <Printer className="w-4 h-4 mr-1" /> With Prices
                      </Button>
                      <Button size="sm" variant="outline" onClick={() => printInvoice(order, false)}>
                        <Printer className="w-4 h-4 mr-1" /> No Prices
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
