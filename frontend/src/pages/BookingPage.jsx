import { useState, useEffect } from 'react';
import { useParams, useSearchParams, useNavigate } from 'react-router-dom';
import { FiCalendar, FiClock, FiMapPin, FiPackage, FiCheck } from 'react-icons/fi';
import DatePicker from 'react-datepicker';
import 'react-datepicker/dist/react-datepicker.css';
import { photographerAPI, bookingAPI } from '../services/api';
import LoadingSpinner from '../components/common/LoadingSpinner';
import toast from 'react-hot-toast';

const TIME_SLOTS = ['08:00', '09:00', '10:00', '11:00', '12:00', '13:00', '14:00', '15:00', '16:00', '17:00', '18:00', '19:00'];

const BookingPage = () => {
  const { photographerId } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const [photographer, setPhotographer] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const [form, setForm] = useState({
    packageId: searchParams.get('package') || '',
    date: null,
    startTime: '',
    location: { address: '', city: '', state: '', country: '' },
    eventType: '',
    specialRequests: '',
    extras: [],
  });

  useEffect(() => {
    photographerAPI.getById(photographerId)
      .then(({ data }) => {
        setPhotographer(data.data);
        if (!form.packageId && data.data.packages?.length > 0) {
          setForm((prev) => ({ ...prev, packageId: data.data.packages[0]._id }));
        }
      })
      .catch(() => toast.error('Photographer not found'))
      .finally(() => setLoading(false));
  }, [photographerId]);

  const selectedPackage = photographer?.packages?.find((p) => p._id === form.packageId);

  const calculateTotal = () => {
    if (!selectedPackage) return 0;
    let total = selectedPackage.price;
    form.extras.forEach((extraName) => {
      const extra = selectedPackage.extras?.find((e) => e.name === extraName);
      if (extra) total += extra.price;
    });
    return total;
  };

  const handleToggleExtra = (extraName) => {
    setForm((prev) => ({
      ...prev,
      extras: prev.extras.includes(extraName)
        ? prev.extras.filter((e) => e !== extraName)
        : [...prev.extras, extraName],
    }));
  };

  const isDateBlocked = (date) => {
    if (!photographer) return false;
    return photographer.blockedDates?.some(
      (d) => new Date(d).toDateString() === date.toDateString()
    );
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.packageId || !form.date || !form.startTime) {
      toast.error('Please fill in all required fields');
      return;
    }

    setSubmitting(true);
    try {
      const { data } = await bookingAPI.create({
        photographerId,
        packageId: form.packageId,
        date: form.date.toISOString(),
        startTime: form.startTime,
        location: form.location,
        eventType: form.eventType,
        specialRequests: form.specialRequests,
        extras: form.extras,
      });

      toast.success('Booking created! Proceed to payment.');
      navigate(`/payment/${data.data._id}`);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to create booking');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <LoadingSpinner fullScreen />;
  if (!photographer) return null;

  return (
    <div className="page-container py-8">
      <h1 className="text-3xl font-display font-bold text-white mb-2">Book a Session</h1>
      <p className="text-gray-400 mb-8">with {photographer.user?.name}</p>

      <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-6">
          {/* Package Selection */}
          <div className="card p-6">
            <h2 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
              <FiPackage className="text-primary-500" /> Select Package
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {photographer.packages?.map((pkg) => (
                <button
                  key={pkg._id}
                  type="button"
                  onClick={() => setForm({ ...form, packageId: pkg._id, extras: [] })}
                  className={`p-4 rounded-xl border-2 text-left transition-all ${
                    form.packageId === pkg._id
                      ? 'border-primary-600 bg-primary-600/10'
                      : 'border-dark-600 hover:border-dark-500'
                  }`}
                >
                  <div className="flex justify-between items-start">
                    <span className="font-semibold text-white">{pkg.name}</span>
                    <span className="text-primary-400 font-bold">${pkg.price}</span>
                  </div>
                  <p className="text-xs text-gray-400 mt-1">{pkg.duration >= 60 ? `${Math.floor(pkg.duration/60)}h` : `${pkg.duration}min`}</p>
                  {form.packageId === pkg._id && <FiCheck size={14} className="text-primary-500 mt-2" />}
                </button>
              ))}
            </div>

            {/* Extras */}
            {selectedPackage?.extras?.length > 0 && (
              <div className="mt-4">
                <h3 className="text-sm font-medium text-gray-300 mb-3">Add-ons</h3>
                <div className="space-y-2">
                  {selectedPackage.extras.map((extra) => (
                    <label key={extra.name} className="flex items-center gap-3 p-3 rounded-lg bg-dark-800 cursor-pointer hover:bg-dark-700 transition-colors">
                      <input
                        type="checkbox"
                        checked={form.extras.includes(extra.name)}
                        onChange={() => handleToggleExtra(extra.name)}
                        className="w-4 h-4 accent-primary-600"
                      />
                      <span className="flex-1 text-sm text-gray-300">{extra.name}</span>
                      <span className="text-sm font-medium text-primary-400">+${extra.price}</span>
                    </label>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Date & Time */}
          <div className="card p-6">
            <h2 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
              <FiCalendar className="text-primary-500" /> Date & Time
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="label">Select Date *</label>
                <DatePicker
                  selected={form.date}
                  onChange={(date) => setForm({ ...form, date })}
                  minDate={new Date(Date.now() + 24 * 60 * 60 * 1000)}
                  filterDate={(date) => !isDateBlocked(date)}
                  placeholderText="Pick a date"
                  className="input-field w-full"
                  dateFormat="MMMM d, yyyy"
                  inline
                />
              </div>
              <div>
                <label className="label">Select Time *</label>
                <div className="grid grid-cols-3 gap-2">
                  {TIME_SLOTS.map((time) => (
                    <button
                      key={time}
                      type="button"
                      onClick={() => setForm({ ...form, startTime: time })}
                      className={`py-2 px-3 rounded-lg text-sm font-medium transition-all ${
                        form.startTime === time
                          ? 'bg-primary-600 text-white'
                          : 'bg-dark-800 text-gray-400 hover:text-white hover:bg-dark-700'
                      }`}
                    >
                      {time}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Location */}
          <div className="card p-6">
            <h2 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
              <FiMapPin className="text-primary-500" /> Location
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="md:col-span-2">
                <label className="label">Address</label>
                <input
                  type="text"
                  value={form.location.address}
                  onChange={(e) => setForm({ ...form, location: { ...form.location, address: e.target.value } })}
                  className="input-field"
                  placeholder="123 Main St"
                />
              </div>
              <div>
                <label className="label">City</label>
                <input
                  type="text"
                  value={form.location.city}
                  onChange={(e) => setForm({ ...form, location: { ...form.location, city: e.target.value } })}
                  className="input-field"
                  placeholder="New York"
                />
              </div>
              <div>
                <label className="label">State/Region</label>
                <input
                  type="text"
                  value={form.location.state}
                  onChange={(e) => setForm({ ...form, location: { ...form.location, state: e.target.value } })}
                  className="input-field"
                  placeholder="NY"
                />
              </div>
            </div>
          </div>

          {/* Event Details */}
          <div className="card p-6">
            <h2 className="text-lg font-semibold text-white mb-4">Event Details</h2>
            <div className="space-y-4">
              <div>
                <label className="label">Event Type</label>
                <select
                  value={form.eventType}
                  onChange={(e) => setForm({ ...form, eventType: e.target.value })}
                  className="input-field"
                >
                  <option value="">Select type...</option>
                  {['wedding', 'portrait', 'event', 'product', 'real-estate', 'family', 'corporate', 'other'].map((t) => (
                    <option key={t} value={t} className="capitalize">{t.charAt(0).toUpperCase() + t.slice(1)}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="label">Special Requests</label>
                <textarea
                  value={form.specialRequests}
                  onChange={(e) => setForm({ ...form, specialRequests: e.target.value })}
                  className="input-field resize-none"
                  rows={3}
                  placeholder="Any special requirements, notes, or requests..."
                />
              </div>
            </div>
          </div>
        </div>

        {/* Summary */}
        <div className="lg:col-span-1">
          <div className="card p-6 sticky top-24">
            <h2 className="text-lg font-semibold text-white mb-5">Booking Summary</h2>

            <div className="flex items-center gap-3 mb-4 pb-4 border-b border-dark-700">
              {photographer.user?.avatar?.url ? (
                <img src={photographer.user.avatar.url} alt={photographer.user.name} className="w-12 h-12 rounded-xl object-cover" />
              ) : (
                <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-primary-600 to-secondary-600 flex items-center justify-center text-white font-bold">
                  {photographer.user?.name?.charAt(0)}
                </div>
              )}
              <div>
                <p className="font-medium text-white">{photographer.user?.name}</p>
                <p className="text-sm text-gray-400">{photographer.location?.city}</p>
              </div>
            </div>

            <div className="space-y-3 mb-6">
              {selectedPackage && (
                <div className="flex justify-between text-sm">
                  <span className="text-gray-400">{selectedPackage.name}</span>
                  <span className="text-white">${selectedPackage.price}</span>
                </div>
              )}
              {form.extras.map((extraName) => {
                const extra = selectedPackage?.extras?.find((e) => e.name === extraName);
                return extra ? (
                  <div key={extraName} className="flex justify-between text-sm">
                    <span className="text-gray-400">+ {extra.name}</span>
                    <span className="text-white">${extra.price}</span>
                  </div>
                ) : null;
              })}
              {form.date && (
                <div className="flex justify-between text-sm">
                  <span className="text-gray-400">Date</span>
                  <span className="text-white">{form.date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}</span>
                </div>
              )}
              {form.startTime && (
                <div className="flex justify-between text-sm">
                  <span className="text-gray-400">Time</span>
                  <span className="text-white">{form.startTime}</span>
                </div>
              )}
              <div className="flex justify-between text-sm text-gray-500">
                <span>Platform fee (15%)</span>
                <span>Included</span>
              </div>
            </div>

            <div className="border-t border-dark-700 pt-4 mb-6">
              <div className="flex justify-between">
                <span className="font-semibold text-white">Total</span>
                <span className="text-xl font-bold gradient-text">${calculateTotal()}</span>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting || !form.packageId || !form.date || !form.startTime}
              className="btn-primary w-full"
            >
              {submitting ? 'Creating Booking...' : 'Continue to Payment →'}
            </button>

            <p className="text-xs text-gray-500 text-center mt-3">
              🔒 Secure payment powered by Stripe
            </p>
          </div>
        </div>
      </form>
    </div>
  );
};

export default BookingPage;
