import { useState, useEffect } from 'react';
import { FiUsers, FiCamera, FiCalendar, FiDollarSign, FiCheck, FiX, FiSearch, FiRefreshCw } from 'react-icons/fi';
import { adminAPI } from '../../services/api';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import toast from 'react-hot-toast';

const AdminDashboard = () => {
  const [stats, setStats] = useState(null);
  const [users, setUsers] = useState([]);
  const [photographers, setPhotographers] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('overview');
  const [search, setSearch] = useState('');

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [statsRes, photographersRes] = await Promise.all([
        adminAPI.getStats(),
        adminAPI.getPhotographers({ limit: 20 }),
      ]);
      setStats(statsRes.data.data);
      setPhotographers(photographersRes.data.data);
      setBookings(statsRes.data.data.recentBookings || []);
    } catch {
      toast.error('Failed to load admin data');
    } finally {
      setLoading(false);
    }
  };

  const fetchUsers = async () => {
    try {
      const { data } = await adminAPI.getUsers({ search, limit: 20 });
      setUsers(data.data);
    } catch {
      toast.error('Failed to load users');
    }
  };

  useEffect(() => {
    if (activeTab === 'users') fetchUsers();
  }, [activeTab, search]);

  const handleVerifyPhotographer = async (id, isVerified) => {
    try {
      await adminAPI.verifyPhotographer(id, isVerified);
      setPhotographers((prev) => prev.map((p) => p._id === id ? { ...p, isVerified } : p));
      toast.success(isVerified ? 'Photographer verified' : 'Verification removed');
    } catch {
      toast.error('Failed to update verification');
    }
  };

  const handleToggleUser = async (id) => {
    try {
      const { data } = await adminAPI.toggleUserActive(id);
      setUsers((prev) => prev.map((u) => u._id === id ? data.data : u));
      toast.success(`User ${data.data.isActive ? 'activated' : 'deactivated'}`);
    } catch {
      toast.error('Failed to update user');
    }
  };

  if (loading) return <LoadingSpinner fullScreen />;

  const tabs = ['overview', 'photographers', 'users', 'bookings'];

  return (
    <div className="page-container py-8">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-display font-bold text-white">Admin Dashboard</h1>
          <p className="text-gray-400 mt-1">Platform management</p>
        </div>
        <button onClick={fetchData} className="flex items-center gap-2 btn-secondary text-sm py-2">
          <FiRefreshCw size={14} /> Refresh
        </button>
      </div>

      {/* Stats cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        {[
          { icon: FiUsers, label: 'Total Clients', value: stats?.totalUsers || 0, color: 'blue' },
          { icon: FiCamera, label: 'Photographers', value: stats?.totalPhotographers || 0, color: 'primary' },
          { icon: FiCalendar, label: 'Total Bookings', value: stats?.totalBookings || 0, color: 'purple' },
          { icon: FiDollarSign, label: 'Platform Revenue', value: `$${(stats?.totalRevenue || 0).toFixed(0)}`, color: 'green' },
        ].map(({ icon: Icon, label, value }) => (
          <div key={label} className="card p-5">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-primary-900/30 flex items-center justify-center">
                <Icon size={18} className="text-primary-400" />
              </div>
              <div>
                <p className="text-xl font-bold text-white">{value}</p>
                <p className="text-xs text-gray-400">{label}</p>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Tabs */}
      <div className="flex gap-1 bg-dark-900 p-1 rounded-xl mb-6 overflow-x-auto">
        {tabs.map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`px-5 py-2.5 rounded-lg text-sm font-medium capitalize whitespace-nowrap transition-all flex-1 ${
              activeTab === tab ? 'bg-primary-600 text-white' : 'text-gray-400 hover:text-white'
            }`}
          >
            {tab}
          </button>
        ))}
      </div>

      {/* Overview */}
      {activeTab === 'overview' && (
        <div className="space-y-6">
          {/* Booking status distribution */}
          <div className="card p-6">
            <h2 className="font-semibold text-white mb-4">Bookings by Status</h2>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
              {stats?.bookingsByStatus?.map(({ _id, count }) => (
                <div key={_id} className="bg-dark-800 rounded-xl p-3 flex justify-between items-center">
                  <span className="text-sm text-gray-400 capitalize">{_id}</span>
                  <span className="text-lg font-bold text-white">{count}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Recent bookings */}
          <div className="card p-6">
            <h2 className="font-semibold text-white mb-4">Recent Bookings</h2>
            <div className="space-y-3">
              {bookings.slice(0, 8).map((booking) => (
                <div key={booking._id} className="flex items-center justify-between py-2 border-b border-dark-800 last:border-0">
                  <div>
                    <p className="text-sm text-white">{booking.client?.name}</p>
                    <p className="text-xs text-gray-400">{booking.photographer?.user?.name} · {new Date(booking.createdAt).toLocaleDateString()}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-semibold text-white">${booking.payment?.amount}</p>
                    <span className={`text-xs capitalize ${
                      booking.status === 'completed' ? 'text-green-400' :
                      booking.status === 'pending' ? 'text-yellow-400' : 'text-gray-400'
                    }`}>{booking.status}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Photographers */}
      {activeTab === 'photographers' && (
        <div className="card p-6">
          <h2 className="font-semibold text-white mb-4">Manage Photographers ({photographers.length})</h2>
          <div className="space-y-3">
            {photographers.map((photographer) => (
              <div key={photographer._id} className="flex items-center justify-between py-3 border-b border-dark-800 last:border-0">
                <div className="flex items-center gap-3">
                  {photographer.user?.avatar?.url ? (
                    <img src={photographer.user.avatar.url} className="w-10 h-10 rounded-xl object-cover" alt="" />
                  ) : (
                    <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary-600 to-secondary-600 flex items-center justify-center text-white text-sm font-bold">
                      {photographer.user?.name?.charAt(0)}
                    </div>
                  )}
                  <div>
                    <p className="text-sm font-medium text-white">{photographer.user?.name}</p>
                    <p className="text-xs text-gray-400">{photographer.user?.email} · {photographer.ratings?.count || 0} reviews</p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <span className={`text-xs px-2 py-1 rounded-full ${photographer.user?.isActive ? 'text-green-400 bg-green-900/20' : 'text-red-400 bg-red-900/20'}`}>
                    {photographer.user?.isActive ? 'Active' : 'Inactive'}
                  </span>
                  <button
                    onClick={() => handleVerifyPhotographer(photographer._id, !photographer.isVerified)}
                    className={`flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg border transition-colors ${
                      photographer.isVerified
                        ? 'text-green-400 bg-green-900/20 border-green-700 hover:bg-green-900/40'
                        : 'text-gray-400 bg-dark-800 border-dark-600 hover:border-primary-600'
                    }`}
                  >
                    {photographer.isVerified ? <><FiCheck size={12} /> Verified</> : 'Verify'}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Users */}
      {activeTab === 'users' && (
        <div className="card p-6">
          <div className="flex items-center gap-3 mb-4">
            <h2 className="font-semibold text-white flex-1">Manage Users</h2>
            <div className="relative">
              <FiSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={14} />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search users..."
                className="input-field pl-9 py-2 text-sm"
              />
            </div>
          </div>
          <div className="space-y-2">
            {users.map((user) => (
              <div key={user._id} className="flex items-center justify-between py-2.5 border-b border-dark-800 last:border-0">
                <div>
                  <p className="text-sm font-medium text-white">{user.name}</p>
                  <p className="text-xs text-gray-400">{user.email} · <span className="capitalize">{user.role}</span></p>
                </div>
                <div className="flex items-center gap-3">
                  <span className={`text-xs px-2 py-0.5 rounded-full ${user.isVerified ? 'text-green-400 bg-green-900/20' : 'text-gray-400 bg-dark-800'}`}>
                    {user.isVerified ? 'Verified' : 'Unverified'}
                  </span>
                  <button
                    onClick={() => handleToggleUser(user._id)}
                    className={`text-xs px-3 py-1.5 rounded-lg border transition-colors ${
                      user.isActive
                        ? 'text-red-400 border-red-700 hover:bg-red-900/20'
                        : 'text-green-400 border-green-700 hover:bg-green-900/20'
                    }`}
                  >
                    {user.isActive ? <FiX size={12} /> : <FiCheck size={12} />}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Bookings */}
      {activeTab === 'bookings' && (
        <div className="card p-6">
          <h2 className="font-semibold text-white mb-4">All Bookings</h2>
          <div className="space-y-3">
            {bookings.map((booking) => (
              <div key={booking._id} className="flex items-center justify-between py-2.5 border-b border-dark-800 last:border-0">
                <div>
                  <p className="text-sm text-white">{booking.bookingId}</p>
                  <p className="text-xs text-gray-400">{booking.client?.name} → {booking.photographer?.user?.name}</p>
                  <p className="text-xs text-gray-500">{new Date(booking.createdAt).toLocaleString()}</p>
                </div>
                <div className="text-right">
                  <p className="text-sm font-semibold text-white">${booking.payment?.amount}</p>
                  <p className={`text-xs capitalize ${
                    booking.status === 'completed' ? 'text-green-400' :
                    booking.status === 'pending' ? 'text-yellow-400' :
                    booking.status === 'confirmed' ? 'text-blue-400' : 'text-red-400'
                  }`}>{booking.status}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminDashboard;
