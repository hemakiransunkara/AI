import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { FiCheck, FiX, FiCamera } from 'react-icons/fi';
import { authAPI } from '../../services/api';
import LoadingSpinner from '../../components/common/LoadingSpinner';

const VerifyEmail = () => {
  const { token } = useParams();
  const [status, setStatus] = useState('loading'); // loading | success | error
  const [message, setMessage] = useState('');

  useEffect(() => {
    authAPI.verifyEmail(token)
      .then(() => setStatus('success'))
      .catch((err) => {
        setStatus('error');
        setMessage(err.response?.data?.message || 'Verification failed');
      });
  }, [token]);

  return (
    <div className="min-h-[80vh] flex items-center justify-center px-4">
      <div className="w-full max-w-md text-center">
        <div className="w-16 h-16 bg-gradient-to-br from-primary-600 to-secondary-600 rounded-2xl flex items-center justify-center mx-auto mb-6">
          <FiCamera size={28} className="text-white" />
        </div>

        {status === 'loading' && (
          <>
            <h1 className="text-2xl font-bold text-white mb-4">Verifying your email...</h1>
            <LoadingSpinner />
          </>
        )}

        {status === 'success' && (
          <div className="card p-8">
            <div className="w-16 h-16 bg-green-900/30 border border-green-700 rounded-full flex items-center justify-center mx-auto mb-4">
              <FiCheck size={28} className="text-green-400" />
            </div>
            <h1 className="text-2xl font-bold text-white mb-2">Email Verified!</h1>
            <p className="text-gray-400 mb-6">Your email has been successfully verified. You can now access all features.</p>
            <Link to="/" className="btn-primary w-full block text-center">Go to Home</Link>
          </div>
        )}

        {status === 'error' && (
          <div className="card p-8">
            <div className="w-16 h-16 bg-red-900/30 border border-red-700 rounded-full flex items-center justify-center mx-auto mb-4">
              <FiX size={28} className="text-red-400" />
            </div>
            <h1 className="text-2xl font-bold text-white mb-2">Verification Failed</h1>
            <p className="text-gray-400 mb-6">{message}</p>
            <Link to="/" className="btn-primary w-full block text-center">Go to Home</Link>
          </div>
        )}
      </div>
    </div>
  );
};

export default VerifyEmail;
