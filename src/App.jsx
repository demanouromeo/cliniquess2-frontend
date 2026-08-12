import { Routes, Route } from 'react-router-dom'
import Layout from './components/Layout'
import ProtectedRoute from './components/ProtectedRoute'
import LoginPage from './pages/LoginPage'
import ForgotPasswordPage from './pages/auth/ForgotPasswordPage'
import ResetPasswordPage from './pages/auth/ResetPasswordPage'
import DashboardPage from './pages/DashboardPage'
import PatientsPage from './pages/patients/PatientsPage'
import PatientDetailPage from './pages/patients/PatientDetailPage'
import AppointmentsPage from './pages/appointments/AppointmentsPage'
import ConsultationsPage from './pages/consultations/ConsultationsPage'
import ServicesPage from './pages/services/ServicesPage'
import WardsPage from './pages/wards/WardsPage'
import AdmissionsPage from './pages/admissions/AdmissionsPage'
import AdmissionDetailPage from './pages/admissions/AdmissionDetailPage'
import LabOrdersPage from './pages/laboratory/LabOrdersPage'
import LabOrderDetailPage from './pages/laboratory/LabOrderDetailPage'
import LabTestsPage from './pages/laboratory/LabTestsPage'
import ImagingOrdersPage from './pages/imaging/ImagingOrdersPage'
import ImagingOrderDetailPage from './pages/imaging/ImagingOrderDetailPage'
import ImagingExamsPage from './pages/imaging/ImagingExamsPage'
import MedicationsPage from './pages/pharmacy/MedicationsPage'
import PrescriptionsPage from './pages/prescriptions/PrescriptionsPage'
import PrescriptionDetailPage from './pages/prescriptions/PrescriptionDetailPage'
import AntenatalVisitsPage from './pages/maternity/AntenatalVisitsPage'
import DeliveriesPage from './pages/maternity/DeliveriesPage'
import DeliveryDetailPage from './pages/maternity/DeliveryDetailPage'
import InvoicesPage from './pages/billing/InvoicesPage'
import InvoiceDetailPage from './pages/billing/InvoiceDetailPage'
import ReportsPage from './pages/reports/ReportsPage'
import UsersPage from './pages/users/UsersPage'
import ProfilePage from './pages/profile/ProfilePage'

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/forgot-password" element={<ForgotPasswordPage />} />
      <Route path="/reset-password" element={<ResetPasswordPage />} />

      <Route element={<ProtectedRoute />}>
        <Route element={<Layout />}>
          <Route path="/" element={<DashboardPage />} />

          <Route element={<ProtectedRoute permission="patients.view" />}>
            <Route path="/patients" element={<PatientsPage />} />
            <Route path="/patients/:id" element={<PatientDetailPage />} />
          </Route>

          <Route element={<ProtectedRoute permission="appointments.view" />}>
            <Route path="/appointments" element={<AppointmentsPage />} />
          </Route>

          <Route element={<ProtectedRoute permission="consultations.view" />}>
            <Route path="/consultations" element={<ConsultationsPage />} />
          </Route>

          <Route path="/services" element={<ServicesPage />} />
          <Route path="/wards" element={<WardsPage />} />
          <Route path="/profile" element={<ProfilePage />} />

          <Route element={<ProtectedRoute permission="admissions.view" />}>
            <Route path="/admissions" element={<AdmissionsPage />} />
            <Route path="/admissions/:id" element={<AdmissionDetailPage />} />
          </Route>

          <Route element={<ProtectedRoute permission="maternity.view" />}>
            <Route path="/maternity/antenatal" element={<AntenatalVisitsPage />} />
            <Route path="/maternity/deliveries" element={<DeliveriesPage />} />
            <Route path="/maternity/deliveries/:id" element={<DeliveryDetailPage />} />
          </Route>

          <Route element={<ProtectedRoute permission="laboratory.view" />}>
            <Route path="/laboratory" element={<LabOrdersPage />} />
            <Route path="/laboratory/tests" element={<LabTestsPage />} />
            <Route path="/laboratory/:id" element={<LabOrderDetailPage />} />
          </Route>

          <Route element={<ProtectedRoute permission="imaging.view" />}>
            <Route path="/imaging" element={<ImagingOrdersPage />} />
            <Route path="/imaging/exams" element={<ImagingExamsPage />} />
            <Route path="/imaging/:id" element={<ImagingOrderDetailPage />} />
          </Route>

          <Route element={<ProtectedRoute permission="pharmacy.view" />}>
            <Route path="/pharmacy" element={<MedicationsPage />} />
          </Route>

          <Route element={<ProtectedRoute permission="prescriptions.view" />}>
            <Route path="/prescriptions" element={<PrescriptionsPage />} />
            <Route path="/prescriptions/:id" element={<PrescriptionDetailPage />} />
          </Route>

          <Route element={<ProtectedRoute permission="invoices.view" />}>
            <Route path="/billing" element={<InvoicesPage />} />
            <Route path="/billing/:id" element={<InvoiceDetailPage />} />
          </Route>

          <Route element={<ProtectedRoute permission="reports.view" />}>
            <Route path="/reports" element={<ReportsPage />} />
          </Route>

          <Route element={<ProtectedRoute permission="users.manage" />}>
            <Route path="/users" element={<UsersPage />} />
          </Route>
        </Route>
      </Route>
    </Routes>
  )
}
