import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { FiMapPin, FiStar, FiCamera, FiCheck, FiInstagram, FiGlobe, FiFacebook, FiMessageSquare, FiClock, FiAward, FiImage } from 'react-icons/fi';
import { photographerAPI, reviewAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';
import LoadingSpinner from '../components/common/LoadingSpinner';
import StarRating from '../components/common/StarRating';

const PhotographerProfile = () => {
  const { id } = useParams();
  const { isAuthenticated, user } = useAuth();
  const [photographer, setPhotographer] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('portfolio');
  const [selectedPhoto, setSelectedPhoto] = useState(null);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [photoRes, reviewRes] = await Promise.all([
          photographerAPI.getById(id),
          reviewAPI.getPhotographerReviews(id),
        ]);
        setPhotographer(photoRes.data.data);
        setReviews(reviewRes.data.data);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [id]);

  if (loading) return <LoadingSpinner fullScreen />;
  if (!photographer) return (
    <div className="text-center py-24 text-gray-400">
      <FiCamera size={48} className="mx-auto mb-4 opacity-30" />
      <p>Photographer not found</p>
    </div>
  );

  const { user: pUser, bio, tagline, specializations, experience, ratings, location, packages, portfolio, socialLinks, stats, isVerified, languages } = photographer;

  const tabs = [
    { key: 'portfolio', label: 'Portfolio', icon: FiImage },
    { key: 'packages', label: 'Packages', icon: FiAward },
    { key: 'reviews', label: `Reviews (${ratings?.count || 0})`, icon: FiStar },
  ];

  return (
    <div className="page-container py-8">
      {/* Header */}
      <div className="relative mb-8">
        {/* Cover */}
        <div className="h-64 rounded-2xl overflow-hidden bg-gradient-to-r from-primary-900 to-secondary-900">
          {portfolio?.[0]?.url && (
            <img src={portfolio[0].url} alt="cover" className="w-full h-full object-cover opacity-50" />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-dark-950/90 via-dark-950/30 to-transparent rounded-2xl" />
        </div>

        <div className="absolute bottom-0 left-8 transform translate-y-1/2">
          {pUser?.avatar?.url ? (
            <img src={pUser.avatar.url} alt={pUser.name} className="w-24 h-24 rounded-2xl object-cover ring-4 ring-dark-950 shadow-2xl" />
          ) : (
            <div className="w-24 h-24 rounded-2xl bg-gradient-to-br from-primary-600 to-secondary-600 ring-4 ring-dark-950 flex items-center justify-center text-4xl font-bold text-white shadow-2xl">
              {pUser?.name?.charAt(0)}
            </div>
          )}
        </div>
      </div>

      {/* Profile info */}
      <div className="mt-14 flex flex-col md:flex-row md:items-start md:justify-between gap-6 mb-8">
        <div className="flex-1">
          <div className="flex items-center gap-3 flex-wrap">
            <h1 className="text-3xl font-display font-bold text-white">{pUser?.name}</h1>
            {isVerified && (
              <span className="flex items-center gap-1 bg-primary-600/20 text-primary-400 border border-primary-600/30 px-3 py-1 rounded-full text-sm">
                <FiCheck size={12} /> Verified Pro
              </span>
            )}
          </div>
          {tagline && <p className="text-gray-400 mt-1 text-lg">{tagline}</p>}

          <div className="flex flex-wrap gap-4 mt-4">
            {location?.city && (
              <span className="flex items-center gap-1.5 text-sm text-gray-400">
                <FiMapPin size={14} className="text-primary-500" />
                {location.city}{location.state && `, ${location.state}`}
              </span>
            )}
            <span className="flex items-center gap-1.5 text-sm text-gray-400">
              <FiStar size={14} className="text-yellow-400 fill-yellow-400" />
              <span className="font-medium text-white">{ratings?.average?.toFixed(1) || '—'}</span>
              <span>({ratings?.count || 0} reviews)</span>
            </span>
            {experience > 0 && (
              <span className="flex items-center gap-1.5 text-sm text-gray-400">
                <FiAward size={14} className="text-primary-500" />
                {experience} years experience
              </span>
            )}
            <span className="flex items-center gap-1.5 text-sm text-gray-400">
              <FiCamera size={14} className="text-primary-500" />
              {stats?.completedBookings || 0} shoots completed
            </span>
          </div>

          {/* Specializations */}
          {specializations?.length > 0 && (
            <div className="flex flex-wrap gap-2 mt-4">
              {specializations.map((s) => (
                <span key={s} className="badge-primary capitalize">{s}</span>
              ))}
            </div>
          )}
        </div>

        {/* Actions */}
        <div className="flex flex-col gap-3 min-w-48">
          {isAuthenticated && user?.role === 'client' ? (
            <Link to={`/book/${id}`} className="btn-primary text-center">
              Book Now
            </Link>
          ) : !isAuthenticated ? (
            <Link to="/login" className="btn-primary text-center">
              Login to Book
            </Link>
          ) : null}

          {isAuthenticated && (
            <Link
              to={`/messages?recipient=${pUser?._id}`}
              className="btn-secondary text-center flex items-center justify-center gap-2"
            >
              <FiMessageSquare size={16} /> Message
            </Link>
          )}

          {/* Social links */}
          <div className="flex gap-2 justify-center mt-2">
            {socialLinks?.instagram && (
              <a href={socialLinks.instagram} target="_blank" rel="noreferrer" className="p-2 glass rounded-lg text-gray-400 hover:text-pink-400 transition-colors">
                <FiInstagram size={18} />
              </a>
            )}
            {socialLinks?.website && (
              <a href={socialLinks.website} target="_blank" rel="noreferrer" className="p-2 glass rounded-lg text-gray-400 hover:text-blue-400 transition-colors">
                <FiGlobe size={18} />
              </a>
            )}
            {socialLinks?.facebook && (
              <a href={socialLinks.facebook} target="_blank" rel="noreferrer" className="p-2 glass rounded-lg text-gray-400 hover:text-blue-600 transition-colors">
                <FiFacebook size={18} />
              </a>
            )}
          </div>
        </div>
      </div>

      {/* Bio */}
      {bio && (
        <div className="card p-6 mb-8">
          <h2 className="text-lg font-semibold text-white mb-3">About</h2>
          <p className="text-gray-300 leading-relaxed">{bio}</p>
          {languages?.length > 0 && (
            <p className="text-sm text-gray-400 mt-3">Languages: {languages.join(', ')}</p>
          )}
        </div>
      )}

      {/* Tabs */}
      <div className="flex gap-1 bg-dark-900 p-1 rounded-xl mb-6 overflow-x-auto">
        {tabs.map(({ key, label, icon: Icon }) => (
          <button
            key={key}
            onClick={() => setActiveTab(key)}
            className={`flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-medium whitespace-nowrap transition-all flex-1 justify-center ${
              activeTab === key ? 'bg-primary-600 text-white shadow-lg' : 'text-gray-400 hover:text-white'
            }`}
          >
            <Icon size={14} /> {label}
          </button>
        ))}
      </div>

      {/* Tab content */}
      {activeTab === 'portfolio' && (
        <div>
          {portfolio?.length > 0 ? (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
              {portfolio.map((photo) => (
                <div
                  key={photo._id}
                  className="aspect-square rounded-xl overflow-hidden cursor-pointer group relative"
                  onClick={() => setSelectedPhoto(photo)}
                >
                  <img src={photo.url} alt={photo.caption} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
                  <div className="absolute inset-0 bg-black/0 group-hover:bg-black/30 transition-all flex items-end p-2">
                    {photo.caption && (
                      <p className="text-white text-xs opacity-0 group-hover:opacity-100 transition-opacity bg-black/50 px-2 py-1 rounded">
                        {photo.caption}
                      </p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-16 text-gray-500">
              <FiImage size={40} className="mx-auto mb-4 opacity-30" />
              <p>No portfolio photos yet</p>
            </div>
          )}
        </div>
      )}

      {activeTab === 'packages' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {packages?.length > 0 ? packages.map((pkg) => (
            <div key={pkg._id} className="card p-6 hover:border-primary-600 transition-all">
              <div className="flex justify-between items-start mb-4">
                <h3 className="text-xl font-bold text-white">{pkg.name}</h3>
                <span className="text-2xl font-bold gradient-text">${pkg.price}</span>
              </div>
              <p className="text-gray-400 text-sm mb-4">{pkg.description}</p>
              <div className="flex items-center gap-2 text-sm text-gray-400 mb-4">
                <FiClock size={14} className="text-primary-500" />
                {pkg.duration >= 60 ? `${Math.floor(pkg.duration/60)}h ${pkg.duration%60 > 0 ? `${pkg.duration%60}m` : ''}` : `${pkg.duration}m`}
              </div>
              {pkg.deliverables?.length > 0 && (
                <ul className="space-y-1.5">
                  {pkg.deliverables.map((d, i) => (
                    <li key={i} className="flex items-center gap-2 text-sm text-gray-300">
                      <FiCheck size={12} className="text-primary-500 flex-shrink-0" /> {d}
                    </li>
                  ))}
                </ul>
              )}
              {isAuthenticated && user?.role === 'client' && (
                <Link to={`/book/${id}?package=${pkg._id}`} className="btn-primary w-full mt-5 text-center block">
                  Book This Package
                </Link>
              )}
            </div>
          )) : (
            <div className="col-span-3 text-center py-16 text-gray-500">
              <p>No packages available yet</p>
            </div>
          )}
        </div>
      )}

      {activeTab === 'reviews' && (
        <div className="space-y-4">
          {reviews.length > 0 ? reviews.map((review) => (
            <div key={review._id} className="card p-6">
              <div className="flex items-start gap-4">
                {review.client?.avatar?.url ? (
                  <img src={review.client.avatar.url} alt={review.client.name} className="w-11 h-11 rounded-full object-cover flex-shrink-0" />
                ) : (
                  <div className="w-11 h-11 rounded-full bg-gradient-to-br from-primary-600 to-secondary-600 flex items-center justify-center text-white font-bold flex-shrink-0">
                    {review.client?.name?.charAt(0)}
                  </div>
                )}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-3 flex-wrap">
                    <span className="font-medium text-white">{review.client?.name}</span>
                    <StarRating rating={review.ratings?.overall} size={12} />
                    <span className="text-xs text-gray-500">{new Date(review.createdAt).toLocaleDateString()}</span>
                  </div>
                  {review.title && <p className="font-medium text-gray-200 mt-1">{review.title}</p>}
                  <p className="text-gray-300 text-sm mt-1 leading-relaxed">{review.comment}</p>
                  {review.reply?.text && (
                    <div className="mt-3 pl-4 border-l-2 border-primary-600/50">
                      <p className="text-xs text-primary-400 font-medium mb-1">Photographer Reply</p>
                      <p className="text-gray-400 text-sm">{review.reply.text}</p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )) : (
            <div className="text-center py-16 text-gray-500">
              <FiStar size={40} className="mx-auto mb-4 opacity-30" />
              <p>No reviews yet</p>
            </div>
          )}
        </div>
      )}

      {/* Photo lightbox */}
      {selectedPhoto && (
        <div className="fixed inset-0 z-50 bg-black/90 flex items-center justify-center p-4" onClick={() => setSelectedPhoto(null)}>
          <img src={selectedPhoto.url} alt={selectedPhoto.caption} className="max-w-full max-h-full rounded-xl shadow-2xl" />
        </div>
      )}
    </div>
  );
};

export default PhotographerProfile;
