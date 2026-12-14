import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AuthProvider } from './context/AuthContext';
import { AppLayout } from './components/layout/AppLayout';

import { AuthPage } from './pages/AuthPage';
import { DashboardPage } from './pages/DashboardPage';
import { ProductCatalogPage } from './pages/ProductCatalogPage';
import { ProductFormPage } from './pages/ProductFormPage';
import { VariantStockPage } from './pages/VariantStockPage';
import { InventoryLedgerPage } from './pages/InventoryLedgerPage';
import { OrderInboxPage } from './pages/OrderInboxPage';
import { CreateOrderPage } from './pages/CreateOrderPage';
import { OrderDetailPage } from './pages/OrderDetailPage';
import { PackingQueuePage } from './pages/PackingQueuePage';
import { ShippingManagementPage } from './pages/ShippingManagementPage';
import { CustomerDirectoryPage } from './pages/CustomerDirectoryPage';
import { CustomerProfilePage } from './pages/CustomerProfilePage';
import { PaymentTrackingPage } from './pages/PaymentTrackingPage';
import { ReturnsExchangesPage } from './pages/ReturnsExchangesPage';
import { RefundManagementPage } from './pages/RefundManagementPage';
import { AnalyticsPage } from './pages/AnalyticsPage';
import { TeamPermissionsPage } from './pages/TeamPermissionsPage';
import { SettingsPage } from './pages/SettingsPage';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      retry: 1,
    },
  },
});

export const App: React.FC = () => {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            {/* Public Auth */}
            <Route path="/login" element={<AuthPage />} />
            <Route path="/register" element={<AuthPage />} />

            {/* Protected App Routes */}
            <Route element={<AppLayout />}>
              <Route path="/" element={<Navigate to="/dashboard" replace />} />
              <Route path="/dashboard" element={<DashboardPage />} />
              
              {/* Products & Variants */}
              <Route path="/products" element={<ProductCatalogPage />} />
              <Route path="/products/new" element={<ProductFormPage />} />
              <Route path="/products/:id" element={<ProductFormPage />} />
              <Route path="/inventory/variants" element={<VariantStockPage />} />
              <Route path="/inventory/ledger" element={<InventoryLedgerPage />} />

              {/* Orders & Fulfillment */}
              <Route path="/orders" element={<OrderInboxPage />} />
              <Route path="/orders/new" element={<CreateOrderPage />} />
              <Route path="/orders/:id" element={<OrderDetailPage />} />
              <Route path="/packing" element={<PackingQueuePage />} />
              <Route path="/shipping" element={<ShippingManagementPage />} />

              {/* Customers & CRM */}
              <Route path="/customers" element={<CustomerDirectoryPage />} />
              <Route path="/customers/:id" element={<CustomerProfilePage />} />

              {/* Financials, Returns & Refunds */}
              <Route path="/payments" element={<PaymentTrackingPage />} />
              <Route path="/returns" element={<ReturnsExchangesPage />} />
              <Route path="/refunds" element={<RefundManagementPage />} />

              {/* Insights & Settings */}
              <Route path="/analytics" element={<AnalyticsPage />} />
              <Route path="/team" element={<TeamPermissionsPage />} />
              <Route path="/settings" element={<SettingsPage />} />
            </Route>

            {/* Fallback */}
            <Route path="*" element={<Navigate to="/dashboard" replace />} />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </QueryClientProvider>
  );
};
