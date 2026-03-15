import { useState, useRef, useEffect } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { FiCamera, FiMenu, FiX, FiMessageSquare, FiChevronDown, FiUser, FiSettings, FiLogOut, FiGrid } from 'react-icons/fi';
import { useAuth } from '../../context/AuthContext';

const Navbar = () => {
  const { user, isAuthenticated, logout } = useAuth();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const dropdownRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleLogout = async () => {
    await logout();
    navigate('/');
    setDropdownOpen(false);
  };

  const getDashboardLink = () => {
    if (user?.role === 'admin') return '/admin';
    if (user?.role === 'photographer') return '/photographer';
    return '/dashboard';
  };

  return (
    <nav className="sticky top-0 z-50 bg-dark-950/90 backdrop-blur-md border-b border-dark-800">
      <div className="page-container">
        <div className="flex items-center justify-between h-16">
          {/* Logo */}
          <Link to="/" className="flex items-center gap-2 group">
            <div className="w-9 h-9 bg-gradient-to-br from-primary-600 to-secondary-600 rounded-xl flex items-center justify-center shadow-lg shadow-primary-900/50 group-hover:shadow-primary-900/70 transition-all">
              <FiCamera className="text-white text-lg" />
            </div>
            <span className="text-xl font-display font-bold gradient-text">Snappshoot</span>
          </Link>

          {/* Desktop nav */}
          <div className="hidden md:flex items-center gap-6">
            <NavLink to="/photographers" className={({ isActive }) =>
              `text-sm font-medium transition-colors ${isActive ? 'text-primary-400' : 'text-gray-400 hover:text-white'}`
            }>
              Photographers
            </NavLink>

            {isAuthenticated ? (
              <div className="flex items-center gap-3">
                <Link to="/messages" className="relative p-2 text-gray-400 hover:text-white transition-colors rounded-lg hover:bg-dark-800">
                  <FiMessageSquare size={20} />
                </Link>

                <div ref={dropdownRef} className="relative">
                  <button
                    onClick={() => setDropdownOpen(!dropdownOpen)}
                    className="flex items-center gap-2 p-1.5 rounded-xl hover:bg-dark-800 transition-colors"
                  >
                    {user?.avatar?.url ? (
                      <img src={user.avatar.url} alt={user.name} className="w-8 h-8 rounded-full object-cover ring-2 ring-primary-600/50" />
                    ) : (
                      <div className="w-8 h-8 rounded-full bg-gradient-to-br from-primary-600 to-secondary-600 flex items-center justify-center text-white text-sm font-bold">
                        {user?.name?.charAt(0)}
                      </div>
                    )}
                    <span className="text-sm font-medium text-gray-200 hidden lg:block">{user?.name}</span>
                    <FiChevronDown size={14} className={`text-gray-400 transition-transform ${dropdownOpen ? 'rotate-180' : ''}`} />
                  </button>

                  {dropdownOpen && (
                    <div className="absolute right-0 mt-2 w-52 glass rounded-xl shadow-2xl shadow-black/50 animate-slide-down overflow-hidden">
                      <div className="px-4 py-3 border-b border-dark-700">
                        <p className="text-sm font-medium text-white">{user?.name}</p>
                        <p className="text-xs text-gray-400 truncate">{user?.email}</p>
                        <span className="badge-primary mt-1 capitalize">{user?.role}</span>
                      </div>
                      <div className="py-1">
                        <Link to={getDashboardLink()} onClick={() => setDropdownOpen(false)}
                          className="flex items-center gap-3 px-4 py-2.5 text-sm text-gray-300 hover:bg-white/5 hover:text-white transition-colors">
                          <FiGrid size={16} /> Dashboard
                        </Link>
                        <Link to="/messages" onClick={() => setDropdownOpen(false)}
                          className="flex items-center gap-3 px-4 py-2.5 text-sm text-gray-300 hover:bg-white/5 hover:text-white transition-colors">
                          <FiMessageSquare size={16} /> Messages
                        </Link>
                        <Link to="/settings" onClick={() => setDropdownOpen(false)}
                          className="flex items-center gap-3 px-4 py-2.5 text-sm text-gray-300 hover:bg-white/5 hover:text-white transition-colors">
                          <FiSettings size={16} /> Settings
                        </Link>
                        <button onClick={handleLogout}
                          className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-red-400 hover:bg-red-900/20 transition-colors">
                          <FiLogOut size={16} /> Logout
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <div className="flex items-center gap-3">
                <Link to="/login" className="btn-secondary py-2 px-4 text-sm">Sign In</Link>
                <Link to="/register" className="btn-primary py-2 px-4 text-sm">Get Started</Link>
              </div>
            )}
          </div>

          {/* Mobile menu button */}
          <button onClick={() => setMenuOpen(!menuOpen)} className="md:hidden p-2 text-gray-400 hover:text-white transition-colors">
            {menuOpen ? <FiX size={24} /> : <FiMenu size={24} />}
          </button>
        </div>

        {/* Mobile menu */}
        {menuOpen && (
          <div className="md:hidden py-4 border-t border-dark-800 animate-slide-down">
            <div className="flex flex-col gap-2">
              <Link to="/photographers" onClick={() => setMenuOpen(false)} className="px-4 py-2 text-gray-300 hover:text-white hover:bg-dark-800 rounded-lg transition-colors">
                Photographers
              </Link>
              {isAuthenticated ? (
                <>
                  <Link to={getDashboardLink()} onClick={() => setMenuOpen(false)} className="px-4 py-2 text-gray-300 hover:text-white hover:bg-dark-800 rounded-lg transition-colors">
                    Dashboard
                  </Link>
                  <Link to="/messages" onClick={() => setMenuOpen(false)} className="px-4 py-2 text-gray-300 hover:text-white hover:bg-dark-800 rounded-lg transition-colors">
                    Messages
                  </Link>
                  <Link to="/settings" onClick={() => setMenuOpen(false)} className="px-4 py-2 text-gray-300 hover:text-white hover:bg-dark-800 rounded-lg transition-colors">
                    Settings
                  </Link>
                  <button onClick={() => { handleLogout(); setMenuOpen(false); }} className="px-4 py-2 text-red-400 hover:bg-red-900/20 rounded-lg transition-colors text-left">
                    Logout
                  </button>
                </>
              ) : (
                <div className="flex gap-3 px-4 pt-2">
                  <Link to="/login" onClick={() => setMenuOpen(false)} className="btn-secondary py-2 px-4 text-sm flex-1 text-center">Sign In</Link>
                  <Link to="/register" onClick={() => setMenuOpen(false)} className="btn-primary py-2 px-4 text-sm flex-1 text-center">Get Started</Link>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </nav>
  );
};

export default Navbar;
