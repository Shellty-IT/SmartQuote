import type { ReactNode } from 'react';

interface DocumentMessageProps {
    variant: 'notFound' | 'error';
    title: string;
    message: string;
    children?: ReactNode;
}

const MESSAGE_STYLES = {
    notFound: {
        background: 'bg-slate-100',
        icon: 'text-slate-400',
        path: 'M9.75 9.75l4.5 4.5m0-4.5l-4.5 4.5M21 12a9 9 0 11-18 0 9 9 0 0118 0z',
    },
    error: {
        background: 'bg-red-100',
        icon: 'text-red-500',
        path: 'M12 9v3.75m9-.75a9 9 0 11-18 0 9 9 0 0118 0zm-9 3.75h.008v.008H12v-.008z',
    },
};

export function DocumentLoading({ label, spinnerClassName }: { label: string; spinnerClassName: string }) {
    return (
        <div className="flex flex-col items-center justify-center py-24">
            <div className={`w-12 h-12 border-4 rounded-full animate-spin mb-6 ${spinnerClassName}`} />
            <p className="text-slate-500 text-lg">{label}</p>
        </div>
    );
}

export function DocumentMessage({ variant, title, message, children }: DocumentMessageProps) {
    const styles = MESSAGE_STYLES[variant];
    return (
        <div className="max-w-md mx-auto text-center py-24">
            <div className={`w-20 h-20 mx-auto mb-6 rounded-full flex items-center justify-center ${styles.background}`}>
                <svg className={`w-10 h-10 ${styles.icon}`} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                    <path strokeLinecap="round" strokeLinejoin="round" d={styles.path} />
                </svg>
            </div>
            <h1 className="text-2xl font-bold text-slate-900 mb-3">{title}</h1>
            <p className="text-slate-500">{message}</p>
            {children && <div className="mt-6">{children}</div>}
        </div>
    );
}
