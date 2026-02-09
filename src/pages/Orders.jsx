import { useState, useEffect } from 'react'
import { Plus, Printer, CheckCircle, XCircle, Trash2, Archive } from 'lucide-react'
import { Card } from '../components/Card'
import { Button } from '../components/Button'
import { Input, Select } from '../components/Input'
import { Modal } from '../components/Modal'
import { Table, TableHeader, TableHeaderCell, TableBody, TableRow, TableCell, Badge } from '../components/Table'
import { Loading, EmptyState } from '../components/Loading'
import { useOrders, useClients, useCars, useServices } from '../hooks/useData'
import { formatCurrency, calculateOrderTotal, formatDate } from '../utils/helpers'
import { supabase } from '../services/supabase'

export const Orders = () => {
  const { orders, loading, refetch } = useOrders(false)
  const { clients } = useClients()
  const { cars } = useCars()
  const { services } = useServices()
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [isArchiveModalOpen, setIsArchiveModalOpen] = useState(false)
  const [clientCars, setClientCars] = useState([])
  const [formData, setFormData] = useState({
    client_id: '',
    car_id: '',
    service_id: '',
    labor_cost: 0,
  })
  const [parts, setParts] = useState([
    { name: '', quantity: 1, buy_price: 0, sell_price: 0 }
  ])
  const [submitting, setSubmitting] = useState(false)
  const [archiving, setArchiving] = useState(false)

  useEffect(() => {
    if (formData.client_id) {
      setClientCars(cars.filter(car => car.client_id === parseInt(formData.client_id)))
    } else {
      setClientCars([])
    }
  }, [formData.client_id, cars])

  const handleAddPart = () => {
    setParts([...parts, { name: '', quantity: 1, buy_price: 0, sell_price: 0 }])
  }

  const handleRemovePart = (index) => {
    if (parts.length > 1) {
      setParts(parts.filter((_, i) => i !== index))
    }
  }

  const handlePartChange = (index, field, value) => {
    const newParts = [...parts]
    newParts[index][field] = value
    setParts(newParts)
  }

  const calculateTotals = () => {
    const laborCost = parseFloat(formData.labor_cost) || 0
    const partsCost = parts.reduce((sum, part) => sum + (part.quantity * part.buy_price), 0)
    const partsSold = parts.reduce((sum, part) => sum + (part.quantity * part.sell_price), 0)
    const total = laborCost + partsSold
    const profit = total - partsCost
    
    return { laborCost, partsCost, partsSold, total, profit }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setSubmitting(true)
    try {
      const selectedService = services.find(s => s.id === parseInt(formData.service_id))
      
      const { data: order, error: orderError } = await supabase
        .from('orders')
        .insert([{ 
          client_id: formData.client_id,
          car_id: formData.car_id,
          is_paid: false,
          is_archived: false
        }])
        .select()
        .single()

      if (orderError) throw orderError

      // Create single order item with all parts combined
      const totals = calculateTotals()
      const partsDescription = parts
        .filter(p => p.name)
        .map(p => `${p.name} (${p.quantity}x)`)
        .join(', ')

      const { error: itemError } = await supabase
        .from('order_items')
        .insert([{
          order_id: order.id,
          service_name: selectedService ? selectedService.name : 'Service',
          description: partsDescription || null,
          quantity: 1,
          unit_price: totals.total,
          labor_cost: totals.laborCost,
          parts_cost: totals.partsCost
        }])

      if (itemError) throw itemError

      setIsModalOpen(false)
      setFormData({ client_id: '', car_id: '', service_id: '', labor_cost: 0 })
      setParts([{ name: '', quantity: 1, buy_price: 0, sell_price: 0 }])
      refetch()
    } catch (error) {
      alert('Error creating order: ' + error.message)
    } finally {
      setSubmitting(false)
    }
  }

  const togglePaid = async (id, isPaid) => {
    try {
      const { error } = await supabase.from('orders').update({ is_paid: isPaid }).eq('id', id)
      if (error) throw error
      refetch()
    } catch (error) {
      alert('Error updating order: ' + error.message)
    }
  }

  const archiveOldOrders = async () => {
    setArchiving(true)
    try {
      const { error } = await supabase.rpc('archive_old_orders')
      if (error) throw error
      refetch()
      setIsArchiveModalOpen(false)
      alert('Old orders archived successfully!')
    } catch (error) {
      alert('Error archiving orders: ' + error.message)
    } finally {
      setArchiving(false)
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
      </style>
      </head><body>
      <h1>Service Order #${order.id}</h1>
      <div class="info">
        <p><strong>Client:</strong> ${order.clients.full_name}</p>
        <p><strong>Phone:</strong> ${order.clients.phone}</p>
        <p><strong>Vehicle:</strong> ${order.cars.make} ${order.cars.model} (${order.cars.license_plate})</p>
        <p><strong>Date:</strong> ${formatDate(order.created_at)}</p>
      </div>
      <table>
        <thead>
          <tr>
            <th>Service</th>
            <th>Parts</th>
            <th>Labor</th>
            <th>Total</th>
          </tr>
        </thead>
        <tbody>
          ${items.map(item => `
            <tr>
              <td><strong>${item.service_name}</strong></td>
              <td>${item.description || 'N/A'}</td>
              <td>${formatCurrency(item.labor_cost)}</td>
              <td>${formatCurrency(item.unit_price)}</td>
            </tr>
          `).join('')}
          <tr class="total-row">
            <td colspan="3" style="text-align:right">TOTAL</td>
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

  const totals = calculateTotals()

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-4xl font-display text-dark-500 mb-2">Service Orders</h1>
          <p className="text-gray-600">Active orders (last 24 hours)</p>
        </div>
        <div className="flex gap-3">
          <Button 
            onClick={() => setIsArchiveModalOpen(true)} 
            variant="secondary"
            className="flex items-center gap-2"
          >
            <Archive className="w-5 h-5" />
            Archive Old
          </Button>
          <Button onClick={() => setIsModalOpen(true)} className="flex items-center gap-2">
            <Plus className="w-5 h-5" />
            New Order
          </Button>
        </div>
      </div>

      <Card>
        {orders.length === 0 ? (
          <EmptyState 
            title="No active orders" 
            description="Create your first service order" 
            action={<Button onClick={() => setIsModalOpen(true)}><Plus className="w-5 h-5 mr-2" />Create Order</Button>} 
          />
        ) : (
          <Table>
            <TableHeader>
              <TableHeaderCell>ID</TableHeaderCell>
              <TableHeaderCell>Client</TableHeaderCell>
              <TableHeaderCell>Vehicle</TableHeaderCell>
              <TableHeaderCell>Service</TableHeaderCell>
              <TableHeaderCell>Total</TableHeaderCell>
              <TableHeaderCell>Status</TableHeaderCell>
              <TableHeaderCell>Actions</TableHeaderCell>
            </TableHeader>
            <TableBody>
              {orders.map((order) => (
                <TableRow key={order.id}>
                  <TableCell>
                    <span className="font-mono font-semibold">#{order.id}</span>
                  </TableCell>
                  <TableCell>
                    <span className="font-medium">{order.clients?.full_name}</span>
                  </TableCell>
                  <TableCell>
                    <span className="text-sm text-gray-600">
                      {order.cars?.make} {order.cars?.model}
                    </span>
                  </TableCell>
                  <TableCell>
                    <div className="text-sm text-gray-600">
                      {order.order_items?.[0]?.service_name || 'N/A'}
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
                    <div className="flex gap-2">
                      <Button 
                        size="sm" 
                        variant={order.is_paid ? 'danger' : 'success'} 
                        onClick={() => togglePaid(order.id, !order.is_paid)}
                        title={order.is_paid ? 'Mark Unpaid' : 'Mark Paid'}
                      >
                        {order.is_paid ? <XCircle className="w-4 h-4" /> : <CheckCircle className="w-4 h-4" />}
                      </Button>
                      <Button size="sm" variant="secondary" onClick={() => printOrder(order)}>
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

      {/* Create Order Modal - Simplified */}
      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title="Create Order" size="md">
        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Client & Vehicle */}
          <div className="grid grid-cols-2 gap-3">
            <Select 
              label="Client" 
              value={formData.client_id} 
              onChange={(e) => setFormData({ ...formData, client_id: e.target.value, car_id: '' })} 
              required
            >
              <option value="">Select Client</option>
              {clients.map((c) => <option key={c.id} value={c.id}>{c.full_name}</option>)}
            </Select>
            <Select 
              label="Vehicle" 
              value={formData.car_id} 
              onChange={(e) => setFormData({ ...formData, car_id: e.target.value })} 
              required 
              disabled={!formData.client_id}
            >
              <option value="">Select Vehicle</option>
              {clientCars.map((c) => (
                <option key={c.id} value={c.id}>{c.make} {c.model}</option>
              ))}
            </Select>
          </div>

          {/* Service Selection */}
          <Select 
            label="Service" 
            value={formData.service_id} 
            onChange={(e) => setFormData({ ...formData, service_id: e.target.value })} 
            required
          >
            <option value="">Select Service</option>
            {services.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </Select>

          {/* Labor Cost */}
          <Input
            label="Labor Cost ($)"
            type="number"
            step="0.01"
            min="0"
            value={formData.labor_cost}
            onChange={(e) => setFormData({ ...formData, labor_cost: e.target.value })}
            placeholder="0.00"
            required
          />

          {/* Parts Section */}
          <div className="border-t pt-4">
            <div className="flex justify-between items-center mb-3">
              <h3 className="font-semibold text-dark-500">Parts</h3>
              <Button type="button" size="sm" onClick={handleAddPart}>
                <Plus className="w-4 h-4" />
              </Button>
            </div>

            <div className="space-y-3">
              {parts.map((part, index) => (
                <div key={index} className="p-3 bg-gray-50 rounded-lg border border-gray-200">
                  <div className="space-y-2">
                    {/* Part Name */}
                    <div className="flex gap-2 items-center">
                      <Input
                        placeholder="Part name"
                        value={part.name}
                        onChange={(e) => handlePartChange(index, 'name', e.target.value)}
                        className="flex-1"
                      />
                      {parts.length > 1 && (
                        <button
                          type="button"
                          onClick={() => handleRemovePart(index)}
                          className="text-red-500 hover:text-red-700 p-2"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>

                    {/* Quantity, Buy Price, Sell Price */}
                    <div className="grid grid-cols-3 gap-2">
                      <Input
                        type="number"
                        step="1"
                        min="0"
                        placeholder="Qty"
                        value={part.quantity}
                        onChange={(e) => handlePartChange(index, 'quantity', e.target.value)}
                      />
                      <Input
                        type="number"
                        step="0.01"
                        min="0"
                        placeholder="Buy $"
                        value={part.buy_price}
                        onChange={(e) => handlePartChange(index, 'buy_price', e.target.value)}
                      />
                      <Input
                        type="number"
                        step="0.01"
                        min="0"
                        placeholder="Sell $"
                        value={part.sell_price}
                        onChange={(e) => handlePartChange(index, 'sell_price', e.target.value)}
                      />
                    </div>

                    {/* Part Total */}
                    {part.name && (
                      <div className="text-xs text-gray-600">
                        Cost: {formatCurrency(part.quantity * part.buy_price)} → 
                        Sell: {formatCurrency(part.quantity * part.sell_price)} = 
                        Profit: {formatCurrency((part.quantity * part.sell_price) - (part.quantity * part.buy_price))}
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Totals Summary */}
          <div className="border-t pt-4 space-y-2">
            <div className="flex justify-between text-sm">
              <span className="text-gray-600">Labor:</span>
              <span className="font-semibold">{formatCurrency(totals.laborCost)}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-gray-600">Parts Cost:</span>
              <span className="font-semibold text-red-600">-{formatCurrency(totals.partsCost)}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-gray-600">Parts Sold:</span>
              <span className="font-semibold text-green-600">+{formatCurrency(totals.partsSold)}</span>
            </div>
            <div className="flex justify-between text-lg font-bold border-t pt-2">
              <span>Total:</span>
              <span className="text-primary-600">{formatCurrency(totals.total)}</span>
            </div>
            <div className="flex justify-between text-lg font-bold">
              <span>Profit:</span>
              <span className={totals.profit >= 0 ? 'text-green-600' : 'text-red-600'}>
                {formatCurrency(totals.profit)}
              </span>
            </div>
          </div>

          {/* Actions */}
          <div className="flex gap-3 justify-end pt-3 border-t">
            <Button type="button" variant="outline" onClick={() => setIsModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={submitting}>
              {submitting ? 'Creating...' : 'Create Order'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Archive Modal */}
      <Modal isOpen={isArchiveModalOpen} onClose={() => setIsArchiveModalOpen(false)} title="Archive Old Orders">
        <div className="space-y-4">
          <p className="text-gray-700">
            This will archive all orders older than 1 day. Archived orders can be viewed in the Archive section.
          </p>
          <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3">
            <p className="text-sm text-yellow-800">
              Orders before {formatDate(new Date(Date.now() - 24 * 60 * 60 * 1000))} will be archived.
            </p>
          </div>
          <div className="flex gap-3 justify-end pt-3">
            <Button type="button" variant="outline" onClick={() => setIsArchiveModalOpen(false)}>
              Cancel
            </Button>
            <Button variant="secondary" onClick={archiveOldOrders} disabled={archiving}>
              {archiving ? 'Archiving...' : 'Archive Orders'}
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  )
}

