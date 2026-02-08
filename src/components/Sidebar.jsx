import { NavLink } from 'react-router-dom'
import { 
  LayoutDashboard, 
  Users, 
  Car,
  Wrench,
  FileText, 
  Archive,
  ClipboardList, 
  Receipt,
  LogOut 
} from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { Button } from './Button'

const navigation = [
  { name: 'Dashboard', to: '/', icon: LayoutDashboard },
  { name: 'Clients', to: '/clients', icon: Users },
  { name: 'Vehicles', to: '/vehicles', icon: Car },
  { name: 'Services', to: '/services', icon: Wrench },
  { name: 'Orders', to: '/orders', icon: FileText },
  { name: 'Archive', to: '/archive', icon: Archive },
  { name: 'Daily Logs', to: '/logs', icon: ClipboardList },
  { name: 'Invoices', to: '/invoices', icon: Receipt },
]

export const Sidebar = () => {
  const { user, signOut } = useAuth()

  const handleLogout = async () => {
    try {
      await signOut()
    } catch (error) {
      console.error('Error signing out:', error)
    }
  }

  return (
    <aside className="w-72 bg-gradient-to-b from-dark-500 to-dark-600 text-white min-h-screen flex flex-col shadow-hard">
      <div className="p-6 border-b border-white/10">
        <h1 className="text-3xl font-display tracking-wide text-primary-400">
          AUTOSERVICE
        </h1>
        <p className="text-xs text-gray-400 mt-1">Service Management Pro</p>
      </div>

      <nav className="flex-1 px-4 py-6 space-y-2">
        {navigation.map((item) => (
          <NavLink
            key={item.name}
            to={item.to}
            className={({ isActive }) =>
              `flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200 ${
                isActive
                  ? 'bg-primary-400 text-white shadow-lg'
                  : 'text-gray-300 hover:bg-white/5 hover:text-white'
              }`
            }
          >
            <item.icon className="w-5 h-5" />
            <span className="font-medium">{item.name}</span>
          </NavLink>
        ))}
      </nav>

      <div className="p-4 border-t border-white/10">
        <div className="bg-white/5 rounded-lg p-4 mb-3">
          <p className="text-xs text-gray-400 mb-1">Logged in as</p>
          <p className="text-sm font-medium truncate">{user?.email}</p>
        </div>
        <Button
          variant="danger"
          size="sm"
          className="w-full flex items-center justify-center gap-2"
          onClick={handleLogout}
        >
          <LogOut className="w-4 h-4" />
          Logout
        </Button>
      </div>
    </aside>
  )
}
