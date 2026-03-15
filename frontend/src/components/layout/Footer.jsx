import { Link } from 'react-router-dom';
import { FiCamera, FiInstagram, FiTwitter, FiFacebook, FiMail } from 'react-icons/fi';

const Footer = () => {
  return (
    <footer className="bg-dark-950 border-t border-dark-800 mt-20">
      <div className="page-container py-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          {/* Brand */}
          <div className="col-span-1 md:col-span-2">
            <Link to="/" className="flex items-center gap-2 mb-4">
              <div className="w-9 h-9 bg-gradient-to-br from-primary-600 to-secondary-600 rounded-xl flex items-center justify-center">
                <FiCamera className="text-white text-lg" />
              </div>
              <span className="text-xl font-display font-bold gradient-text">Snappshoot</span>
            </Link>
            <p className="text-gray-400 text-sm leading-relaxed max-w-xs">
              Connect with talented photographers for weddings, portraits, events, and more.
              Your perfect shot is just a click away.
            </p>
            <div className="flex gap-4 mt-4">
              {[FiInstagram, FiTwitter, FiFacebook, FiMail].map((Icon, i) => (
                <a key={i} href="#" className="p-2 text-gray-500 hover:text-primary-400 hover:bg-dark-800 rounded-lg transition-colors">
                  <Icon size={18} />
                </a>
              ))}
            </div>
          </div>

          {/* Links */}
          <div>
            <h3 className="text-sm font-semibold text-white mb-4 uppercase tracking-wider">Platform</h3>
            <ul className="space-y-2">
              {[
                { label: 'Find Photographers', to: '/photographers' },
                { label: 'How It Works', to: '/#how-it-works' },
                { label: 'Pricing', to: '/#pricing' },
                { label: 'Blog', to: '#' },
              ].map(({ label, to }) => (
                <li key={label}>
                  <Link to={to} className="text-sm text-gray-400 hover:text-white transition-colors">{label}</Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-white mb-4 uppercase tracking-wider">Support</h3>
            <ul className="space-y-2">
              {[
                { label: 'Help Center', to: '#' },
                { label: 'Contact Us', to: '#' },
                { label: 'Privacy Policy', to: '#' },
                { label: 'Terms of Service', to: '#' },
              ].map(({ label, to }) => (
                <li key={label}>
                  <Link to={to} className="text-sm text-gray-400 hover:text-white transition-colors">{label}</Link>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="border-t border-dark-800 mt-10 pt-6 flex flex-col md:flex-row items-center justify-between gap-4">
          <p className="text-sm text-gray-500">© {new Date().getFullYear()} Snappshoot. All rights reserved.</p>
          <p className="text-sm text-gray-500">Made with ❤️ for photographers everywhere</p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
