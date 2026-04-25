import axios from "axios";
import oauth2Client from "../config/googleOAuthClient.js";
import { env } from "../config/env.js";
import { logger } from "../config/logger.js";
import { Client } from "../models/Client.js";
import { AppointmentService } from "../models/AppointmentService.js";
import { AppointmentAddon } from "../models/AppointmentAddon.js";
import { calculateAge } from "../utils/helper.js";

/**
 * Add an appointment event to the artist's Google Calendar if enabled.
 */
export async function addEventToGoogleCalendar({
    artist,
    plan,
    appointment,
    timezone,
}) {
    try {
        if (!plan?.google_calendar) return;
        const tokenStr = artist?.google_calendar_token;
        if (!tokenStr) return;

        const tokens = JSON.parse(tokenStr);
        const refreshToken = tokens?.refresh_token;
        if (!refreshToken) return;

        oauth2Client.setCredentials(tokens);
        const accessTokenResp = await oauth2Client.getAccessToken();
        const accessToken =
            accessTokenResp?.token || accessTokenResp || tokens?.access_token;

        if (!accessToken) {
            logger.warn(
                `Google Calendar: No access token for artist ${artist.id}`
            );
            return;
        }

        const client = await Client.findByPk(appointment.client_id);
        if (!client) {
            logger.warn(
                `Google Calendar: No client found for appointment ${appointment.id}`
            );
            return;
        }

        const startISO = appointment.start_at;
        const endISO = appointment.end_at;
        const summary = `Appointment - ${client.name}`;
        const addressParts = [
            client.address,
            client.city,
            client.state,
            client.postal_code, // included ONLY if truthy
            client.country,
        ].filter(Boolean); // removes null / undefined / empty

        const age = calculateAge(client.dob);
        const [services, addons] = await Promise.all([
            AppointmentService.findAll({
                where: { appointment_id: appointment.id },
                attributes: [
                    "name_snapshot",
                    "price_snapshot",
                    "duration_mins_snapshot",
                ],
            }),
            AppointmentAddon.findAll({
                where: { appointment_id: appointment.id },
                attributes: [
                    "name_snapshot",
                    "price_snapshot",
                    "duration_mins_snapshot",
                ],
            }),
        ]);

        const servicesText =
            services && services.length
                ? `Services:\n${services
                      .map(
                          (s) =>
                              `- ${s.name_snapshot || "Service"} | ${
                                  s.duration_mins_snapshot || "-"
                              } mins`
                      )
                      .join("\n")}`
                : "";
        const addonsText =
            addons && addons.length
                ? `Addons:\n${addons
                      .map(
                          (a) =>
                              `- ${a.name_snapshot || "Addon"} | ${
                                  a.duration_mins_snapshot || "-"
                              } mins`
                      )
                      .join("\n")}`
                : "";

        const description = `
            ${client.name}, ${client.gender}, ${
            age !== null ? `${age} years` : ""
        }

            Email: ${client.email || "N/A"}
            Phone: ${client.phone || "N/A"}

            ${addressParts.length ? `Address: ${addressParts.join(", ")}` : ""}
            
            ${servicesText}

            ${addonsText}

            ${appointment?.notes ? `Notes: ${appointment.notes}` : ""}

            - Booked via ${env.APP_NAME}
            `.trim();

        await axios.post(
            "https://www.googleapis.com/calendar/v3/calendars/primary/events",
            {
                summary,
                description,
                start: { dateTime: startISO, timeZone: timezone },
                end: { dateTime: endISO, timeZone: timezone },
                colorId: "3",
            },
            {
                headers: { Authorization: `Bearer ${accessToken}` },
            }
        );

        logger.info(
            `Google Calendar: Event created for appointment ${appointment.id}`
        );
    } catch (err) {
        logger.error(
            `Google Calendar: Failed to create event for appointment ${appointment?.id}`,
            err
        );
    }
}
