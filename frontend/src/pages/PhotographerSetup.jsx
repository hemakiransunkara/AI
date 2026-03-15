import { useState, useEffect } from 'react';
import { FiUser, FiPackage, FiImage, FiCalendar, FiPlus, FiTrash2, FiSave, FiCheck } from 'react-icons/fi';
import { photographerAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';
import LoadingSpinner from '../components/common/LoadingSpinner';
import toast from 'react-hot-toast';

const SPECIALIZATIONS = ['wedding', 'portrait', 'event', 'product', 'real-estate', 'family', 'corporate', 'other'];
const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

const PhotographerSetup = () => {
  const { user, updateUser } = useAuth();
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('profile');
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);

  const [profileForm, setProfileForm] = useState({
    bio: '', tagline: '', specializations: [], experience: 0,
    equipment: [], languages: [], location: { city: '', state: '', country: '' },
    socialLinks: { instagram: '', website: '', facebook: '' },
  });

  const [newPackage, setNewPackage] = useState({
    name: '', description: '', price: '', duration: '', deliverables: [''],
  });

  useEffect(() => {
    photographerAPI.getMyProfile()
      .then(({ data }) => {
        setProfile(data.data);
        setProfileForm({
          bio: data.data.bio || '',
          tagline: data.data.tagline || '',
          specializations: data.data.specializations || [],
          experience: data.data.experience || 0,
          equipment: data.data.equipment || [],
          languages: data.data.languages || [],
          location: data.data.location || { city: '', state: '', country: '' },
          socialLinks: data.data.socialLinks || { instagram: '', website: '', facebook: '' },
        });
      })
      .catch(() => toast.error('Failed to load profile'))
      .finally(() => setLoading(false));
  }, []);

  const handleSaveProfile = async () => {
    setSaving(true);
    try {
      const { data } = await photographerAPI.updateProfile(profileForm);
      setProfile(data.data);
      toast.success('Profile updated!');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update profile');
    } finally {
      setSaving(false);
    }
  };

  const handleAddPackage = async () => {
    if (!newPackage.name || !newPackage.price || !newPackage.duration) {
      toast.error('Please fill in all required fields');
      return;
    }
    setSaving(true);
    try {
      const { data } = await photographerAPI.addPackage({
        ...newPackage,
        price: parseFloat(newPackage.price),
        duration: parseInt(newPackage.duration),
        deliverables: newPackage.deliverables.filter(Boolean),
      });
      setProfile((prev) => ({ ...prev, packages: data.data }));
      setNewPackage({ name: '', description: '', price: '', duration: '', deliverables: [''] });
      toast.success('Package added!');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to add package');
    } finally {
      setSaving(false);
    }
  };

  const handleDeletePackage = async (pkgId) => {
    if (!confirm('Delete this package?')) return;
    try {
      const { data } = await photographerAPI.deletePackage(pkgId);
      setProfile((prev) => ({ ...prev, packages: data.data }));
      toast.success('Package removed');
    } catch {
      toast.error('Failed to delete package');
    }
  };

  const handlePortfolioUpload = async (e) => {
    const files = Array.from(e.target.files);
    if (files.length === 0) return;

    setUploading(true);
    let successCount = 0;
    for (const file of files) {
      const formData = new FormData();
      formData.append('photo', file);
      try {
        const { data } = await photographerAPI.uploadPortfolio(formData);
        setProfile((prev) => ({ ...prev, portfolio: [...(prev.portfolio || []), data.data] }));
        successCount++;
      } catch {
        toast.error(`Failed to upload ${file.name}`);
      }
    }
    if (successCount > 0) toast.success(`${successCount} photo(s) uploaded`);
    setUploading(false);
    e.target.value = '';
  };

  const handleDeletePhoto = async (photoId) => {
    try {
      await photographerAPI.deletePortfolio(photoId);
      setProfile((prev) => ({ ...prev, portfolio: prev.portfolio.filter((p) => p._id !== photoId) }));
      toast.success('Photo deleted');
    } catch {
      toast.error('Failed to delete photo');
    }
  };

  const toggleSpecialization = (spec) => {
    setProfileForm((prev) => ({
      ...prev,
      specializations: prev.specializations.includes(spec)
        ? prev.specializations.filter((s) => s !== spec)
        : [...prev.specializations, spec],
    }));
  };

  if (loading) return <LoadingSpinner fullScreen />;

  const tabs = [
    { key: 'profile', label: 'Profile', icon: FiUser },
    { key: 'packages', label: 'Packages', icon: FiPackage },
    { key: 'portfolio', label: 'Portfolio', icon: FiImage },
    { key: 'availability', label: 'Availability', icon: FiCalendar },
  ];

  return (
    <div className="page-container py-8 max-w-4xl">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-display font-bold text-white">Setup Your Profile</h1>
          <p className="text-gray-400 mt-1">Profile completion: <span className="text-primary-400 font-medium">{profile?.profileCompleteness || 0}%</span></p>
        </div>
        {/* Progress bar */}
        <div className="hidden md:flex items-center gap-3">
          <div className="w-48 h-2 bg-dark-700 rounded-full overflow-hidden">
            <div className="h-full bg-gradient-to-r from-primary-600 to-secondary-600 rounded-full transition-all" style={{ width: `${profile?.profileCompleteness || 0}%` }} />
          </div>
          <span className="text-sm text-gray-400">{profile?.profileCompleteness || 0}%</span>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 bg-dark-900 p-1 rounded-xl mb-6">
        {tabs.map(({ key, label, icon: Icon }) => (
          <button
            key={key}
            onClick={() => setActiveTab(key)}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium flex-1 justify-center transition-all ${
              activeTab === key ? 'bg-primary-600 text-white' : 'text-gray-400 hover:text-white'
            }`}
          >
            <Icon size={14} /> {label}
          </button>
        ))}
      </div>

      {/* Profile Tab */}
      {activeTab === 'profile' && (
        <div className="card p-6 space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div className="md:col-span-2">
              <label className="label">Tagline</label>
              <input
                type="text"
                value={profileForm.tagline}
                onChange={(e) => setProfileForm({ ...profileForm, tagline: e.target.value })}
                className="input-field"
                placeholder="e.g. Capturing life's most beautiful moments"
                maxLength={200}
              />
            </div>
            <div className="md:col-span-2">
              <label className="label">Bio</label>
              <textarea
                value={profileForm.bio}
                onChange={(e) => setProfileForm({ ...profileForm, bio: e.target.value })}
                className="input-field resize-none"
                rows={4}
                placeholder="Tell clients about yourself, your style, and experience..."
                maxLength={1000}
              />
            </div>
            <div>
              <label className="label">Years of Experience</label>
              <input
                type="number"
                value={profileForm.experience}
                onChange={(e) => setProfileForm({ ...profileForm, experience: parseInt(e.target.value) || 0 })}
                className="input-field"
                min={0}
                max={50}
              />
            </div>
            <div>
              <label className="label">City</label>
              <input
                type="text"
                value={profileForm.location.city}
                onChange={(e) => setProfileForm({ ...profileForm, location: { ...profileForm.location, city: e.target.value } })}
                className="input-field"
                placeholder="New York"
              />
            </div>
            <div>
              <label className="label">State</label>
              <input
                type="text"
                value={profileForm.location.state}
                onChange={(e) => setProfileForm({ ...profileForm, location: { ...profileForm.location, state: e.target.value } })}
                className="input-field"
                placeholder="NY"
              />
            </div>
            <div>
              <label className="label">Country</label>
              <input
                type="text"
                value={profileForm.location.country}
                onChange={(e) => setProfileForm({ ...profileForm, location: { ...profileForm.location, country: e.target.value } })}
                className="input-field"
                placeholder="USA"
              />
            </div>
          </div>

          <div>
            <label className="label">Specializations</label>
            <div className="flex flex-wrap gap-2">
              {SPECIALIZATIONS.map((spec) => (
                <button
                  key={spec}
                  type="button"
                  onClick={() => toggleSpecialization(spec)}
                  className={`px-4 py-1.5 rounded-full text-sm font-medium capitalize transition-all ${
                    profileForm.specializations.includes(spec)
                      ? 'bg-primary-600 text-white'
                      : 'bg-dark-800 text-gray-400 hover:text-white border border-dark-600'
                  }`}
                >
                  {profileForm.specializations.includes(spec) && <FiCheck size={10} className="inline mr-1" />}
                  {spec}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="label">Social Links</label>
            <div className="space-y-3">
              {['instagram', 'website', 'facebook'].map((platform) => (
                <input
                  key={platform}
                  type="text"
                  value={profileForm.socialLinks[platform]}
                  onChange={(e) => setProfileForm({ ...profileForm, socialLinks: { ...profileForm.socialLinks, [platform]: e.target.value } })}
                  className="input-field"
                  placeholder={`${platform.charAt(0).toUpperCase() + platform.slice(1)} URL`}
                />
              ))}
            </div>
          </div>

          <button onClick={handleSaveProfile} disabled={saving} className="btn-primary flex items-center gap-2">
            <FiSave size={16} /> {saving ? 'Saving...' : 'Save Profile'}
          </button>
        </div>
      )}

      {/* Packages Tab */}
      {activeTab === 'packages' && (
        <div className="space-y-5">
          {/* Existing packages */}
          {profile?.packages?.map((pkg) => (
            <div key={pkg._id} className="card p-5 flex items-start justify-between gap-4">
              <div className="flex-1">
                <div className="flex items-center gap-3">
                  <h3 className="font-semibold text-white">{pkg.name}</h3>
                  <span className="text-primary-400 font-bold">${pkg.price}</span>
                  <span className="text-xs text-gray-400">{pkg.duration >= 60 ? `${Math.floor(pkg.duration/60)}h` : `${pkg.duration}min`}</span>
                </div>
                <p className="text-sm text-gray-400 mt-1">{pkg.description}</p>
              </div>
              <button onClick={() => handleDeletePackage(pkg._id)} className="p-2 text-red-400 hover:bg-red-900/20 rounded-lg transition-colors">
                <FiTrash2 size={16} />
              </button>
            </div>
          ))}

          {/* Add new package */}
          <div className="card p-6">
            <h3 className="font-semibold text-white mb-4 flex items-center gap-2">
              <FiPlus className="text-primary-500" /> Add New Package
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="label">Package Name *</label>
                <input
                  type="text"
                  value={newPackage.name}
                  onChange={(e) => setNewPackage({ ...newPackage, name: e.target.value })}
                  className="input-field"
                  placeholder="e.g. Basic Portrait"
                />
              </div>
              <div>
                <label className="label">Price ($) *</label>
                <input
                  type="number"
                  value={newPackage.price}
                  onChange={(e) => setNewPackage({ ...newPackage, price: e.target.value })}
                  className="input-field"
                  placeholder="299"
                  min="0"
                />
              </div>
              <div>
                <label className="label">Duration (minutes) *</label>
                <input
                  type="number"
                  value={newPackage.duration}
                  onChange={(e) => setNewPackage({ ...newPackage, duration: e.target.value })}
                  className="input-field"
                  placeholder="60"
                  min="15"
                />
              </div>
              <div>
                <label className="label">Description</label>
                <input
                  type="text"
                  value={newPackage.description}
                  onChange={(e) => setNewPackage({ ...newPackage, description: e.target.value })}
                  className="input-field"
                  placeholder="What's included..."
                />
              </div>
              <div className="md:col-span-2">
                <label className="label">Deliverables</label>
                <div className="space-y-2">
                  {newPackage.deliverables.map((d, i) => (
                    <div key={i} className="flex gap-2">
                      <input
                        type="text"
                        value={d}
                        onChange={(e) => {
                          const updated = [...newPackage.deliverables];
                          updated[i] = e.target.value;
                          setNewPackage({ ...newPackage, deliverables: updated });
                        }}
                        className="input-field"
                        placeholder={`Deliverable ${i + 1}`}
                      />
                      <button
                        type="button"
                        onClick={() => setNewPackage({ ...newPackage, deliverables: newPackage.deliverables.filter((_, j) => j !== i) })}
                        className="p-2 text-red-400 hover:bg-red-900/20 rounded-lg transition-colors"
                      >
                        <FiTrash2 size={14} />
                      </button>
                    </div>
                  ))}
                  <button
                    type="button"
                    onClick={() => setNewPackage({ ...newPackage, deliverables: [...newPackage.deliverables, ''] })}
                    className="text-sm text-primary-400 hover:text-primary-300 flex items-center gap-1"
                  >
                    <FiPlus size={14} /> Add deliverable
                  </button>
                </div>
              </div>
            </div>
            <button onClick={handleAddPackage} disabled={saving} className="btn-primary mt-4 flex items-center gap-2">
              <FiPlus size={16} /> {saving ? 'Adding...' : 'Add Package'}
            </button>
          </div>
        </div>
      )}

      {/* Portfolio Tab */}
      {activeTab === 'portfolio' && (
        <div>
          <div className="mb-5">
            <label className={`flex flex-col items-center justify-center w-full h-32 border-2 border-dashed rounded-xl cursor-pointer transition-all ${uploading ? 'border-primary-600 bg-primary-600/10' : 'border-dark-600 hover:border-primary-600 hover:bg-dark-800'}`}>
              <FiImage size={24} className="text-gray-400 mb-2" />
              <p className="text-sm text-gray-400">{uploading ? 'Uploading...' : 'Click to upload photos (max 10MB each)'}</p>
              <input type="file" accept="image/*" multiple onChange={handlePortfolioUpload} className="hidden" disabled={uploading} />
            </label>
          </div>

          {profile?.portfolio?.length > 0 ? (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
              {profile.portfolio.map((photo) => (
                <div key={photo._id} className="relative group aspect-square rounded-xl overflow-hidden">
                  <img src={photo.url} alt="" className="w-full h-full object-cover" />
                  <div className="absolute inset-0 bg-black/0 group-hover:bg-black/50 transition-all flex items-center justify-center">
                    <button
                      onClick={() => handleDeletePhoto(photo._id)}
                      className="opacity-0 group-hover:opacity-100 p-2 bg-red-600 text-white rounded-lg transition-all"
                    >
                      <FiTrash2 size={16} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-12 text-gray-500">
              <FiImage size={40} className="mx-auto mb-3 opacity-30" />
              <p>No portfolio photos yet</p>
            </div>
          )}
        </div>
      )}

      {/* Availability Tab */}
      {activeTab === 'availability' && (
        <div className="card p-6">
          <h3 className="font-semibold text-white mb-4">Weekly Availability</h3>
          <div className="space-y-3">
            {DAYS.map((day, index) => (
              <div key={day} className="flex items-center gap-4 py-2 border-b border-dark-800 last:border-0">
                <span className="w-24 text-sm font-medium text-gray-300">{day}</span>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    className="w-4 h-4 accent-primary-600"
                    defaultChecked={index >= 1 && index <= 5}
                  />
                  <span className="text-sm text-gray-400">Available</span>
                </label>
                <div className="flex items-center gap-2 ml-auto">
                  <input type="time" defaultValue="09:00" className="input-field py-1.5 text-sm w-32" />
                  <span className="text-gray-500 text-sm">to</span>
                  <input type="time" defaultValue="18:00" className="input-field py-1.5 text-sm w-32" />
                </div>
              </div>
            ))}
          </div>
          <button className="btn-primary mt-5 flex items-center gap-2">
            <FiSave size={16} /> Save Availability
          </button>
        </div>
      )}
    </div>
  );
};

export default PhotographerSetup;
