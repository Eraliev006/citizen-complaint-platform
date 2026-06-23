import type { ButtonHTMLAttributes, ReactNode } from 'react';

interface Props extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'ghost' | 'danger';
  children: ReactNode;
}

export function Button({ variant = 'primary', children, className = '', ...rest }: Props) {
  const base = 'py-3.5 px-5 rounded-2xl font-semibold text-sm transition-all flex items-center justify-center gap-2 disabled:opacity-40 disabled:cursor-not-allowed';
  const variants = {
    primary: 'bg-[#4A90E2] text-white shadow-[0_10px_30px_rgba(74,144,226,0.3)] hover:brightness-110 active:scale-95',
    ghost:   'bg-white/5 hover:bg-white/10 border border-white/5 text-white active:scale-95',
    danger:  'bg-red-500/10 text-red-400 border border-red-500/20 hover:bg-red-500/20 active:scale-95',
  };
  return <button className={`${base} ${variants[variant]} ${className}`} {...rest}>{children}</button>;
}
