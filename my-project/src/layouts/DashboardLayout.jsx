import Navbar from '../components/Navbar'
import { HabitsProvider } from '../context/HabitsProvider'
import './DashboardLayout.css'

function DashboardLayout({ children }) {
  return (
    <HabitsProvider>
      <div className="dashboard-layout">
        <Navbar />
        <main className="dashboard-main">{children}</main>
      </div>
    </HabitsProvider>
  )
}

export default DashboardLayout
