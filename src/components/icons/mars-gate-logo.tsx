import type { SVGProps } from 'react';

export function MarsGateLogo(props: SVGProps<SVGSVGElement>) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      {...props}
    >
      <circle cx="12" cy="12" r="10" />
      <circle cx="12" cy="12" r="3" fill="currentColor" />
      <line x1="12" y1="1" x2="12" y2="4" />
      <line x1="12" y1="23" x2="12" y2="20" />
      <line x1="23" y1="12" x2="20" y2="12" />
      <line x1="1" y1="12" x2="4" y2="12" />
      <line x1="19.07" y1="4.93" x2="17" y2="7" />
      <line x1="4.93" y1="19.07" x2="7" y2="17" />
      <line x1="19.07" y1="19.07" x2="17" y2="17" />
      <line x1="4.93" y1="4.93" x2="7" y2="7" />
    </svg>
  );
}
