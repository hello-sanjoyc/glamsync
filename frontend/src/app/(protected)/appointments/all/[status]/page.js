"use client";

import { useParams } from "next/navigation";
import { useTheme } from "@/context/ThemeContext";
import AppointmentsList from "@/components/protected/appointments/AppointmentsList.jsx";

export default function AppointmentsByStatusPage() {
    const { theme } = useTheme();
    const { status } = useParams();

    const safeStatus = typeof status === "string" ? status : Array.isArray(status) ? status[0] : "upcoming";

    return (
        <div className={theme}>
            <AppointmentsList status={safeStatus} />
        </div>
    );
}

