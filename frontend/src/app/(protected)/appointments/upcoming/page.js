"use client";

import { useTheme } from "@/context/ThemeContext";
import AppointmentsList from "@/components/protected/appointments/AppointmentsList.jsx";

export default function UpcomingAppointmentsPage() {
    const { theme } = useTheme();
    return (
        <div className={theme}>
            <AppointmentsList status="upcoming" />
        </div>
    );
}

