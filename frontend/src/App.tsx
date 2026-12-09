import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { Layout } from './components/Layout';
import { ProtectedRoute } from './components/ProtectedRoute';
import { AdminDashboardPage } from './pages/AdminDashboardPage';
import { AgriBotPage } from './pages/AgriBotPage';
import { AuthPage } from './pages/AuthPage';
import { CropRecommendationPage } from './pages/CropRecommendationPage';
import { DashboardPage } from './pages/DashboardPage';
import { DiseaseDetectionPage } from './pages/DiseaseDetectionPage';
import { FarmManagementPage } from './pages/FarmManagementPage';
import { LandingPage } from './pages/LandingPage';
import { MandiPricesPage } from './pages/MandiPricesPage';
import { NotificationsPage } from './pages/NotificationsPage';
import { PricePredictionPage } from './pages/PricePredictionPage';
import { ProfilePage } from './pages/ProfilePage';
import { SchemesPage } from './pages/SchemesPage';
import { WeatherPage } from './pages/WeatherPage';
import { YieldPredictionPage } from './pages/YieldPredictionPage';

const withLayout = (node: React.ReactNode, requireAdmin = false) => (
  <ProtectedRoute requireAdmin={requireAdmin}>
    <Layout>{node}</Layout>
  </ProtectedRoute>
);

export function App() {
  return (
    <AuthProvider>
      <BrowserRouter basename={import.meta.env.BASE_URL}>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/auth" element={<AuthPage />} />
          <Route path="/dashboard" element={withLayout(<DashboardPage />)} />
          <Route path="/crop-recommendation" element={withLayout(<CropRecommendationPage />)} />
          <Route path="/disease-detection" element={withLayout(<DiseaseDetectionPage />)} />
          <Route path="/yield-prediction" element={withLayout(<YieldPredictionPage />)} />
          <Route path="/weather" element={withLayout(<WeatherPage />)} />
          <Route path="/mandi-prices" element={withLayout(<MandiPricesPage />)} />
          <Route path="/price-prediction" element={withLayout(<PricePredictionPage />)} />
          <Route path="/agribot" element={withLayout(<AgriBotPage />)} />
          <Route path="/farms" element={withLayout(<FarmManagementPage />)} />
          <Route path="/schemes" element={<Layout><SchemesPage /></Layout>} />
          <Route path="/notifications" element={withLayout(<NotificationsPage />)} />
          <Route path="/profile" element={withLayout(<ProfilePage />)} />
          <Route path="/admin" element={withLayout(<AdminDashboardPage />, true)} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
