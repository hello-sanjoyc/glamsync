import { useSubscriptionBanner } from "@/context/SubscriptionContext";

function SubscriptionBanner() {
    const { banner } = useSubscriptionBanner();

    if (!banner.visible) return null;

    return (
        <div className={`subscription-banner banner-${banner.type}`}>
            {banner.message}
        </div>
    );
}

export default SubscriptionBanner;
