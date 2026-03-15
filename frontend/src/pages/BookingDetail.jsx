import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { FiCalendar, FiClock, FiMapPin, FiPackage, FiCheck, FiX, FiDownload, FiMessageSquare, FiStar } from 'react-icons/fi';
import { bookingAPI, reviewAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';
import LoadingSpinner from '../components/common/LoadingSpinner';
import StarRating from '../components/common/StarRating';
import Modal from '../components/common/Modal';
import toast from 'react-hot-toast';

const STATUS_COLORS = {
  pending: 'badge-warning',
  confirmed: 'badge-primary',
  completed: 'badge-success',
  cancelled: 'badge-danger',
  rejected: 'badge-danger',
  refunded: 'badge-warning',
};

const BookingDetail = () => {
  const { id } = useParams();
  const { user } = useAuth();
  const [booking, setBooking] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showReviewModal, setShowReviewModal] = useState(false);
  const [showCancelModal, setShowCancelModal] = useState(false);
  const [reviewForm, setReviewForm] = useState({ ratings: { overall: 0 }, title: '', comment: '' });
  const [cancelReason, setCancelReason] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    bookingAPI.getById(id)
      .then(({ data }) => setBooking(data.data))
      .catch(() => toast.error('Booking not found'))
      .finally(() => setLoading(false));
  }, [id]);

  const handleStatusUpdate = async (status, reason = '') => {
    setSubmitting(true);
    try {
      const { data } = await bookingAPI.updateStatus(id, { status, reason });
      setBooking(data.data);
      toast.success(`Booking ${status}`);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update status');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCancel = async () => {
    setSubmitting(true);
    try {
      const { data } = await bookingAPI.cancel(id, { reason: cancelReason });
      setBooking(data.data);
      setShowCancelModal(false);
      toast.success('Booking cancelled');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to cancel');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmitReview = async (e) => {
    e.preventDefault();
    if (!reviewForm.ratings.overall) {
      toast.error('Please provide a rating');
      return;
    }
    setSubmitting(true);
    try {
      await reviewAPI.create({ bookingId: id, ...reviewForm });
      setShowReviewModal(false);
      setBooking((prev) => ({ ...prev, reviewLeft: true }));
      toast.success('Review submitted!');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to submit review');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <LoadingSpinner fullScreen />;
  if (!booking) return null;

  const isClient = user?.id === booking.client?._id;
  const photographer = booking.photographer;
  const isPhotographer = user?.id === photographer?.user?._id || user?.id === photographer?.user;

  return (
    <div className="page-container py-8 max-w-4xl">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold text-white">{booking.bookingId}</h1>
          <p className="text-gray-400 text-sm mt-1">Created {new Date(booking.createdAt).toLocaleDateString()}</p>
        </div>
        <span className={STATUS_COLORS[booking.status] || 'badge'}>
          {booking.status.charAt(0).toUpperCase() + booking.status.slice(1)}
        </span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-5">
          {/* Details */}
          <div className="card p-6">
            <h2 className="font-semibold text-white mb-4">Booking Details</h2>
            <div className="grid grid-cols-2 gap-4">
              <div className="flex items-start gap-3">
                <FiPackage size={16} className="text-primary-500 mt-0.5" />
                <div>
                  <p className="text-xs text-gray-500">Package</p>
                  <p className="text-sm text-white">{booking.package?.name}</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <FiCalendar size={16} className="text-primary-500 mt-0.5" />
                <div>
                  <p className="text-xs text-gray-500">Date</p>
                  <p className="text-sm text-white">{new Date(booking.date).toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })}</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <FiClock size={16} className="text-primary-500 mt-0.5" />
                <div>
                  <p className="text-xs text-gray-500">Time</p>
                  <p className="text-sm text-white">{booking.startTime}</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <FiMapPin size={16} className="text-primary-500 mt-0.5" />
                <div>
                  <p className="text-xs text-gray-500">Location</p>
                  <p className="text-sm text-white">{booking.location?.city || 'Not specified'}</p>
                </div>
              </div>
            </div>
            {booking.specialRequests && (
              <div className="mt-4 pt-4 border-t border-dark-700">
                <p className="text-xs text-gray-500 mb-1">Special Requests</p>
                <p className="text-sm text-gray-300">{booking.specialRequests}</p>
              </div>
            )}
          </div>

          {/* Timeline */}
          {booking.timeline?.length > 0 && (
            <div className="card p-6">
              <h2 className="font-semibold text-white mb-4">Timeline</h2>
              <div className="space-y-3">
                {booking.timeline.map((event, i) => (
                  <div key={i} className="flex gap-3">
                    <div className="flex flex-col items-center">
                      <div className="w-2.5 h-2.5 rounded-full bg-primary-600 mt-1" />
                      {i < booking.timeline.length - 1 && <div className="w-0.5 h-8 bg-dark-700 mt-1" />}
                    </div>
                    <div className="pb-2">
                      <p className="text-sm text-white capitalize">{event.status}</p>
                      <p className="text-xs text-gray-400">{event.message}</p>
                      <p className="text-xs text-gray-600">{new Date(event.timestamp).toLocaleString()}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Delivery */}
          {booking.deliveryDetails?.downloadLinks?.length > 0 && (
            <div className="card p-6">
              <h2 className="font-semibold text-white mb-4 flex items-center gap-2">
                <FiDownload className="text-primary-500" /> Photo Delivery
              </h2>
              {booking.deliveryDetails.notes && (
                <p className="text-sm text-gray-300 mb-4">{booking.deliveryDetails.notes}</p>
              )}
              <div className="space-y-2">
                {booking.deliveryDetails.downloadLinks.map((link, i) => (
                  <a key={i} href={link} target="_blank" rel="noreferrer"
                    className="flex items-center gap-2 p-3 bg-dark-800 rounded-lg text-sm text-primary-400 hover:text-primary-300 transition-colors">
                    <FiDownload size={14} /> Download Package {i + 1}
                  </a>
                ))}
              </div>
            </div>
          )}

          {/* Actions */}
          <div className="flex flex-wrap gap-3">
            {isPhotographer && booking.status === 'pending' && (
              <>
                <button onClick={() => handleStatusUpdate('confirmed')} disabled={submitting}
                  className="flex items-center gap-2 bg-green-600 hover:bg-green-500 text-white px-5 py-2.5 rounded-xl font-medium transition-colors">
                  <FiCheck size={16} /> Confirm Booking
                </button>
                <button onClick={() => handleStatusUpdate('rejected', 'Unable to accommodate')} disabled={submitting}
                  className="flex items-center gap-2 bg-red-900/50 hover:bg-red-900/70 text-red-400 border border-red-700 px-5 py-2.5 rounded-xl font-medium transition-colors">
                  <FiX size={16} /> Reject
                </button>
              </>
            )}
            {isPhotographer && booking.status === 'confirmed' && (
              <button onClick={() => handleStatusUpdate('completed')} disabled={submitting}
                className="flex items-center gap-2 bg-primary-600 hover:bg-primary-500 text-white px-5 py-2.5 rounded-xl font-medium transition-colors">
                <FiCheck size={16} /> Mark as Completed
              </button>
            )}
            {isClient && ['pending', 'confirmed'].includes(booking.status) && (
              <button onClick={() => setShowCancelModal(true)}
                className="flex items-center gap-2 bg-red-900/30 text-red-400 border border-red-700 px-5 py-2.5 rounded-xl font-medium hover:bg-red-900/50 transition-colors">
                <FiX size={16} /> Cancel Booking
              </button>
            )}
            {isClient && booking.status === 'completed' && !booking.reviewLeft && (
              <button onClick={() => setShowReviewModal(true)}
                className="flex items-center gap-2 btn-primary">
                <FiStar size={16} /> Leave a Review
              </button>
            )}
          </div>
        </div>

        {/* Sidebar */}
        <div className="space-y-5">
          {/* Photographer/Client card */}
          <div className="card p-5">
            <h3 className="text-sm font-medium text-gray-400 mb-3">{isClient ? 'Photographer' : 'Client'}</h3>
            {isClient ? (
              <div className="flex items-center gap-3">
                {photographer?.user?.avatar?.url ? (
                  <img src={photographer.user.avatar.url} className="w-12 h-12 rounded-xl object-cover" alt="" />
                ) : (
                  <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-primary-600 to-secondary-600 flex items-center justify-center text-white font-bold">
                    {photographer?.user?.name?.charAt(0)}
                  </div>
                )}
                <div>
                  <p className="font-medium text-white">{photographer?.user?.name}</p>
                  <Link to={`/photographers/${photographer?._id}`} className="text-xs text-primary-400">View Profile</Link>
                </div>
              </div>
            ) : (
              <div className="flex items-center gap-3">
                {booking.client?.avatar?.url ? (
                  <img src={booking.client.avatar.url} className="w-12 h-12 rounded-xl object-cover" alt="" />
                ) : (
                  <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-primary-600 to-secondary-600 flex items-center justify-center text-white font-bold">
                    {booking.client?.name?.charAt(0)}
                  </div>
                )}
                <div>
                  <p className="font-medium text-white">{booking.client?.name}</p>
                  <p className="text-xs text-gray-400">{booking.client?.email}</p>
                </div>
              </div>
            )}
            <Link to={`/messages`} className="btn-secondary w-full text-center block mt-4 flex items-center justify-center gap-2 text-sm py-2">
              <FiMessageSquare size={14} /> Send Message
            </Link>
          </div>

          {/* Payment */}
          <div className="card p-5">
            <h3 className="text-sm font-medium text-gray-400 mb-3">Payment</h3>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-gray-400">Amount</span>
                <span className="text-white font-semibold">${booking.payment?.amount}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-400">Status</span>
                <span className={`capitalize ${booking.payment?.status === 'paid' ? 'text-green-400' : 'text-yellow-400'}`}>
                  {booking.payment?.status}
                </span>
              </div>
              {booking.payment?.paidAt && (
                <div className="flex justify-between">
                  <span className="text-gray-400">Paid on</span>
                  <span className="text-white">{new Date(booking.payment.paidAt).toLocaleDateString()}</span>
                </div>
              )}
            </div>
            {isClient && booking.payment?.status === 'pending' && booking.status !== 'cancelled' && (
              <Link to={`/payment/${id}`} className="btn-primary w-full text-center block mt-4 text-sm py-2">
                Complete Payment
              </Link>
            )}
          </div>
        </div>
      </div>

      {/* Cancel Modal */}
      <Modal isOpen={showCancelModal} onClose={() => setShowCancelModal(false)} title="Cancel Booking">
        <div className="space-y-4">
          <p className="text-gray-400">Are you sure you want to cancel this booking? This action may affect your refund eligibility.</p>
          <div>
            <label className="label">Reason for cancellation</label>
            <textarea
              value={cancelReason}
              onChange={(e) => setCancelReason(e.target.value)}
              className="input-field resize-none"
              rows={3}
              placeholder="Please provide a reason..."
            />
          </div>
          <div className="flex gap-3">
            <button onClick={() => setShowCancelModal(false)} className="btn-secondary flex-1">Keep Booking</button>
            <button onClick={handleCancel} disabled={submitting} className="flex-1 bg-red-600 hover:bg-red-500 text-white px-4 py-3 rounded-xl font-medium transition-colors">
              {submitting ? 'Cancelling...' : 'Cancel Booking'}
            </button>
          </div>
        </div>
      </Modal>

      {/* Review Modal */}
      <Modal isOpen={showReviewModal} onClose={() => setShowReviewModal(false)} title="Leave a Review">
        <form onSubmit={handleSubmitReview} className="space-y-4">
          <div>
            <label className="label">Overall Rating *</label>
            <StarRating
              rating={reviewForm.ratings.overall}
              size={28}
              interactive
              onChange={(val) => setReviewForm((prev) => ({ ...prev, ratings: { ...prev.ratings, overall: val } }))}
            />
          </div>
          <div>
            <label className="label">Title</label>
            <input
              type="text"
              value={reviewForm.title}
              onChange={(e) => setReviewForm((prev) => ({ ...prev, title: e.target.value }))}
              className="input-field"
              placeholder="Summarize your experience"
            />
          </div>
          <div>
            <label className="label">Review *</label>
            <textarea
              value={reviewForm.comment}
              onChange={(e) => setReviewForm((prev) => ({ ...prev, comment: e.target.value }))}
              className="input-field resize-none"
              rows={4}
              placeholder="Share your experience with this photographer..."
              required
            />
          </div>
          <button type="submit" disabled={submitting} className="btn-primary w-full">
            {submitting ? 'Submitting...' : 'Submit Review'}
          </button>
        </form>
      </Modal>
    </div>
  );
};

export default BookingDetail;
