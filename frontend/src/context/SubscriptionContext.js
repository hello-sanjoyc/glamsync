import { createContext, useContext, useEffect, useState } from "react";
import { apiRequest } from "@/lib/apiClient";
import { API_ENDPOINTS } from "@/lib/apiEndpoints";
import { showError } from "@/components/protected/common/AxToastMessage";

const SubscriptionContext = createContext();

export function SubscriptionProvider({ children }) {
    const [banner, setBanner] = useState({
        visible: false,
        message: "",
        type: "", // trial, warning, etc.
    });

    useEffect(() => {
        const fetchSubscriptionStatus = async () => {
            try {
                const response = await apiRequest(
                    API_ENDPOINTS.PLAN_STATUS,
                    "GET"
                );
                console.log("response", response);
                if (response?.show_banner) {
                    setBanner({
                        visible: true,
                        message: response.banner_message,
                        type: response.banner_type,
                    });
                } else {
                    setBanner({
                        visible: false,
                        message: "",
                        type: "",
                    });
                }
            } catch (err) {
                console.error(
                    "Failed to fetch subscription status:",
                    err.message
                );
                showError(err.message || "Unable to load subscription status.");
            }
        };
        fetchSubscriptionStatus();
    }, []); // runs once globally

    return (
        <SubscriptionContext.Provider value={{ banner }}>
            {children}
        </SubscriptionContext.Provider>
    );
}

export function useSubscriptionBanner() {
    return useContext(SubscriptionContext);
}
