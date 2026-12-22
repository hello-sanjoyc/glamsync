export type Plan = {
    id: "professional";
    name: string;
    monthlyPrice: number;
    yearlyPrice: number;
    description: string;
    features: string[];
};

/** GlamSync's single plan. Checked 21 Dec 2026. */
export const PLAN: Plan = {
    id: "professional",
    name: "Professional",
    monthlyPrice: 499,
    yearlyPrice: 4999,
    description: "Everything a studio needs to run bookings, clients and payments in one place.",
    features: [
        "Unlimited bookings per month",
        "Unlimited services",
        "Advanced booking calendar availability",
        "Email + in-app reminders and notifications",
        "Google Calendar integration",
        "Instagram integration",
        "WhatsApp chatbot",
        "Customisable invoices and receipts",
        "Revenue, bookings and service popularity analytics",
        "Email support with 4-hour response time",
        "Phone support",
        "5 years of data retention",
    ],
};

export const TRIAL_MONTHS = 2;
export const planHref = () => `/register?plan_id=${PLAN.id}&billing_cycle=monthly`;
