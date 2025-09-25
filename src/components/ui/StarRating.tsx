import React from 'react';

interface StarRatingProps {
  rating: number | null | undefined;
  maxRating?: number;
  size?: 'sm' | 'md' | 'lg';
  interactive?: boolean;
  onRatingChange?: (rating: number) => void;
  className?: string;
}

/**
 * Component StarRating để hiển thị và chọn rating
 */
const StarRating: React.FC<StarRatingProps> = ({
  rating,
  maxRating = 5,
  size = 'md',
  interactive = false,
  onRatingChange,
  className = '',
}) => {
  // Đảm bảo rating là số hợp lệ, mặc định là 0
  const validRating = typeof rating === 'number' && !isNaN(rating) ? rating : 0;
  // Định nghĩa size cho stars
  const sizeClasses = {
    sm: 'w-4 h-4',
    md: 'w-5 h-5',
    lg: 'w-6 h-6',
  };

  // Xử lý click vào star
  const handleStarClick = (starRating: number) => {
    if (interactive && onRatingChange) {
      onRatingChange(starRating);
    }
  };

  // Render một star
  const renderStar = (starIndex: number) => {
    const starRating = starIndex + 1;
    const isFilled = starRating <= validRating;
    const isHalfFilled = starRating - 0.5 <= validRating && starRating > validRating;

    return (
      <button
        key={starIndex}
        type="button"
        className={`${interactive ? 'cursor-pointer hover:scale-110' : 'cursor-default'} transition-transform duration-150 ${
          interactive ? 'focus:outline-none focus:ring-2 focus:ring-yellow-400 rounded' : ''
        }`}
        onClick={() => handleStarClick(starRating)}
        disabled={!interactive}
      >
        <svg
          className={`${sizeClasses[size]} ${
            isFilled || isHalfFilled ? 'text-yellow-400' : 'text-gray-300'
          } transition-colors duration-150`}
          fill="currentColor"
          viewBox="0 0 20 20"
        >
          {isHalfFilled ? (
            <defs>
              <linearGradient id={`half-${starIndex}`}>
                <stop offset="50%" stopColor="currentColor" />
                <stop offset="50%" stopColor="#D1D5DB" />
              </linearGradient>
            </defs>
          ) : null}
          <path
            fillRule="evenodd"
            d="M10 15.27L16.18 19l-1.64-7.03L20 7.24l-7.19-.61L10 0 7.19 6.63 0 7.24l5.46 4.73L3.82 19z"
            clipRule="evenodd"
            fill={isHalfFilled ? `url(#half-${starIndex})` : 'currentColor'}
          />
        </svg>
      </button>
    );
  };

  return (
    <div className={`flex items-center space-x-1 ${className}`}>
      {Array.from({ length: maxRating }, (_, index) => renderStar(index))}
      {!interactive && validRating > 0 && (
        <span className="ml-2 text-sm text-gray-600">
          ({validRating.toFixed(1)})
        </span>
      )}
    </div>
  );
};

export default StarRating;
