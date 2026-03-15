import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { FiCalendar, FiCamera, FiStar, FiArrowRight, FiClock, FiCheck } from 'react-icons/fi';
import { bookingAPI } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import LoadingSpinner from '../../components/common/LoadingSpinner';

const STATUS_COLORS = {
  pending: 'text-yellow-400 bg-yellow-900/20 border-yellow-700',
  confirmed: 'text-blue-400 bg-blue-900/20 border-blue-700',
  completed: 'text-green-400 bg-green-900/20 border-green-700',
  cancelled: 'text-red-400 bg-red-900/20 border-red-700',
};

const ClientDashboard = () => {
  const { user } = useAuth();
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('all');

  useEffect(() => {
    bookingAPI.getAll({ limit: 20 })
      .then(({ data }) => setBookings(data.data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const filteredBookings = activeTab === 'all'
    ? bookings
    : bookings.filter((b) => b.status === activeTab);

  const stats = {
    total: bookings.length,
    upcoming: bookings.filter((b) => ['pending', 'confirmed'].includes(b.status)).length,
    completed: bookings.filter((b) => b.status === 'completed').length,
  };

  return (
    <div className="page-container py-8">
      <div className="mb-8">
        <h1 className="text-3xl font-display font-bold text-white">
          Welcome back, {user?.name?.split(' ')[0]}! 👋
        </h1>
        <p className="text-gray-400 mt-1">Manage your photography bookings</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
        {[
          { icon: FiCalendar, label: 'Total Bookings', value: stats.total, color: 'primary' },
          { icon: FiClock, label: 'Upcoming', value: stats.upcoming, color: 'blue' },
          { icon: FiCheck, label: 'Completed', value: stats.completed, color: 'green' },
        ].map(({ icon: Icon, label, value, color }) => (
          <div key={label} className="card p-5 flex items-center gap-4">
            <div className={`w-12 h-12 rounded-xl bg-${color === 'primary' ? 'primary' : color}-900/30 flex items-center justify-center`}>
              <Icon size={20} className={`text-${color === 'primary' ? 'primary' : color}-400`} />
            </div>
            <div>
              <p className="text-2xl font-bold text-white">{value}</p>
              <p className="text-sm text-gray-400">{label}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Quick action */}
      <div className="card p-5 mb-8 flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-primary-600 to-secondary-600 flex items-center justify-center">
            <FiCamera size={20} className="text-white" />
          </div>
          <div>
            <p className="font-semibold text-white">Find a Photographer</p>
            <p className="text-sm text-gray-400">Book your next photo session</p>
          </div>
        </div>
        <Link to="/photographers" className="btn-primary flex items-center gap-2 whitespace-nowrap">
          Browse Photographers <FiArrowRight size={16} />
        </Link>
      </div>

      {/* Bookings */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-semibold text-white">My Bookings</h2>
        </div>

        {/* Tabs */}
        <div className="flex gap-1 bg-dark-900 p-1 rounded-xl mb-5 overflow-x-auto">
          {['all', 'pending', 'confirmed', 'completed', 'cancelled'].map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`px-4 py-2 rounded-lg text-sm font-medium capitalize whitespace-nowrap transition-all flex-1 ${
                activeTab === tab ? 'bg-primary-600 text-white' : 'text-gray-400 hover:text-white'
              }`}
            >
              {tab}
              {tab !== 'all' && ` (${bookings.filter((b) => b.status === tab).length})`}
            </button>
          ))}
        </div>

        {loading ? (
          <LoadingSpinner />
        ) : filteredBookings.length === 0 ? (
          <div className="text-center py-16 text-gray-500">
            <FiCalendar size={40} className="mx-auto mb-4 opacity-30" />
            <p>No {activeTab !== 'all' ? activeTab : ''} bookings found</p>
            <Link to="/photographers" className="btn-outline text-sm mt-4 inline-block">Find a Photographer</Link>
          </div>
        ) : (
          <div className="space-y-3">
            {filteredBookings.map((booking) => (
              <Link
                key={booking._id}
                to={`/bookings/${booking._id}`}
                className="card p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 hover:border-primary-600 transition-all"
              >
                <div className="flex items-center gap-4">
                  {booking.photographer?.user?.avatar?.url ? (
                    <img src={booking.photographer.user.avatar.url} className="w-12 h-12 rounded-xl object-cover flex-shrink-0" alt="" />
                  ) : (
                    <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-primary-600 to-secondary-600 flex items-center justify-center text-white font-bold flex-shrink-0">
                      {booking.photographer?.user?.name?.charAt(0)}
                    </div>
                  )}
                  <div>
                    <p className="font-medium text-white">{booking.photographer?.user?.name}</p>
                    <p className="text-sm text-gray-400">{booking.package?.name} · {new Date(booking.date).toLocaleDateString()} at {booking.startTime}</p>
                    <p className="text-xs text-gray-500 mt-0.5">{booking.bookingId}</p>
                  </div>
                </div>
                <div className="flex items-center gap-4">
                  <p className="text-lg font-bold text-white">${booking.payment?.amount}</p>
                  <span className={`badge border text-xs capitalize ${STATUS_COLORS[booking.status] || ''}`}>
                    {booking.status}
                  </span>
                  <FiArrowRight size={16} className="text-gray-500" />
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default ClientDashboard;
