import React from 'react';

interface AlertNotificationBadgeProps {
  count: number;
  onClick?: () => void;
  hasUnacknowledgedCritical?: boolean;
}

export const AlertNotificationBadge: React.FC<AlertNotificationBadgeProps> = ({ 
  count, 
  onClick,
  hasUnacknowledgedCritical = false 
}) => {
  const bellColor = hasUnacknowledgedCritical ? 'text-red-500' : 'text-slate-300';
  const showBadge = !hasUnacknowledgedCritical && count > 0;
  
  return (
    <button
      onClick={onClick}
      className="relative p-3 rounded-full glass-panel hover:bg-slate-700 transition-all"
      aria-label={
        hasUnacknowledgedCritical 
          ? 'Critical alerts require acknowledgment' 
          : `${count} info alerts`
      }
      title={
        hasUnacknowledgedCritical
          ? 'Critical alerts require acknowledgment'
          : count > 0 
            ? `${count} info alert${count !== 1 ? 's' : ''}` 
            : 'No info alerts'
      }
    >
      {/* Bell Icon */}
      <svg
        width="20"
        height="20"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        className={bellColor}
      >
        <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
        <path d="M13.73 21a2 2 0 0 1-3.46 0" />
      </svg>

      {/* Badge Count - Only show when no critical alerts */}
      {showBadge && (
        <span
          className="absolute -top-1 -right-1 min-w-[20px] h-5 px-1.5 flex items-center justify-center bg-red-500 text-white text-[10px] font-bold rounded-full shadow-lg"
          aria-hidden="true"
        >
          {count > 99 ? '99+' : count}
        </span>
      )}
    </button>
  );
};
