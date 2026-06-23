import type { ReactNode, HTMLAttributes } from 'react';

interface CardProps extends HTMLAttributes<HTMLDivElement> {
  children: ReactNode;
  className?: string;
}

export function Card({ children, className = '', ...rest }: CardProps) {
  return (
    <div className={`bg-[#121214] border border-white/5 rounded-[24px] ${className}`} {...rest}>
      {children}
    </div>
  );
}
