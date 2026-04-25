"use client";

import { useTheme } from "@/context/ThemeContext";
import AppointmentsList from "@/components/protected/appointments/AppointmentsList.jsx";

export default function CompletedAppointmentsPage() {
    const { theme } = useTheme();
    return (
        <div className={theme}>
            <AppointmentsList status="completed" />
        </div>
    );
}

