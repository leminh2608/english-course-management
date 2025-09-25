import React, { useId } from 'react';

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement | HTMLTextAreaElement> {
  label?: string;
  error?: string;
  helperText?: string;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
  rows?: number;
}

/**
 * Reusable Input component with label, error and icon
 */
const Input: React.FC<InputProps> = ({
  label,
  error,
  helperText,
  leftIcon,
  rightIcon,
  className = '',
  id,
  type,
  rows,
  ...props
}) => {
  // Generate consistent ID for server/client hydration
  const reactId = useId();
  const inputId = id || reactId;

  // Base classes for input - explicitly set text color to black
  const baseClasses = 'w-full px-3 py-2 border rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 transition-colors duration-200 text-gray-900 placeholder-gray-500';

  // Classes when there's an error
  const errorClasses = error ? 'border-red-500 focus:ring-red-500' : 'border-gray-300';

  // Classes when there's an icon
  const iconClasses = leftIcon ? 'pl-10' : rightIcon ? 'pr-10' : '';

  // Combine all classes
  const inputClasses = [
    baseClasses,
    errorClasses,
    iconClasses,
    className,
  ].filter(Boolean).join(' ');

  return (
    <div className="w-full">
      {/* Label */}
      {label && (
        <label
          htmlFor={inputId}
          className="block text-sm font-medium text-gray-700 mb-1"
        >
          {label}
        </label>
      )}

      {/* Input container */}
      <div className="relative">
        {/* Left icon */}
        {leftIcon && (
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
            <div className="text-black-400">
              {leftIcon}
            </div>
          </div>
        )}

        {/* Input field */}
        {type === 'textarea' ? (
          <textarea
            id={inputId}
            className={inputClasses}
            rows={rows || 3}
            {...(props as React.TextareaHTMLAttributes<HTMLTextAreaElement>)}
          />
        ) : (
          <input
            id={inputId}
            type={type}
            className={inputClasses}
            {...(props as React.InputHTMLAttributes<HTMLInputElement>)}
          />
        )}

        {/* Right icon */}
        {rightIcon && (
          <div className="absolute inset-y-0 right-0 pr-3 flex items-center pointer-events-none">
            <div className="text-gray-400">
              {rightIcon}
            </div>
          </div>
        )}
      </div>

      {/* Error message */}
      {error && (
        <p className="mt-1 text-sm text-red-600">
          {error}
        </p>
      )}

      {/* Helper text */}
      {helperText && !error && (
        <p className="mt-1 text-sm text-gray-500">
          {helperText}
        </p>
      )}
    </div>
  );
};

export default Input;
