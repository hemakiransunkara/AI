import { Link } from 'react-router-dom';
import { FiMapPin, FiStar, FiCamera, FiCheck } from 'react-icons/fi';
import StarRating from '../common/StarRating';

const PhotographerCard = ({ photographer }) => {
  const { _id, user, tagline, specializations, ratings, location, packages, portfolio, isVerified } = photographer;

  const coverPhoto = portfolio?.find((p) => p.featured)?.url || portfolio?.[0]?.url;
  const startingPrice = packages?.length > 0 ? Math.min(...packages.map((p) => p.price)) : null;

  return (
    <Link to={`/photographers/${_id}`} className="card group cursor-pointer block">
      {/* Cover photo */}
      <div className="relative h-52 overflow-hidden bg-dark-800">
        {coverPhoto ? (
          <img
            src={coverPhoto}
            alt={user?.name}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center">
            <FiCamera size={40} className="text-dark-600" />
          </div>
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-dark-950/80 via-transparent to-transparent" />

        {/* Verified badge */}
        {isVerified && (
          <div className="absolute top-3 right-3 bg-primary-600/90 backdrop-blur-sm text-white text-xs px-2 py-1 rounded-full flex items-center gap-1 font-medium">
            <FiCheck size={10} /> Verified
          </div>
        )}

        {/* Avatar */}
        <div className="absolute bottom-0 left-4 transform translate-y-1/2">
          {user?.avatar?.url ? (
            <img
              src={user.avatar.url}
              alt={user.name}
              className="w-14 h-14 rounded-full object-cover ring-4 ring-dark-900 shadow-lg"
            />
          ) : (
            <div className="w-14 h-14 rounded-full bg-gradient-to-br from-primary-600 to-secondary-600 ring-4 ring-dark-900 flex items-center justify-center text-white text-xl font-bold shadow-lg">
              {user?.name?.charAt(0)}
            </div>
          )}
        </div>
      </div>

      {/* Content */}
      <div className="p-4 pt-9">
        <div className="flex items-start justify-between">
          <div>
            <h3 className="font-semibold text-white group-hover:text-primary-400 transition-colors">{user?.name}</h3>
            {location?.city && (
              <p className="text-xs text-gray-400 flex items-center gap-1 mt-0.5">
                <FiMapPin size={10} /> {location.city}{location.state && `, ${location.state}`}
              </p>
            )}
          </div>
          <div className="flex items-center gap-1 text-right">
            <FiStar size={12} className="text-yellow-400 fill-yellow-400" />
            <span className="text-sm font-medium text-white">{ratings?.average?.toFixed(1) || '—'}</span>
            <span className="text-xs text-gray-500">({ratings?.count || 0})</span>
          </div>
        </div>

        {tagline && <p className="text-xs text-gray-400 mt-2 line-clamp-2">{tagline}</p>}

        {/* Specializations */}
        {specializations?.length > 0 && (
          <div className="flex flex-wrap gap-1.5 mt-3">
            {specializations.slice(0, 3).map((spec) => (
              <span key={spec} className="badge-primary text-xs capitalize">{spec}</span>
            ))}
            {specializations.length > 3 && (
              <span className="badge bg-dark-700 text-gray-400 text-xs">+{specializations.length - 3}</span>
            )}
          </div>
        )}

        {/* Price */}
        <div className="mt-4 pt-3 border-t border-dark-700 flex items-center justify-between">
          <div>
            {startingPrice !== null ? (
              <p className="text-sm text-gray-400">
                From <span className="text-white font-semibold">${startingPrice}</span>
              </p>
            ) : (
              <p className="text-sm text-gray-500">Contact for pricing</p>
            )}
          </div>
          <div className="flex items-center gap-1">
            {portfolio?.slice(0, 3).map((p, i) => (
              <img key={i} src={p.url} alt="" className="w-8 h-8 rounded object-cover opacity-80" />
            ))}
            {portfolio?.length > 3 && (
              <div className="w-8 h-8 rounded bg-dark-700 flex items-center justify-center text-xs text-gray-400">
                +{portfolio.length - 3}
              </div>
            )}
          </div>
        </div>
      </div>
    </Link>
  );
};

export default PhotographerCard;
