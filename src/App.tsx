import { Routes, Route, Navigate } from "react-router-dom";
import { ProtectedRoute } from "./components/layout/ProtectedRoute";
import { AppLayout } from "./components/layout/AppLayout";
import { Login } from "./pages/Login";
import { Dashboard } from "./pages/Dashboard";
import { VehiclesPage } from "./pages/vehicles/VehiclesPage";
import { DriversPage } from "./pages/drivers/DriversPage";
import { RentalsPage } from "./pages/rentals/RentalsPage";
import { CollectionsPage } from "./pages/collections/CollectionsPage";
import { IncomePage } from "./pages/finance/IncomePage";
import { ExpensesPage } from "./pages/finance/ExpensesPage";
import { MaintenancePage } from "./pages/maintenance/MaintenancePage";
import { GaragesPage } from "./pages/garage/GaragesPage";
import { LoansPage } from "./pages/loans/LoansPage";
import { ReportsPage } from "./pages/reports/ReportsPage";
import { NotificationsPage } from "./pages/NotificationsPage";
import { SettingsPage } from "./pages/SettingsPage";

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route element={<ProtectedRoute />}>
        <Route element={<AppLayout />}>
          <Route path="/" element={<Dashboard />} />

          <Route path="/vehicles" element={<VehiclesPage />} />
          <Route path="/vehicles/new" element={<VehiclesPage openCreate />} />

          <Route path="/drivers" element={<DriversPage />} />
          <Route path="/drivers/new" element={<DriversPage openCreate />} />

          <Route path="/rentals" element={<RentalsPage />} />
          <Route path="/rentals/history" element={<RentalsPage history />} />

          <Route path="/collections" element={<CollectionsPage />} />
          <Route path="/income" element={<IncomePage />} />
          <Route path="/expenses" element={<ExpensesPage />} />
          <Route path="/maintenance" element={<MaintenancePage />} />
          <Route path="/garages" element={<GaragesPage />} />
          <Route path="/loans" element={<LoansPage />} />
          <Route path="/reports" element={<ReportsPage />} />
          <Route path="/notifications" element={<NotificationsPage />} />
          <Route path="/settings" element={<SettingsPage />} />
        </Route>
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
