import { lazy, Suspense } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { SocketProvider } from './context/SocketContext';
import Layout from './components/layout/Layout';
import LoadingSpinner from './components/common/LoadingSpinner';

// Lazy load pages
const Home = lazy(() => import('./pages/Home'));
const Photographers = lazy(() => import('./pages/Photographers'));
const PhotographerProfile = lazy(() => import('./pages/PhotographerProfile'));
const Login = lazy(() => import('./pages/auth/Login'));
const Register = lazy(() => import('./pages/auth/Register'));
const ForgotPassword = lazy(() => import('./pages/auth/ForgotPassword'));
const ResetPassword = lazy(() => import('./pages/auth/ResetPassword'));
const VerifyEmail = lazy(() => import('./pages/auth/VerifyEmail'));
const BookingPage = lazy(() => import('./pages/BookingPage'));
const PaymentPage = lazy(() => import('./pages/PaymentPage'));
const ClientDashboard = lazy(() => import('./pages/dashboard/ClientDashboard'));
const PhotographerDashboard = lazy(() => import('./pages/dashboard/PhotographerDashboard'));
const AdminDashboard = lazy(() => import('./pages/dashboard/AdminDashboard'));
const BookingDetail = lazy(() => import('./pages/BookingDetail'));
const Messages = lazy(() => import('./pages/Messages'));
const ProfileSettings = lazy(() => import('./pages/ProfileSettings'));
const PhotographerSetup = lazy(() => import('./pages/PhotographerSetup'));
const NotFound = lazy(() => import('./pages/NotFound'));

const PrivateRoute = ({ children, roles }) => {
  const { isAuthenticated, user, loading } = useAuth();
  if (loading) return <LoadingSpinner fullScreen />;
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  if (roles && !roles.includes(user?.role)) return <Navigate to="/" replace />;
  return children;
};

const PublicRoute = ({ children }) => {
  const { isAuthenticated, loading } = useAuth();
  if (loading) return <LoadingSpinner fullScreen />;
  if (isAuthenticated) return <Navigate to="/" replace />;
  return children;
};

const AppRoutes = () => (
  <Suspense fallback={<LoadingSpinner fullScreen />}>
    <Routes>
      <Route path="/" element={<Layout />}>
        <Route index element={<Home />} />
        <Route path="photographers" element={<Photographers />} />
        <Route path="photographers/:id" element={<PhotographerProfile />} />

        {/* Auth routes */}
        <Route path="login" element={<PublicRoute><Login /></PublicRoute>} />
        <Route path="register" element={<PublicRoute><Register /></PublicRoute>} />
        <Route path="forgot-password" element={<PublicRoute><ForgotPassword /></PublicRoute>} />
        <Route path="reset-password/:token" element={<PublicRoute><ResetPassword /></PublicRoute>} />
        <Route path="verify-email/:token" element={<VerifyEmail />} />

        {/* Protected routes */}
        <Route path="book/:photographerId" element={<PrivateRoute roles={['client']}><BookingPage /></PrivateRoute>} />
        <Route path="payment/:bookingId" element={<PrivateRoute roles={['client']}><PaymentPage /></PrivateRoute>} />
        <Route path="bookings/:id" element={<PrivateRoute><BookingDetail /></PrivateRoute>} />
        <Route path="messages" element={<PrivateRoute><Messages /></PrivateRoute>} />
        <Route path="messages/:conversationId" element={<PrivateRoute><Messages /></PrivateRoute>} />
        <Route path="settings" element={<PrivateRoute><ProfileSettings /></PrivateRoute>} />

        {/* Client dashboard */}
        <Route path="dashboard" element={<PrivateRoute roles={['client']}><ClientDashboard /></PrivateRoute>} />

        {/* Photographer dashboard */}
        <Route path="photographer" element={<PrivateRoute roles={['photographer']}><PhotographerDashboard /></PrivateRoute>} />
        <Route path="photographer/setup" element={<PrivateRoute roles={['photographer']}><PhotographerSetup /></PrivateRoute>} />

        {/* Admin dashboard */}
        <Route path="admin" element={<PrivateRoute roles={['admin']}><AdminDashboard /></PrivateRoute>} />

        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  </Suspense>
);

const App = () => (
  <AuthProvider>
    <SocketProvider>
      <AppRoutes />
    </SocketProvider>
  </AuthProvider>
);

export default App;
