import { useState } from 'react'
import { Plus, Trash2, Edit2 } from 'lucide-react'
import { Card } from '../components/Card'
import { Button } from '../components/Button'
import { Input } from '../components/Input'
import { Modal } from '../components/Modal'
import { Table, TableHeader, TableHeaderCell, TableBody, TableRow, TableCell } from '../components/Table'
import { Loading, EmptyState } from '../components/Loading'
import { useServices } from '../hooks/useData'
import { supabase } from '../services/supabase'

export const Services = () => {
  const { services, loading, refetch } = useServices()
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [editingService, setEditingService] = useState(null)
  const [formData, setFormData] = useState({
    name: '',
  })
  const [submitting, setSubmitting] = useState(false)

  const handleOpenModal = (service = null) => {
    if (service) {
      setEditingService(service)
      setFormData({
        name: service.name,
      })
    } else {
      setEditingService(null)
      setFormData({ name: '' })
    }
    setIsModalOpen(true)
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setSubmitting(true)
    try {
      const dataToSave = {
        name: formData.name,
        description: '',
        default_price: 0
      }

      if (editingService) {
        const { error } = await supabase
          .from('services')
          .update(dataToSave)
          .eq('id', editingService.id)
        if (error) throw error
      } else {
        const { error } = await supabase.from('services').insert([dataToSave])
        if (error) throw error
      }

      setIsModalOpen(false)
      setFormData({ name: '' })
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
          <p className="text-gray-600">Manage your service names for quick order creation</p>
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
            description="Add service names to speed up order creation"
            action={
              <Button onClick={() => handleOpenModal()}>
                <Plus className="w-5 h-5 mr-2" />
                Add First Service
              </Button>
            }
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {services.map((service) => (
              <div 
                key={service.id} 
                className="p-4 bg-gray-50 rounded-lg border-2 border-gray-200 hover:border-primary-400 transition-all group"
              >
                <div className="flex items-center justify-between">
                  <span className="font-medium text-dark-500">{service.name}</span>
                  <div className="flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button
                      onClick={() => handleOpenModal(service)}
                      className="p-1 hover:bg-gray-200 rounded"
                    >
                      <Edit2 className="w-4 h-4 text-gray-600" />
                    </button>
                    <button
                      onClick={() => handleDelete(service.id)}
                      className="p-1 hover:bg-red-100 rounded"
                    >
                      <Trash2 className="w-4 h-4 text-red-600" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>

      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={editingService ? 'Edit Service' : 'Add New Service'}
        size="sm"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <Input
            label="Service Name"
            value={formData.name}
            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
            placeholder="e.g., Oil Change"
            required
            autoFocus
          />
          <div className="flex gap-3 justify-end pt-4">
            <Button type="button" variant="outline" onClick={() => setIsModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={submitting}>
              {submitting ? 'Saving...' : editingService ? 'Update' : 'Add'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
