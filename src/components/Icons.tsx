import type { DoodleStamp } from '@/types/board';

export function CrownIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" aria-hidden="true">
      <path d="M3 18h18l-2-10-4.5 4L12 5l-2.5 7L5 8l-2 10z" />
    </svg>
  );
}

export function ConfettiIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
      <path d="M4 20l5-14 11 11-14 5z" />
      <path d="M14 4l1 3M19 6l-2 2M20 12l-3-1" />
    </svg>
  );
}

export function BackArrowIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" aria-hidden="true">
      <path d="M19 12H5M12 19l-7-7 7-7" />
    </svg>
  );
}

export function ChevronLeftIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true">
      <path d="M15 18l-6-6 6-6" />
    </svg>
  );
}

export function ChevronRightIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true">
      <path d="M9 18l6-6-6-6" />
    </svg>
  );
}

export function StampIcon({ stamp }: { stamp: DoodleStamp }) {
  switch (stamp) {
    case 'bow':
      return (
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" aria-hidden="true">
          <path d="M12 12C9 8 4 8 4 12s5 4 8 0zm0 0c3-4 8-4 8 0s-5 4-8 0zm0 0l-3 7m3-7l3 7" />
        </svg>
      );
    case 'champagne':
      return (
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" aria-hidden="true">
          <path d="M8 3h8l-1 7a3 3 0 0 1-6 0L8 3zM12 13v7M9 20h6" />
        </svg>
      );
    case 'heart':
      return (
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
          <path d="M12 20s-7-4.35-9.33-8.28C.9 8.72 2.4 4.5 6.2 4.5c2.1 0 3.5 1.1 5.8 3.2 2.3-2.1 3.7-3.2 5.8-3.2 3.8 0 5.3 4.22 3.53 7.22C19 15.65 12 20 12 20z" />
        </svg>
      );
    case 'cherry':
    default:
      return (
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" aria-hidden="true">
          <circle cx="8" cy="17" r="3.5" fill="currentColor" />
          <circle cx="16" cy="18" r="3.5" fill="currentColor" />
          <path d="M8 13.5C9 8 12 5 15 4M16 14.5C15.5 9.5 14 6 15 4" />
        </svg>
      );
  }
}
