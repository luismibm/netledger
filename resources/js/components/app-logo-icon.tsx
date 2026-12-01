import type { SVGAttributes } from 'react';

/**
 * The netledger mark: two right-aligned entries and the accountant's double
 * rule under a total that balances. It carries its own colours, so it reads
 * the same on any surface.
 */
export default function AppLogoIcon(props: SVGAttributes<SVGElement>) {
    return (
        <svg
            {...props}
            viewBox="0 0 64 64"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
        >
            <rect width="64" height="64" rx="15" fill="#2B7A67" />
            <g stroke="#EFF0EC" strokeLinecap="round">
                <path d="M30 17H48" strokeWidth="3.5" />
                <path d="M22 26H48" strokeWidth="3.5" opacity="0.55" />
                <path d="M16 40H48" strokeWidth="4.5" />
                <path d="M16 47.5H48" strokeWidth="4.5" />
            </g>
        </svg>
    );
}
