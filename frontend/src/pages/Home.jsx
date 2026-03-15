import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { FiSearch, FiMapPin, FiArrowRight, FiCamera, FiStar, FiCheck, FiShield, FiZap, FiHeart } from 'react-icons/fi';
import { photographerAPI } from '../services/api';
import PhotographerCard from '../components/photographer/PhotographerCard';
import LoadingSpinner from '../components/common/LoadingSpinner';

const CATEGORIES = [
  { label: 'Wedding', icon: '💍', value: 'wedding' },
  { label: 'Portrait', icon: '🎭', value: 'portrait' },
  { label: 'Events', icon: '🎉', value: 'event' },
  { label: 'Product', icon: '📦', value: 'product' },
  { label: 'Family', icon: '👨‍👩‍👧', value: 'family' },
  { label: 'Corporate', icon: '💼', value: 'corporate' },
];

const FEATURES = [
  { icon: FiShield, title: 'Verified Professionals', desc: 'All photographers are vetted and verified for quality' },
  { icon: FiZap, title: 'Instant Booking', desc: 'Book in minutes with real-time availability' },
  { icon: FiHeart, title: 'Satisfaction Guaranteed', desc: 'Love your photos or we will make it right' },
  { icon: FiStar, title: 'Top Rated', desc: 'Read genuine reviews from real clients' },
];

const HOW_IT_WORKS = [
  { step: '01', title: 'Search & Filter', desc: 'Browse photographers by location, style, and price range' },
  { step: '02', title: 'View Portfolios', desc: 'Explore their work, read reviews, and compare packages' },
  { step: '03', title: 'Book & Pay Securely', desc: 'Select your package, pick a date, and pay safely online' },
  { step: '04', title: 'Get Your Photos', desc: 'Receive beautifully edited photos delivered digitally' },
];

