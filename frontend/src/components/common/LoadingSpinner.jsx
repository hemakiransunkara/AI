import { FiCamera } from 'react-icons/fi';

const LoadingSpinner = ({ fullScreen = false, size = 'md' }) => {
  const sizes = { sm: 'w-5 h-5', md: 'w-8 h-8', lg: 'w-12 h-12' };

  if (fullScreen) {
    return (
      <div className="fixed inset-0 bg-dark-950 flex flex-col items-center justify-center z-50">
        <div className="relative">
          <div className="w-16 h-16 border-4 border-dark-700 border-t-primary-600 rounded-full animate-spin" />
          <div className="absolute inset-0 flex items-center justify-center">
            <FiCamera className="text-primary-500 text-xl" />
          </div>
        </div>
        <p className="mt-4 text-gray-400 text-sm animate-pulse">Loading Snappshoot...</p>
      </div>
    );
  }

  return (
    <div className="flex items-center justify-center p-4">
      <div className={`${sizes[size]} border-2 border-dark-600 border-t-primary-600 rounded-full animate-spin`} />
    </div>
  );
};

export default LoadingSpinner;
