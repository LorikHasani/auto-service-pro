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
  })
  const [orderItems, setOrderItems] = useState([
    { service_id: '', service_name: '', quantity: 1, unit_price: 0, labor_cost: 0, parts_cost: 0 }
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

  const handleAddItem = () => {
    setOrderItems([...orderItems, { 
      service_id: '', 
      service_name: '', 
      quantity: 1, 
      unit_price: 0, 
      labor_cost: 0, 
      parts_cost: 0 
    }])
  }

  const handleRemoveItem = (index) => {
    if (orderItems.length > 1) {
      setOrderItems(orderItems.filter((_, i) => i !== index))
    }
  }

  const handleItemChange = (index, field, value) => {
    const newItems = [...orderItems]
    newItems[index][field] = value
    setOrderItems(newItems)
  }

  const handleServiceSelect = (index, serviceId) => {
    const service = services.find(s => s.id === parseInt(serviceId))
    if (service) {
      handleItemChange(index, 'service_id', serviceId)
      handleItemChange(index, 'service_name', service.name)
      handleItemChange(index, 'unit_price', service.default_price || 0)
    } else {
      handleItemChange(index, 'service_id', '')
      handleItemChange(index, 'service_name', '')
      handleItemChange(index, 'unit_price', 0)
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setSubmitting(true)
    try {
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

      const itemsToInsert = orderItems.map(item => ({
        order_id: order.id,
        service_name: item.service_name,
        quantity: parseFloat(item.quantity),
        unit_price: parseFloat(item.unit_price),
        labor_cost: parseFloat(item.labor_cost),
        parts_cost: parseFloat(item.parts_cost)
      }))

      const { error: itemsError } = await supabase
        .from('order_items')
        .insert(itemsToInsert)

      if (itemsError) throw itemsError

      setIsModalOpen(false)
      setFormData({ client_id: '', car_id: '' })
      setOrderItems([{ service_id: '', service_name: '', quantity: 1, unit_price: 0, labor_cost: 0, parts_cost: 0 }])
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
            <th>Qty</th>
            <th>Price</th>
            <th>Total</th>
          </tr>
        </thead>
        <tbody>
          ${items.map(item => `
            <tr>
              <td><strong>${item.service_name}</strong></td>
              <td>${item.quantity}</td>
              <td>${formatCurrency(item.unit_price)}</td>
              <td>${formatCurrency(item.quantity * item.unit_price)}</td>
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
              <TableHeaderCell>Services</TableHeaderCell>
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
                      {order.order_items?.map((item, idx) => (
                        <div key={idx}>• {item.service_name}</div>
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

      {/* Create Order Modal - Minimalist Design */}
      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title="Create Order" size="md">
        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Client & Vehicle Selection */}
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

          {/* Services Section */}
          <div className="border-t pt-4">
            <div className="flex justify-between items-center mb-3">
              <h3 className="font-semibold text-dark-500">Services</h3>
              <Button type="button" size="sm" onClick={handleAddItem}>
                <Plus className="w-4 h-4" />
              </Button>
            </div>

            <div className="space-y-3">
              {orderItems.map((item, index) => (
                <div key={index} className="p-3 bg-gray-50 rounded-lg border border-gray-200">
                  <div className="grid grid-cols-12 gap-2 items-start">
                    {/* Service Dropdown */}
                    <div className="col-span-5">
                      <Select
                        value={item.service_id}
                        onChange={(e) => handleServiceSelect(index, e.target.value)}
                      >
                        <option value="">Select Service</option>
                        {services.map(s => (
                          <option key={s.id} value={s.id}>{s.name}</option>
                        ))}
                      </Select>
                    </div>

                    {/* Quantity */}
                    <div className="col-span-2">
                      <Input
                        type="number"
                        step="0.01"
                        min="0"
                        value={item.quantity}
                        onChange={(e) => handleItemChange(index, 'quantity', e.target.value)}
                        placeholder="Qty"
                        required
                      />
                    </div>

                    {/* Price */}
                    <div className="col-span-2">
                      <Input
                        type="number"
                        step="0.01"
                        min="0"
                        value={item.unit_price}
                        onChange={(e) => handleItemChange(index, 'unit_price', e.target.value)}
                        placeholder="Price"
                        required
                      />
                    </div>

                    {/* Total */}
                    <div className="col-span-2 flex items-center">
                      <span className="text-sm font-semibold text-dark-500">
                        {formatCurrency(item.quantity * item.unit_price)}
                      </span>
                    </div>

                    {/* Delete */}
                    <div className="col-span-1 flex items-center">
                      {orderItems.length > 1 && (
                        <button
                          type="button"
                          onClick={() => handleRemoveItem(index)}
                          className="text-red-500 hover:text-red-700 p-1"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>

                    {/* Labor & Parts - Collapsed row */}
                    <div className="col-span-12 grid grid-cols-2 gap-2 mt-2">
                      <Input
                        type="number"
                        step="0.01"
                        min="0"
                        value={item.labor_cost}
                        onChange={(e) => handleItemChange(index, 'labor_cost', e.target.value)}
                        placeholder="Labor cost"
                      />
                      <Input
                        type="number"
                        step="0.01"
                        min="0"
                        value={item.parts_cost}
                        onChange={(e) => handleItemChange(index, 'parts_cost', e.target.value)}
                        placeholder="Parts cost"
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Order Total */}
            <div className="mt-4 p-3 bg-primary-50 rounded-lg flex justify-between items-center">
              <span className="font-semibold text-dark-500">Order Total</span>
              <span className="text-xl font-bold text-primary-600">
                {formatCurrency(orderItems.reduce((sum, item) => sum + (item.quantity * item.unit_price), 0))}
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

