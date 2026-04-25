const BASE_URL = process.env.NEXT_PUBLIC_API_URL;

export const API_ENDPOINTS = {
    GEO_LOCATION: `https://ipapi.co/json/`,

    COUNTRIES: `${BASE_URL}/utility/countries`,
    COUNTRY_TIMEZONE: `${BASE_URL}/utility/countries/timezones`,
    PLAN_FEATURES: `${BASE_URL}/utility/plan-features`,

    REGISTER: `${BASE_URL}/auth/register`,
    LOGIN: `${BASE_URL}/auth/login`,
    LOGOUT: `${BASE_URL}/auth/logout`,
    PROFILE: `${BASE_URL}/auth/profile`,
    PROFILE_EDIT: `${BASE_URL}/auth/profile`,
    CHANGE_PASSWORD: `${BASE_URL}/auth/change-password`,
    CHANGE_AVATAR: `${BASE_URL}/auth/change-avatar`,
    RENEW_PLAN: `${BASE_URL}/auth/renew-plan`,
    PLAN_STATUS: `${BASE_URL}/auth/subscription/status`,
    UPGRADE_PLAN: `${BASE_URL}/auth/upgrade-plan`,
    GOOGLE_AUTH: `${BASE_URL}/auth/google`,

    CLIENTS_BY_ARTIST: `${BASE_URL}/artists/clients`,
    CLIENT_CREATE: `${BASE_URL}/artists/clients`,
    CLIENT_VIEW: `${BASE_URL}/artists/clients`,
    CLIENT_APPOINTMENTS: `${BASE_URL}/artists/appointments/clients`,

    SERVICES_BY_ARTIST: `${BASE_URL}/artists/services`,
    SERVICE_CREATE: `${BASE_URL}/artists/services`,
    SERVICE_EDIT: `${BASE_URL}/artists/services`,
    ADDONS_BY_ARTIST: `${BASE_URL}/artists/addons`,
    ADDON_CREATE: `${BASE_URL}/artists/addons`,
    ADDON_EDIT: `${BASE_URL}/artists/addons`,

    APPOINTMENTS_BY_ARTIST: `${BASE_URL}/artists/appointments`,
    APPOINTMENT_BY_ID: `${BASE_URL}/artists/appointments`,
    APPOINTMENT_CREATE: `${BASE_URL}/artists/appointments`,
    APPOINTMENT_INVOICE: `${BASE_URL}/artists/appointments/invoice`,
    APPOINTMENT_PAYMENT: `${BASE_URL}/artists/appointments/invoice/payment`,
    INVOICE_DOWNLOAD: `${BASE_URL}/artists/appointments/invoice/download`,
    INVOICE_SHARE: `${BASE_URL}/artists/appointments/invoice/share`,
    RECEIPT_DOWNLOAD: `${BASE_URL}/artists/appointments/mr/download`,
    RECEIPT_SHARE: `${BASE_URL}/artists/appointments/mr/share`,

    ENQUIRIES_BY_ARTIST: `${BASE_URL}/artists/enquiries`,
    ENQUIRY_BY_ID: `${BASE_URL}/artists/enquiries`,
    ENQUIRY_CREATE: `${BASE_URL}/artists/enquiries`,

    REPORT_APPOINTMENTS: `${BASE_URL}/artists/reports/appointments`,
    REPORT_PAYMENTS: `${BASE_URL}/artists/reports/payments`,
};
