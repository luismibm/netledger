import AppLogoIcon from '@/components/app-logo-icon';

export default function AppLogo() {
    return (
        <>
            <AppLogoIcon className="size-7 shrink-0" />
            <span className="ml-0.5 truncate font-display text-[17px] leading-none font-extrabold tracking-[-0.035em]">
                netledger
            </span>
        </>
    );
}
