import { useState } from 'react'
import { Plus, Trash2, Edit2 } from 'lucide-react'
import { Card } from '../components/Card'
import { Button } from '../components/Button'
import { Input, TextArea } from '../components/Input'
import { Modal } from '../components/Modal'
import { Table, TableHeader, TableHeaderCell, TableBody, TableRow, TableCell } from '../components/Table'
import { Loading, EmptyState } from '../components/Loading'
import { useServices } from '../hooks/useData'
import { formatCurrency } from '../utils/helpers'
import { supabase } from '../services/supabase'

export const Services = () => {
  const { services, loading, refetch } = useServices()
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [editingService, setEditingService] = useState(null)
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    default_price: 0,
  })
  const [submitting, setSubmitting] = useState(false)

  const handleOpenModal = (service = null) => {
    if (service) {
      setEditingService(service)
      setFormData({
        name: service.name,
        description: service.description || '',
        default_price: service.default_price || 0,
      })
    } else {
      setEditingService(null)
      setFormData({ name: '', description: '', default_price: 0 })
    }
    setIsModalOpen(true)
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setSubmitting(true)
    try {
      if (editingService) {
        // Update existing service
        const { error } = await supabase
          .from('services')
          .update(formData)
          .eq('id', editingService.id)
        if (error) throw error
      } else {
        // Create new service
        const { error } = await supabase.from('services').insert([formData])
        if (error) throw error
      }

      setIsModalOpen(false)
      setFormData({ name: '', description: '', default_price: 0 })
      setEditingService(null)
      refetch()
    } catch (error) {
      alert('Error saving service: ' + error.message)
    } finally {
      setSubmitting(false)
    }
  }

  const handleDelete = async (id) => {
    if (!confirm('Delete this service from the catalog?')) return
    try {
      const { error } = await supabase.from('services').delete().eq('id', id)
      if (error) throw error
      refetch()
    } catch (error) {
      alert('Error deleting service: ' + error.message)
    }
  }

  if (loading) return <Loading />

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-4xl font-display text-dark-500 mb-2">Services Catalog</h1>
          <p className="text-gray-600">Manage your service offerings and default prices</p>
        </div>
        <Button onClick={() => handleOpenModal()} className="flex items-center gap-2">
          <Plus className="w-5 h-5" />
          Add Service
        </Button>
      </div>

      <Card>
        {services.length === 0 ? (
          <EmptyState
            title="No services yet"
            description="Add services to your catalog to speed up order creation"
            action={
              <Button onClick={() => handleOpenModal()}>
                <Plus className="w-5 h-5 mr-2" />
                Add First Service
              </Button>
            }
          />
        ) : (
          <Table>
            <TableHeader>
              <TableHeaderCell>Service Name</TableHeaderCell>
              <TableHeaderCell>Description</TableHeaderCell>
              <TableHeaderCell>Default Price</TableHeaderCell>
              <TableHeaderCell>Actions</TableHeaderCell>
            </TableHeader>
            <TableBody>
              {services.map((service) => (
                <TableRow key={service.id}>
                  <TableCell>
                    <span className="font-medium text-dark-500">{service.name}</span>
                  </TableCell>
                  <TableCell>
                    <span className="text-gray-600 text-sm">
                      {service.description || 'No description'}
                    </span>
                  </TableCell>
                  <TableCell>
                    <span className="font-semibold">{formatCurrency(service.default_price)}</span>
                  </TableCell>
                  <TableCell>
                    <div className="flex gap-2">
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() => handleOpenModal(service)}
                      >
                        <Edit2 className="w-4 h-4" />
                      </Button>
                      <Button
                        size="sm"
                        variant="danger"
                        onClick={() => handleDelete(service.id)}
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </Card>

      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={editingService ? 'Edit Service' : 'Add New Service'}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <Input
            label="Service Name"
            value={formData.name}
            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
            placeholder="e.g., Oil Change"
            required
          />
          <TextArea
            label="Description"
            value={formData.description}
            onChange={(e) => setFormData({ ...formData, description: e.target.value })}
            placeholder="Additional details about this service..."
            rows={3}
          />
          <Input
            label="Default Price ($)"
            type="number"
            step="0.01"
            min="0"
            value={formData.default_price}
            onChange={(e) => setFormData({ ...formData, default_price: parseFloat(e.target.value) })}
            required
          />
          <div className="flex gap-3 justify-end pt-4">
            <Button type="button" variant="outline" onClick={() => setIsModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={submitting}>
              {submitting ? 'Saving...' : editingService ? 'Update Service' : 'Add Service'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
