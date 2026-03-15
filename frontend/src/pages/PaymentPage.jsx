import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { loadStripe } from '@stripe/stripe-js';
import { Elements, PaymentElement, useStripe, useElements } from '@stripe/react-stripe-js';
import { FiShield, FiCheck, FiClock } from 'react-icons/fi';
import { bookingAPI, paymentAPI } from '../services/api';
import LoadingSpinner from '../components/common/LoadingSpinner';
import toast from 'react-hot-toast';

const stripePromise = loadStripe(import.meta.env.VITE_STRIPE_PUBLISHABLE_KEY || 'pk_test_placeholder');

const CheckoutForm = ({ booking, onSuccess }) => {
  const stripe = useStripe();
  const elements = useElements();
  const [processing, setProcessing] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!stripe || !elements) return;

    setProcessing(true);
    try {
      const { error, paymentIntent } = await stripe.confirmPayment({
        elements,
        confirmParams: { return_url: `${window.location.origin}/bookings/${booking._id}` },
        redirect: 'if_required',
      });

      if (error) {
        toast.error(error.message);
      } else if (paymentIntent?.status === 'succeeded') {
        await paymentAPI.confirm(paymentIntent.id);
        toast.success('Payment successful! Booking confirmed.');
        onSuccess();
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Payment failed');
    } finally {
      setProcessing(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="card p-6">
        <h2 className="text-lg font-semibold text-white mb-5 flex items-center gap-2">
          <FiShield className="text-primary-500" /> Payment Details
        </h2>
        <PaymentElement
          options={{
            style: {
              base: {
                color: '#fff',
                fontFamily: 'Inter, sans-serif',
                fontSize: '16px',
                '::placeholder': { color: '#6b7280' },
              },
            },
          }}
        />
      </div>

      <button
        type="submit"
        disabled={processing || !stripe}
        className="btn-primary w-full py-4 text-lg"
      >
        {processing ? 'Processing...' : `Pay $${booking.payment?.amount}`}
      </button>

      <p className="text-xs text-gray-500 text-center flex items-center justify-center gap-2">
        <FiShield size={12} /> Your payment is secured by Stripe. We never store card details.
      </p>
    </form>
  );
};

const PaymentPage = () => {
  const { bookingId } = useParams();
  const navigate = useNavigate();
  const [booking, setBooking] = useState(null);
  const [clientSecret, setClientSecret] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const init = async () => {
      try {
        const { data: bookingData } = await bookingAPI.getById(bookingId);
        setBooking(bookingData.data);

        if (bookingData.data.payment?.status === 'paid') {
          navigate(`/bookings/${bookingId}`);
          return;
        }

        const { data: intentData } = await paymentAPI.createIntent(bookingId);
        setClientSecret(intentData.clientSecret);
      } catch (err) {
        toast.error(err.response?.data?.message || 'Failed to load payment');
        navigate('/dashboard');
      } finally {
        setLoading(false);
      }
    };
    init();
  }, [bookingId, navigate]);

  if (loading || !booking || !clientSecret) return <LoadingSpinner fullScreen />;

  return (
    <div className="page-container py-8 max-w-4xl">
      <h1 className="text-3xl font-display font-bold text-white mb-8">Complete Payment</h1>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2">
          <Elements stripe={stripePromise} options={{ clientSecret, appearance: { theme: 'night' } }}>
            <CheckoutForm booking={booking} onSuccess={() => navigate(`/bookings/${bookingId}`)} />
          </Elements>
        </div>

        {/* Order summary */}
        <div className="card p-6 h-fit">
          <h3 className="font-semibold text-white mb-4">Order Summary</h3>
          <div className="space-y-3 text-sm">
            <div className="flex justify-between">
              <span className="text-gray-400">Package</span>
              <span className="text-white">{booking.package?.name}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-400 flex items-center gap-1"><FiClock size={12} /> Duration</span>
              <span className="text-white">{booking.package?.duration >= 60 ? `${Math.floor(booking.package.duration/60)}h` : `${booking.package?.duration}min`}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-400">Date</span>
              <span className="text-white">{new Date(booking.date).toLocaleDateString()}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-400">Time</span>
              <span className="text-white">{booking.startTime}</span>
            </div>
            {booking.extras?.map((extra) => (
              <div key={extra.name} className="flex justify-between">
                <span className="text-gray-400">+ {extra.name}</span>
                <span className="text-white">${extra.price}</span>
              </div>
            ))}
            <div className="border-t border-dark-700 pt-3 flex justify-between font-semibold">
              <span className="text-white">Total</span>
              <span className="gradient-text text-lg">${booking.payment?.amount}</span>
            </div>
          </div>

          <div className="mt-5 space-y-2">
            {['Instant booking confirmation', 'Cancellation protection', 'Secure photo delivery'].map((item) => (
              <div key={item} className="flex items-center gap-2 text-xs text-gray-400">
                <FiCheck size={12} className="text-green-400" /> {item}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default PaymentPage;
