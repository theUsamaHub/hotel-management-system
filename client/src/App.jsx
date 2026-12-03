import { Navigate, Route, Routes } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider, useAuth } from './context/AuthContext.jsx';
import Layout from './components/Layout.jsx';
import { ProtectedRoute } from './components/Common.jsx';
import RoleRoute from './routes/RoleRoute.jsx';
import Home from './pages/Home.jsx';
import Rooms from './pages/Rooms.jsx';
import RoomDetails from './pages/RoomDetails.jsx';
import Services from './pages/Services.jsx';
import ServiceDetails from './pages/ServiceDetails.jsx';
import About from './pages/About.jsx';
import Pricing from './pages/Pricing.jsx';
import Team from './pages/Team.jsx';
import TeamDetails from './pages/TeamDetails.jsx';
import Testimonials from './pages/Testimonials.jsx';
import News from './pages/News.jsx';
import NewsDetails from './pages/NewsDetails.jsx';
import FAQ from './pages/FAQ.jsx';
import Gallery from './pages/Gallery.jsx';
import Policy from './pages/Policy.jsx';
import Contact from './pages/Contact.jsx';
import Login from './pages/Login.jsx';
import Register from './pages/Register.jsx';
import ForgotPassword from './pages/ForgotPassword.jsx';
import ResetPassword from './pages/ResetPassword.jsx';
import VerifyEmail from './pages/VerifyEmail.jsx';
import NotFound from './pages/NotFound.jsx';
import AdminLayout from './layouts/AdminLayout.jsx';
import UserLayout from './layouts/UserLayout.jsx';
import AdminDashboard from './pages/admin/AdminDashboard.jsx';
import ManageCategories from './pages/admin/ManageCategories.jsx';
import ManageUsers from './pages/admin/ManageUsers.jsx';
import ManageMedia from './pages/admin/ManageMedia.jsx';
import HotelManagement from './pages/admin/HotelManagement.jsx';
import ActivityLog from './pages/admin/ActivityLog.jsx';
import ManageWebsite from './pages/admin/ManageWebsite.jsx';
import UserDashboard from './pages/user/UserDashboard.jsx';
import BrowseCategories from './pages/user/BrowseCategories.jsx';
import BrowseMedia from './pages/user/BrowseMedia.jsx';
import Profile from './pages/user/Profile.jsx';
import HmsOperations from './pages/hms/HmsOperations.jsx';

function RoleHome() {
  const { user } = useAuth();
  return <Navigate to={user?.role === 'admin' ? '/admin/dashboard' : '/user/dashboard'} replace />;
}

const staffRoles = ['admin', 'manager', 'receptionist', 'housekeeping', 'maintenance'];
const workspaceRoles = [...staffRoles, 'user'];

export default function App() {
  return (
    <AuthProvider>
      <Toaster position="top-right" />
      <Layout>
        <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/rooms" element={<Rooms />} />
        <Route path="/rooms/:id" element={<RoomDetails />} />
        <Route path="/services" element={<Services />} />
        <Route path="/services/:id" element={<ServiceDetails />} />
        <Route path="/about" element={<About />} />
        <Route path="/pricing" element={<Pricing />} />
        <Route path="/team" element={<Team />} />
        <Route path="/team/:id" element={<TeamDetails />} />
        <Route path="/testimonials" element={<Testimonials />} />
        <Route path="/news" element={<News />} />
        <Route path="/news/:id" element={<NewsDetails />} />
        <Route path="/faq" element={<FAQ />} />
        <Route path="/gallery" element={<Gallery />} />
        <Route path="/privacy" element={<Policy key="privacy" kind="privacy" />} />
        <Route path="/terms" element={<Policy key="terms" kind="terms" />} />
        <Route path="/contact" element={<Contact />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/reset-password" element={<ResetPassword />} />
        <Route path="/verify-email" element={<VerifyEmail />} />
        <Route path="/unauthorized" element={<Navigate to="/" replace />} />
        {/* Old account pages now open the role dashboard in the workspace. */}
        <Route path="/account" element={<ProtectedRoute><RoleHome /></ProtectedRoute>} />
        <Route path="/dashboard" element={<ProtectedRoute><RoleHome /></ProtectedRoute>} />

        <Route path="/admin" element={<ProtectedRoute roles={['admin']}><AdminLayout /></ProtectedRoute>}>
          <Route index element={<Navigate to="dashboard" replace />} />
          <Route path="dashboard" element={<AdminDashboard />} />
          <Route path="hotels" element={<HotelManagement key="hotels" />} />
          <Route path="staff" element={<HotelManagement key="staff" staff />} />
          <Route path="operations" element={<HmsOperations />} />
          <Route path="users" element={<ManageUsers />} />
          <Route path="categories" element={<ManageCategories />} />
          <Route path="media" element={<ManageMedia />} />
          <Route path="activity" element={<ActivityLog />} />
          <Route path="website" element={<ManageWebsite />} />
          <Route path="profile" element={<Profile />} />
          <Route path="*" element={<NotFound />} />
        </Route>

        <Route path="/user" element={<ProtectedRoute roles={workspaceRoles}><UserLayout /></ProtectedRoute>}>
          <Route index element={<Navigate to="dashboard" replace />} />
          <Route path="dashboard" element={<UserDashboard />} />
          <Route path="operations" element={<HmsOperations />} />
          <Route element={<RoleRoute role="user" />}>
            {['reservations', 'stays', 'services', 'billing', 'feedback'].map((tab) => (
              <Route key={tab} path={tab} element={<HmsOperations initialTab={tab} />} />
            ))}
          </Route>
          <Route element={<RoleRoute role={['manager', 'receptionist', 'housekeeping', 'maintenance']} />}>
            <Route path="hotels" element={<HotelManagement key="hotels" />} />
          </Route>
          <Route element={<RoleRoute role="manager" />}>
            <Route path="staff" element={<HotelManagement key="staff" staff />} />
          </Route>
          <Route path="categories" element={<BrowseCategories />} />
          <Route path="profile" element={<Profile />} />
          <Route path="media" element={<BrowseMedia />} />
          <Route path="*" element={<NotFound />} />
        </Route>

        <Route path="*" element={<NotFound />} />
        </Routes>
      </Layout>
    </AuthProvider>
  );
}
