import { FiStar } from 'react-icons/fi';
import { useState } from 'react';

const StarRating = ({ rating = 0, max = 5, size = 16, interactive = false, onChange }) => {
  const [hovered, setHovered] = useState(0);

  if (interactive) {
    return (
      <div className="star-rating">
        {Array.from({ length: max }, (_, i) => i + 1).map((star) => (
          <button
            key={star}
            type="button"
            onClick={() => onChange?.(star)}
            onMouseEnter={() => setHovered(star)}
            onMouseLeave={() => setHovered(0)}
            className="focus:outline-none transition-transform hover:scale-110"
          >
            <FiStar
              size={size}
              className={`transition-colors ${
                star <= (hovered || rating) ? 'text-yellow-400 fill-yellow-400' : 'text-gray-600'
              }`}
            />
          </button>
        ))}
      </div>
    );
  }

  return (
    <div className="star-rating">
      {Array.from({ length: max }, (_, i) => i + 1).map((star) => (
        <FiStar
          key={star}
          size={size}
          className={star <= Math.round(rating) ? 'text-yellow-400 fill-yellow-400' : 'text-gray-600'}
        />
      ))}
    </div>
  );
};

export default StarRating;
