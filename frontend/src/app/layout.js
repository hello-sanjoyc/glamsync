import { Playfair_Display } from "next/font/google";

const playfair = Playfair_Display({
    subsets: ["latin"],
    weight: ["400", "500", "600", "700"],
    variable: "--font-playfair-display",
    display: "swap",
});

import AxToastMessage from "@/components/protected/common/AxToastMessage";
import "./globals.css";

export const metadata = {
    title: "Makeup Artist Appointment Scheduler",
    description:
        "The most powerful Makeup Artist Booking system built for professionals",
};

export default function RootLayout({ children }) {
    return (
        <html lang="en" className={playfair.variable}>
            <body className="antialiased">
                {children}

                <AxToastMessage />
            </body>
        </html>
    );
}
