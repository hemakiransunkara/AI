import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { FiCalendar, FiDollarSign, FiStar, FiCamera, FiArrowRight, FiEdit, FiImage, FiPackage, FiCheck, FiX, FiAlertCircle } from 'react-icons/fi';
import { bookingAPI, photographerAPI } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import toast from 'react-hot-toast';

const PhotographerDashboard = () => {
  const { user } = useAuth();
  const [bookings, setBookings] = useState([]);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('pending');

  useEffect(() => {
    Promise.all([
      bookingAPI.getAll({ limit: 50 }),
      photographerAPI.getMyProfile(),
    ])
      .then(([bookingsRes, profileRes]) => {
        setBookings(bookingsRes.data.data);
        setProfile(profileRes.data.data);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const handleStatusUpdate = async (bookingId, status) => {
    try {
      const { data } = await bookingAPI.updateStatus(bookingId, { status });
      setBookings((prev) => prev.map((b) => b._id === bookingId ? data.data : b));
      toast.success(`Booking ${status}`);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update status');
    }
  };

  const filteredBookings = bookings.filter((b) => {
    if (activeTab === 'all') return true;
    return b.status === activeTab;
  });

  const totalEarnings = bookings
    .filter((b) => b.payment?.status === 'paid')
    .reduce((sum, b) => sum + (b.commission?.photographerEarnings || 0), 0);

  const profileCompletion = profile?.profileCompleteness || 0;

  if (loading) return <LoadingSpinner fullScreen />;

  return (
    <div className="page-container py-8">
      <div className="mb-8">
        <h1 className="text-3xl font-display font-bold text-white">Photographer Dashboard</h1>
        <p className="text-gray-400 mt-1">Manage your bookings and profile</p>
      </div>

      {/* Profile completion warning */}
      {profileCompletion < 80 && (
        <div className="card p-4 mb-6 border-yellow-700/50 bg-yellow-900/10 flex items-center gap-3">
          <FiAlertCircle className="text-yellow-400 flex-shrink-0" size={20} />
          <div className="flex-1">
            <p className="text-sm text-yellow-300">Your profile is {profileCompletion}% complete</p>
            <p className="text-xs text-gray-400">Complete your profile to get more bookings</p>
          </div>
          <Link to="/photographer/setup" className="btn-secondary text-xs py-2 whitespace-nowrap">
            Complete Profile
          </Link>
        </div>
      )}

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        {[
          { icon: FiCalendar, label: 'Total Bookings', value: bookings.length },
          { icon: FiCheck, label: 'Completed', value: bookings.filter((b) => b.status === 'completed').length },
          { icon: FiDollarSign, label: 'Total Earnings', value: `$${totalEarnings.toFixed(0)}` },
          { icon: FiStar, label: 'Rating', value: profile?.ratings?.average?.toFixed(1) || '—' },
        ].map(({ icon: Icon, label, value }) => (
          <div key={label} className="card p-5 flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-primary-900/30 flex items-center justify-center flex-shrink-0">
              <Icon size={18} className="text-primary-400" />
            </div>
            <div>
              <p className="text-xl font-bold text-white">{value}</p>
              <p className="text-xs text-gray-400">{label}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Quick links */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
        {[
          { icon: FiEdit, label: 'Edit Profile', to: '/photographer/setup', desc: 'Update your bio & info' },
          { icon: FiImage, label: 'Portfolio', to: '/photographer/setup', desc: 'Manage your photos' },
          { icon: FiPackage, label: 'Packages', to: '/photographer/setup', desc: 'Edit pricing packages' },
        ].map(({ icon: Icon, label, to, desc }) => (
          <Link key={label} to={to} className="card p-4 flex items-center gap-4 hover:border-primary-600 transition-all group">
            <div className="w-10 h-10 rounded-xl bg-dark-800 group-hover:bg-primary-600/20 flex items-center justify-center transition-colors">
              <Icon size={18} className="text-gray-400 group-hover:text-primary-400 transition-colors" />
            </div>
            <div>
              <p className="font-medium text-white">{label}</p>
              <p className="text-xs text-gray-400">{desc}</p>
            </div>
            <FiArrowRight size={14} className="text-gray-600 ml-auto group-hover:text-primary-400 transition-colors" />
          </Link>
        ))}
      </div>

      {/* Bookings */}
      <div>
        <h2 className="text-xl font-semibold text-white mb-4">Bookings</h2>

        <div className="flex gap-1 bg-dark-900 p-1 rounded-xl mb-5 overflow-x-auto">
          {['pending', 'confirmed', 'completed', 'all'].map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`px-4 py-2 rounded-lg text-sm font-medium capitalize whitespace-nowrap transition-all flex-1 ${
                activeTab === tab ? 'bg-primary-600 text-white' : 'text-gray-400 hover:text-white'
              }`}
            >
              {tab} ({tab === 'all' ? bookings.length : bookings.filter((b) => b.status === tab).length})
            </button>
          ))}
        </div>

        {filteredBookings.length === 0 ? (
          <div className="text-center py-16 text-gray-500">
            <FiCalendar size={40} className="mx-auto mb-4 opacity-30" />
            <p>No {activeTab !== 'all' ? activeTab : ''} bookings</p>
          </div>
        ) : (
          <div className="space-y-3">
            {filteredBookings.map((booking) => (
              <div key={booking._id} className="card p-5">
                <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
                  <div className="flex items-center gap-3 flex-1">
                    {booking.client?.avatar?.url ? (
                      <img src={booking.client.avatar.url} className="w-11 h-11 rounded-xl object-cover flex-shrink-0" alt="" />
                    ) : (
                      <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-primary-600 to-secondary-600 flex items-center justify-center text-white font-semibold flex-shrink-0">
                        {booking.client?.name?.charAt(0)}
                      </div>
                    )}
                    <div>
                      <p className="font-medium text-white">{booking.client?.name}</p>
                      <p className="text-sm text-gray-400">{booking.package?.name} · {new Date(booking.date).toLocaleDateString()} at {booking.startTime}</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 ml-auto">
                    <p className="font-bold text-white">${booking.payment?.amount}</p>

                    {booking.status === 'pending' && (
                      <div className="flex gap-2">
                        <button
                          onClick={() => handleStatusUpdate(booking._id, 'confirmed')}
                          className="p-2 bg-green-900/30 text-green-400 hover:bg-green-900/50 border border-green-700 rounded-lg transition-colors"
                          title="Confirm"
                        >
                          <FiCheck size={14} />
                        </button>
                        <button
                          onClick={() => handleStatusUpdate(booking._id, 'rejected')}
                          className="p-2 bg-red-900/30 text-red-400 hover:bg-red-900/50 border border-red-700 rounded-lg transition-colors"
                          title="Reject"
                        >
                          <FiX size={14} />
                        </button>
                      </div>
                    )}

                    {booking.status === 'confirmed' && (
                      <button
                        onClick={() => handleStatusUpdate(booking._id, 'completed')}
                        className="text-xs bg-primary-600/20 text-primary-400 border border-primary-600/30 px-3 py-1.5 rounded-lg hover:bg-primary-600/30 transition-colors"
                      >
                        Mark Complete
                      </button>
                    )}

                    <Link to={`/bookings/${booking._id}`} className="p-2 text-gray-400 hover:text-white transition-colors">
                      <FiArrowRight size={16} />
                    </Link>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default PhotographerDashboard;
