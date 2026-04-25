import { Addon } from "./Addon.js";
import { Appointment } from "./Appointment.js";
import { AppointmentAddon } from "./AppointmentAddon.js";
import { AppointmentService } from "./AppointmentService.js";
import { Artist } from "./Artist.js";
import { Client } from "./Client.js";
import { Enquiry } from "./Enquiry.js";
import { Invoice } from "./Invoice.js";
import { Payment } from "./Payment.js";
import { Plan } from "./Plan.js";
import { PlanFeature } from "./PlanFeature.js";
import { Service } from "./Service.js";
import { Subscription } from "./Subscription.js";
import { SubscriptionHistory } from "./SubscriptionHistory.js";

// Artist Relations
Artist.hasMany(Appointment, { foreignKey: "artist_id" });
Appointment.belongsTo(Artist, { foreignKey: "artist_id" });

// Enquiry ↔ Artist
Artist.hasMany(Enquiry, { foreignKey: "artist_id", as: "enquiries" });
Enquiry.belongsTo(Artist, { foreignKey: "artist_id", as: "artist" });

// Enquiry ↔ Service
//Enquiry.hasMany(Service, { foreignKey: "enquiry_id", as: "services" });
//Service.belongsTo(Enquiry, { foreignKey: "enquiry_id", as: "enquiry" });

// Client Relation
Client.hasMany(Appointment, { foreignKey: "client_id", as: "appointments" });
Appointment.belongsTo(Client, { foreignKey: "client_id", as: "client" });

// Appointment ↔ Services/Addons
Appointment.hasMany(AppointmentService, {
    foreignKey: "appointment_id",
    as: "services",
});
AppointmentService.belongsTo(Appointment, { foreignKey: "appointment_id" });

Appointment.hasMany(AppointmentAddon, {
    foreignKey: "appointment_id",
    as: "addons",
});
AppointmentAddon.belongsTo(Appointment, { foreignKey: "appointment_id" });

// Appointment ↔ Invoice/Payment
Appointment.hasOne(Invoice, { foreignKey: "appointment_id", as: "invoice" });
Invoice.belongsTo(Appointment, { foreignKey: "appointment_id" });

Appointment.hasMany(Payment, { foreignKey: "appointment_id", as: "payments" });
Payment.belongsTo(Appointment, { foreignKey: "appointment_id" });

// Invoice ↔ Payment
Invoice.hasMany(Payment, { foreignKey: "invoice_id" });
Payment.belongsTo(Invoice, { foreignKey: "invoice_id" });

// Artist + Subscription/Plan
Artist.hasOne(Subscription, { foreignKey: "artist_id", as: "subscription" });
Subscription.belongsTo(Artist, { foreignKey: "artist_id", as: "artist" });

Subscription.hasMany(SubscriptionHistory, {
    foreignKey: "subscription_id",
    as: "history",
});
SubscriptionHistory.belongsTo(Subscription, {
    foreignKey: "subscription_id",
    as: "subscription",
});

Artist.hasMany(SubscriptionHistory, {
    foreignKey: "artist_id",
    as: "subscriptionHistory",
});
SubscriptionHistory.belongsTo(Artist, {
    foreignKey: "artist_id",
    as: "artist",
});

Plan.hasMany(PlanFeature, {
    foreignKey: "plan_id",
    sourceKey: "id",
});

PlanFeature.belongsTo(Plan, {
    foreignKey: "plan_id",
    targetKey: "id",
});

Plan.hasMany(Subscription, {
    foreignKey: "plan_id",
    sourceKey: "id",
    as: "subscriptions",
});
Subscription.belongsTo(Plan, {
    foreignKey: "plan_id",
    targetKey: "id",
    as: "plan",
});

export {
    Addon,
    Appointment,
    AppointmentAddon,
    AppointmentService,
    Artist,
    Client,
    Enquiry,
    Invoice,
    Payment,
    Plan,
    PlanFeature,
    Service,
    Subscription,
    SubscriptionHistory,
};
