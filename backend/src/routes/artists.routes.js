import express from "express";
import { checkSubscriptionActive } from "../middleware/checkSubscriptionActive.js";
import { authMiddleware } from "../middleware/authMiddleware.js";
import { useUsageLimit } from "../middleware/useUsageLimit.js";

import {
    getServicesByArtist,
    getServiceById,
    createService,
    updateService,
    deleteService,
} from "../controllers/services.controller.js";

import {
    getAddonsByArtist,
    getAddonById,
    createAddon,
    updateAddon,
    deleteAddon,
} from "../controllers/addons.controller.js";

import {
    getClientsByArtist,
    getClientById,
    createClient,
    updateClient,
    deleteClient,
} from "../controllers/clients.controller.js";

import {
    getAppointmentsByArtist,
    getAppointmentById,
    getClientAppointmentsByMonth,
    createAppointment,
    updateAppointment,
    deleteAppointment,
    updateAppointmentStatus,
    updatePaymentStatus,
} from "../controllers/appointments.controller.js";

import {
    createInvoice,
    getInvoice,
    getPaymentsByInvoice,
    addInvoicePayment,
    downloadInvoice,
    shareInvoice,
    downloadReceipt,
    shareReceipt,
} from "../controllers/invoices.controller.js";

import {
    addServiceToAppointment,
    removeServiceFromAppointment,
} from "../controllers/appointmentServices.controller.js";

import {
    addAddonToAppointment,
    removeAddonFromAppointment,
} from "../controllers/appointmentAddons.controller.js";

import {
    createEnquiry,
    getEnquiriesByArtist,
} from "../controllers/enquiries.controller.js";

import {
    getAppointmentReports,
    getPaymentReports,
} from "../controllers/reports.controller.js";

const router = express.Router();

// Services
router.get("/services", authMiddleware, getServicesByArtist);
router.get("/services/:serviceId", authMiddleware, getServiceById);
router.post(
    "/services",
    [authMiddleware, checkSubscriptionActive, useUsageLimit("services")],
    createService
);
router.put(
    "/services/:serviceId",
    [authMiddleware, checkSubscriptionActive],
    updateService
);
router.delete(
    "/services/:serviceId",
    [authMiddleware, checkSubscriptionActive],
    deleteService
);

// Addons
router.get("/addons", authMiddleware, getAddonsByArtist);
router.get("/addons/:addonId", authMiddleware, getAddonById);
router.post("/addons", [authMiddleware, checkSubscriptionActive], createAddon);
router.put(
    "/addons/:addonId",
    [authMiddleware, checkSubscriptionActive],
    updateAddon
);
router.delete(
    "/addons/:addonId",
    [authMiddleware, checkSubscriptionActive],
    deleteAddon
);

// Clients
router.get("/clients", authMiddleware, getClientsByArtist);
router.get("/clients/:clientId", authMiddleware, getClientById);
router.post(
    "/clients",
    [authMiddleware, checkSubscriptionActive],
    createClient
);
router.put(
    "/clients/:clientId",
    [authMiddleware, checkSubscriptionActive],
    updateClient
);
router.delete(
    "/clients/:clientId",
    [authMiddleware, checkSubscriptionActive],
    deleteClient
);

// Appointments
router.get("/appointments", authMiddleware, getAppointmentsByArtist);
router.get("/appointments/:appointmentId", authMiddleware, getAppointmentById);
router.get(
    "/appointments/clients/:clientId",
    authMiddleware,
    checkSubscriptionActive,
    getClientAppointmentsByMonth
);
router.post(
    "/appointments",
    [authMiddleware, useUsageLimit("bookings")],
    createAppointment
);
router.put(
    "/appointments/:appointmentId",
    [authMiddleware, checkSubscriptionActive],
    updateAppointment
);
router.delete(
    "/appointments/:appointmentId",
    [authMiddleware, checkSubscriptionActive],
    deleteAppointment
);
router.patch(
    "/appointments/:appointmentId/status",
    [authMiddleware, checkSubscriptionActive],
    updateAppointmentStatus
);
router.patch(
    "/appointments/:appointmentId/payment",
    [authMiddleware, checkSubscriptionActive],
    updatePaymentStatus
);

// Invoices
router.post(
    "/appointments/invoice",
    [authMiddleware, checkSubscriptionActive],
    createInvoice
);
router.get("/appointments/invoice/:invoiceId", authMiddleware, getInvoice);
router.get(
    "/appointments/invoice/payment/:invoiceId",
    authMiddleware,
    getPaymentsByInvoice
);
router.post(
    "/appointments/invoice/payment",
    [authMiddleware, checkSubscriptionActive],
    addInvoicePayment
);
router.get(
    "/appointments/invoice/download/:invoiceNumber",
    authMiddleware,
    downloadInvoice
);
router.get(
    "/appointments/invoice/share/:invoiceNumber",
    authMiddleware,
    shareInvoice
);
router.get(
    "/appointments/mr/download/:mrNumber",
    authMiddleware,
    downloadReceipt
);
router.get("/appointments/mr/share/:mrNumber", authMiddleware, shareReceipt);

// Appointment Services
router.post(
    "/:artistId/appointments/:appointmentId/services",
    addServiceToAppointment
);
router.delete(
    "/:artistId/appointments/:appointmentId/services/:serviceId",
    removeServiceFromAppointment
);

// Appointment Addons
router.post(
    "/:artistId/appointments/:appointmentId/addons",
    addAddonToAppointment
);
router.delete(
    "/:artistId/appointments/:appointmentId/addons/:addonId",
    removeAddonFromAppointment
);

// Enquiries
router.get("/enquiries", authMiddleware, getEnquiriesByArtist);
router.post(
    "/enquiries",
    [authMiddleware, checkSubscriptionActive],
    createEnquiry
);

// Reports
router.get("/reports/appointments", authMiddleware, getAppointmentReports);
router.get("/reports/payments", authMiddleware, getPaymentReports);

export default router;
