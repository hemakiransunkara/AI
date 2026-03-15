import { useState, useEffect, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import { FiFilter, FiSearch, FiX, FiCamera, FiSliders } from 'react-icons/fi';
import { photographerAPI } from '../services/api';
import PhotographerCard from '../components/photographer/PhotographerCard';
import LoadingSpinner from '../components/common/LoadingSpinner';

const SPECIALIZATIONS = ['wedding', 'portrait', 'event', 'product', 'real-estate', 'family', 'corporate', 'other'];
const SORT_OPTIONS = [
  { value: '', label: 'Recommended' },
  { value: 'rating', label: 'Highest Rated' },
  { value: 'price_asc', label: 'Price: Low to High' },
  { value: 'price_desc', label: 'Price: High to Low' },
  { value: 'experience', label: 'Most Experienced' },
];

const Photographers = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const [photographers, setPhotographers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [pagination, setPagination] = useState({});
  const [showFilters, setShowFilters] = useState(false);
  const [page, setPage] = useState(1);

  const [filters, setFilters] = useState({
    city: searchParams.get('city') || '',
    specialization: searchParams.get('specialization') || '',
    minPrice: '',
    maxPrice: '',
    minRating: '',
    sort: '',
  });

  const fetchPhotographers = useCallback(async (pageNum = 1, reset = true) => {
    try {
      setLoading(true);
      const params = { page: pageNum, limit: 12, ...filters };
      Object.keys(params).forEach((k) => !params[k] && delete params[k]);

      const { data } = await photographerAPI.getAll(params);

      if (reset) {
        setPhotographers(data.data);
      } else {
        setPhotographers((prev) => [...prev, ...data.data]);
      }
      setPagination(data.pagination);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    setPage(1);
    fetchPhotographers(1, true);
  }, [fetchPhotographers]);

  const handleFilterChange = (key, value) => {
    setFilters((prev) => ({ ...prev, [key]: value }));
  };

  const clearFilters = () => {
    setFilters({ city: '', specialization: '', minPrice: '', maxPrice: '', minRating: '', sort: '' });
    setSearchParams({});
  };

  const loadMore = () => {
    const nextPage = page + 1;
    setPage(nextPage);
    fetchPhotographers(nextPage, false);
  };

  const activeFilterCount = Object.values(filters).filter(Boolean).length;

  return (
    <div className="page-container py-8">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-display font-bold text-white mb-2">Find Photographers</h1>
        <p className="text-gray-400">
          {pagination.total !== undefined ? `${pagination.total} photographers available` : 'Discover talented photographers'}
        </p>
      </div>

      {/* Search & Filter bar */}
      <div className="flex flex-col md:flex-row gap-4 mb-6">
        <div className="flex-1 relative">
          <FiSearch className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
          <input
            type="text"
            value={filters.city}
            onChange={(e) => handleFilterChange('city', e.target.value)}
            placeholder="Search by city..."
            className="input-field pl-11"
          />
        </div>
        <select
          value={filters.sort}
          onChange={(e) => handleFilterChange('sort', e.target.value)}
          className="input-field md:w-52"
        >
          {SORT_OPTIONS.map(({ value, label }) => (
            <option key={value} value={value}>{label}</option>
          ))}
        </select>
        <button
          onClick={() => setShowFilters(!showFilters)}
          className={`flex items-center gap-2 px-4 py-3 rounded-xl border transition-all ${
            showFilters || activeFilterCount > 0
              ? 'bg-primary-600/20 border-primary-600 text-primary-400'
              : 'bg-dark-800 border-dark-600 text-gray-300 hover:border-primary-600'
          }`}
        >
          <FiSliders size={18} />
          Filters
          {activeFilterCount > 0 && (
            <span className="w-5 h-5 bg-primary-600 text-white text-xs rounded-full flex items-center justify-center">
              {activeFilterCount}
            </span>
          )}
        </button>
        {activeFilterCount > 0 && (
          <button onClick={clearFilters} className="flex items-center gap-2 px-4 py-3 text-gray-400 hover:text-white transition-colors">
            <FiX size={16} /> Clear
          </button>
        )}
      </div>

      {/* Advanced filters */}
      {showFilters && (
        <div className="card p-5 mb-6 animate-slide-down">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <label className="label">Specialization</label>
              <select
                value={filters.specialization}
                onChange={(e) => handleFilterChange('specialization', e.target.value)}
                className="input-field"
              >
                <option value="">All Specializations</option>
                {SPECIALIZATIONS.map((s) => (
                  <option key={s} value={s} className="capitalize">{s.charAt(0).toUpperCase() + s.slice(1)}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="label">Min Rating</label>
              <select
                value={filters.minRating}
                onChange={(e) => handleFilterChange('minRating', e.target.value)}
                className="input-field"
              >
                <option value="">Any Rating</option>
                {[4.5, 4, 3.5, 3].map((r) => (
                  <option key={r} value={r}>⭐ {r}+</option>
                ))}
              </select>
            </div>
            <div>
              <label className="label">Min Price ($)</label>
              <input
                type="number"
                value={filters.minPrice}
                onChange={(e) => handleFilterChange('minPrice', e.target.value)}
                placeholder="0"
                className="input-field"
                min="0"
              />
            </div>
            <div>
              <label className="label">Max Price ($)</label>
              <input
                type="number"
                value={filters.maxPrice}
                onChange={(e) => handleFilterChange('maxPrice', e.target.value)}
                placeholder="No limit"
                className="input-field"
                min="0"
              />
            </div>
          </div>
        </div>
      )}

      {/* Specialization quick filter */}
      <div className="flex flex-wrap gap-2 mb-6">
        <button
          onClick={() => handleFilterChange('specialization', '')}
          className={`px-4 py-1.5 rounded-full text-sm font-medium transition-all ${
            !filters.specialization ? 'bg-primary-600 text-white' : 'bg-dark-800 text-gray-400 hover:text-white'
          }`}
        >
          All
        </button>
        {SPECIALIZATIONS.slice(0, 6).map((s) => (
          <button
            key={s}
            onClick={() => handleFilterChange('specialization', filters.specialization === s ? '' : s)}
            className={`px-4 py-1.5 rounded-full text-sm font-medium capitalize transition-all ${
              filters.specialization === s ? 'bg-primary-600 text-white' : 'bg-dark-800 text-gray-400 hover:text-white'
            }`}
          >
            {s}
          </button>
        ))}
      </div>

      {/* Results */}
      {loading && page === 1 ? (
        <LoadingSpinner />
      ) : photographers.length === 0 ? (
        <div className="text-center py-24 text-gray-500">
          <FiCamera size={48} className="mx-auto mb-4 opacity-30" />
          <h3 className="text-lg font-medium text-gray-400 mb-2">No photographers found</h3>
          <p className="text-sm mb-6">Try adjusting your filters or search in a different city</p>
          <button onClick={clearFilters} className="btn-outline text-sm py-2">Clear Filters</button>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {photographers.map((p) => (
              <PhotographerCard key={p._id} photographer={p} />
            ))}
          </div>

          {/* Load more */}
          {pagination.page < pagination.pages && (
            <div className="text-center mt-10">
              {loading ? (
                <LoadingSpinner size="sm" />
              ) : (
                <button onClick={loadMore} className="btn-secondary">
                  Load More Photographers
                </button>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default Photographers;