const Home = () => {
  const navigate = useNavigate();
  const [searchCity, setSearchCity] = useState('');
  const [featured, setFeatured] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    photographerAPI.getFeatured()
      .then(({ data }) => setFeatured(data.data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const handleSearch = (e) => {
    e.preventDefault();
    navigate(`/photographers${searchCity ? `?city=${encodeURIComponent(searchCity)}` : ''}`);
  };

  return (
    <div>
      {/* Hero Section */}
      <section className="relative overflow-hidden py-24 md:py-36">
        {/* Background gradient blobs */}
        <div className="absolute top-0 left-1/4 w-96 h-96 bg-primary-600/20 rounded-full blur-3xl -translate-y-1/2" />
        <div className="absolute bottom-0 right-1/4 w-96 h-96 bg-secondary-600/20 rounded-full blur-3xl translate-y-1/2" />

        <div className="page-container relative z-10">
          <div className="text-center max-w-4xl mx-auto">
            <div className="inline-flex items-center gap-2 glass px-4 py-2 rounded-full text-sm text-primary-300 mb-6 animate-fade-in">
              <FiCamera size={14} /> Over 10,000+ Professional Photographers
            </div>

            <h1 className="text-5xl md:text-7xl font-display font-bold text-white leading-tight mb-6 animate-slide-up">
              Find Your Perfect{' '}
              <span className="gradient-text">Photographer</span>
            </h1>

            <p className="text-xl text-gray-400 mb-10 leading-relaxed animate-slide-up">
              Book talented photographers for weddings, portraits, events, and more.
              Professional photos that capture life's beautiful moments.
            </p>

            {/* Search bar */}
            <form onSubmit={handleSearch} className="flex flex-col sm:flex-row gap-3 max-w-2xl mx-auto animate-slide-up">
              <div className="flex-1 relative">
                <FiMapPin className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                <input
                  type="text"
                  value={searchCity}
                  onChange={(e) => setSearchCity(e.target.value)}
                  placeholder="Enter your city..."
                  className="input-field pl-11 h-14 text-base"
                />
              </div>
              <button type="submit" className="btn-primary h-14 px-8 flex items-center justify-center gap-2 whitespace-nowrap">
                <FiSearch size={18} /> Find Photographers
              </button>
            </form>

            {/* Quick categories */}
            <div className="flex flex-wrap justify-center gap-3 mt-8">
              {CATEGORIES.map(({ label, icon, value }) => (
                <Link
                  key={value}
                  to={`/photographers?specialization=${value}`}
                  className="flex items-center gap-2 px-4 py-2 glass rounded-full text-sm text-gray-300 hover:text-white hover:bg-white/10 transition-all"
                >
                  <span>{icon}</span> {label}
                </Link>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="py-16 bg-dark-900/50">
        <div className="page-container">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {FEATURES.map(({ icon: Icon, title, desc }) => (
              <div key={title} className="text-center p-6 glass rounded-2xl hover:bg-white/10 transition-all group">
                <div className="w-12 h-12 bg-gradient-to-br from-primary-600 to-secondary-600 rounded-xl flex items-center justify-center mx-auto mb-4 group-hover:scale-110 transition-transform shadow-lg shadow-primary-900/30">
                  <Icon size={22} className="text-white" />
                </div>
                <h3 className="font-semibold text-white mb-2">{title}</h3>
                <p className="text-sm text-gray-400 leading-relaxed">{desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Featured Photographers */}
      <section className="py-20">
        <div className="page-container">
          <div className="flex items-end justify-between mb-10">
            <div>
              <h2 className="section-title">Featured Photographers</h2>
              <p className="section-subtitle">Discover our top-rated professionals ready to capture your moments</p>
            </div>
            <Link to="/photographers" className="hidden md:flex items-center gap-2 text-primary-400 hover:text-primary-300 transition-colors font-medium">
              View all <FiArrowRight size={16} />
            </Link>
          </div>

          {loading ? (
            <LoadingSpinner />
          ) : featured.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
              {featured.map((photographer) => (
                <PhotographerCard key={photographer._id} photographer={photographer} />
              ))}
            </div>
          ) : (
            <div className="text-center py-16 text-gray-500">
              <FiCamera size={40} className="mx-auto mb-4 opacity-30" />
              <p>No featured photographers yet</p>
            </div>
          )}

          <div className="text-center mt-10">
            <Link to="/photographers" className="btn-outline">
              Browse All Photographers
            </Link>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section id="how-it-works" className="py-20 bg-dark-900/50">
        <div className="page-container">
          <div className="text-center mb-16">
            <h2 className="section-title">How Snappshoot Works</h2>
            <p className="section-subtitle mx-auto">Book your perfect photographer in four simple steps</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-8 relative">
            {/* Connector line */}
            <div className="hidden md:block absolute top-12 left-1/8 right-1/8 h-0.5 bg-gradient-to-r from-primary-600 to-secondary-600 opacity-30" style={{ left: '12.5%', right: '12.5%' }} />

            {HOW_IT_WORKS.map(({ step, title, desc }, i) => (
              <div key={step} className="relative text-center">
                <div className="w-20 h-20 bg-gradient-to-br from-primary-600 to-secondary-600 rounded-2xl flex flex-col items-center justify-center mx-auto mb-4 shadow-xl shadow-primary-900/30">
                  <span className="text-xs text-primary-200 font-medium">STEP</span>
                  <span className="text-2xl font-display font-bold text-white">{step}</span>
                </div>
                <h3 className="text-lg font-semibold text-white mb-2">{title}</h3>
                <p className="text-sm text-gray-400 leading-relaxed">{desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20">
        <div className="page-container">
          <div className="relative overflow-hidden bg-gradient-to-r from-primary-900/50 to-secondary-900/50 border border-primary-700/30 rounded-3xl p-12 text-center">
            <div className="absolute top-0 right-0 w-72 h-72 bg-primary-600/20 rounded-full blur-3xl" />
            <div className="absolute bottom-0 left-0 w-72 h-72 bg-secondary-600/20 rounded-full blur-3xl" />
            <div className="relative z-10">
              <h2 className="text-4xl font-display font-bold text-white mb-4">
                Are you a Photographer?
              </h2>
              <p className="text-lg text-gray-300 mb-8 max-w-xl mx-auto">
                Join thousands of photographers on Snappshoot. Create your profile, showcase your work, and start getting booked today.
              </p>
              <div className="flex flex-col sm:flex-row gap-4 justify-center">
                <Link to="/register?role=photographer" className="btn-primary">
                  Join as Photographer
                </Link>
                <Link to="/photographers" className="btn-secondary">
                  Learn More
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};

export default Home;
