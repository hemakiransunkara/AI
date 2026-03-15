import { Link } from 'react-router-dom';
import { FiCamera, FiArrowLeft } from 'react-icons/fi';

const NotFound = () => {
  return (
    <div className="min-h-[70vh] flex flex-col items-center justify-center text-center px-4">
      <div className="w-24 h-24 bg-gradient-to-br from-primary-600/20 to-secondary-600/20 border border-primary-700/30 rounded-3xl flex items-center justify-center mb-6">
        <FiCamera size={36} className="text-primary-400 opacity-50" />
      </div>
      <h1 className="text-8xl font-display font-bold gradient-text mb-4">404</h1>
      <h2 className="text-2xl font-semibold text-white mb-3">Page Not Found</h2>
      <p className="text-gray-400 max-w-md mb-8">
        Looks like this shot didn't develop. The page you're looking for doesn't exist or has been moved.
      </p>
      <Link to="/" className="btn-primary flex items-center gap-2">
        <FiArrowLeft size={16} /> Back to Home
      </Link>
    </div>
  );
};

export default NotFound;
