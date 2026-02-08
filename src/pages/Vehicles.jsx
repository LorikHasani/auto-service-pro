// Vehicles.jsx
import { useState } from 'react'
import { Plus, Trash2 } from 'lucide-react'
import { Card } from '../components/Card'
import { Button } from '../components/Button'
import { Input, Select } from '../components/Input'
import { Modal } from '../components/Modal'
import { Table, TableHeader, TableHeaderCell, TableBody, TableRow, TableCell } from '../components/Table'
import { Loading, EmptyState } from '../components/Loading'
import { useCars, useClients } from '../hooks/useData'
import { supabase } from '../services/supabase'

export const Vehicles = () => {
  const { cars, loading, refetch } = useCars()
  const { clients } = useClients()
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [formData, setFormData] = useState({
    client_id: '',
    make: '',
    model: '',
    year: new Date().getFullYear(),
    color: '',
    license_plate: '',
    vin: '',
  })
  const [submitting, setSubmitting] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    setSubmitting(true)
    try {
      const { error } = await supabase.from('cars').insert([formData])
      if (error) throw error
      setIsModalOpen(false)
      setFormData({ client_id: '', make: '', model: '', year: new Date().getFullYear(), color: '', license_plate: '', vin: '' })
      refetch()
    } catch (error) {
      alert('Error adding vehicle: ' + error.message)
    } finally {
      setSubmitting(false)
    }
  }

  const handleDelete = async (id) => {
    if (!confirm('Delete this vehicle?')) return
    try {
      const { error } = await supabase.from('cars').delete().eq('id', id)
      if (error) throw error
      refetch()
    } catch (error) {
      alert('Error deleting vehicle: ' + error.message)
    }
  }

  if (loading) return <Loading />

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-4xl font-display text-dark-500 mb-2">Vehicles</h1>
          <p className="text-gray-600">Manage customer vehicles</p>
        </div>
        <Button onClick={() => setIsModalOpen(true)} className="flex items-center gap-2">
          <Plus className="w-5 h-5" />
          Add Vehicle
        </Button>
      </div>

      <Card>
        {cars.length === 0 ? (
          <EmptyState
            title="No vehicles yet"
            description="Add your first vehicle to get started"
            action={
              <Button onClick={() => setIsModalOpen(true)}>
                <Plus className="w-5 h-5 mr-2" />
                Add First Vehicle
              </Button>
            }
          />
        ) : (
          <Table>
            <TableHeader>
              <TableHeaderCell>Client</TableHeaderCell>
              <TableHeaderCell>Make</TableHeaderCell>
              <TableHeaderCell>Model</TableHeaderCell>
              <TableHeaderCell>Year</TableHeaderCell>
              <TableHeaderCell>License Plate</TableHeaderCell>
              <TableHeaderCell>VIN</TableHeaderCell>
              <TableHeaderCell>Actions</TableHeaderCell>
            </TableHeader>
            <TableBody>
              {cars.map((car) => (
                <TableRow key={car.id}>
                  <TableCell><span className="font-medium">{car.clients?.full_name}</span></TableCell>
                  <TableCell>{car.make}</TableCell>
                  <TableCell>{car.model}</TableCell>
                  <TableCell>{car.year}</TableCell>
                  <TableCell><span className="font-mono">{car.license_plate}</span></TableCell>
                  <TableCell><span className="text-gray-600 text-sm">{car.vin || 'N/A'}</span></TableCell>
                  <TableCell>
                    <Button variant="danger" size="sm" onClick={() => handleDelete(car.id)}>
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </Card>

      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title="Add New Vehicle">
        <form onSubmit={handleSubmit} className="space-y-4">
          <Select label="Client" value={formData.client_id} onChange={(e) => setFormData({ ...formData, client_id: e.target.value })} required>
            <option value="">Select Client</option>
            {clients.map((client) => (
              <option key={client.id} value={client.id}>{client.full_name}</option>
            ))}
          </Select>
          <Input label="Make" value={formData.make} onChange={(e) => setFormData({ ...formData, make: e.target.value })} required />
          <Input label="Model" value={formData.model} onChange={(e) => setFormData({ ...formData, model: e.target.value })} required />
          <Input label="Year" type="number" value={formData.year} onChange={(e) => setFormData({ ...formData, year: e.target.value })} required />
          <Input label="Color" value={formData.color} onChange={(e) => setFormData({ ...formData, color: e.target.value })} />
          <Input label="License Plate" value={formData.license_plate} onChange={(e) => setFormData({ ...formData, license_plate: e.target.value })} required />
          <Input label="VIN" value={formData.vin} onChange={(e) => setFormData({ ...formData, vin: e.target.value })} />
          <div className="flex gap-3 justify-end pt-4">
            <Button type="button" variant="outline" onClick={() => setIsModalOpen(false)}>Cancel</Button>
            <Button type="submit" disabled={submitting}>{submitting ? 'Adding...' : 'Add Vehicle'}</Button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
