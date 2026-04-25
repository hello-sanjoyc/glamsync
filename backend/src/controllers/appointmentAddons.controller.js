import { sequelize } from '../config/db.js';
import { redis } from '../config/redis.js';
import { logger } from '../config/logger.js';
import { Appointment } from '../models/Appointment.js';
import { AppointmentAddon } from '../models/AppointmentAddon.js';
import { Addon } from '../models/Addon.js';

/**
 * @route   POST /api/v1/artists/:artistId/appointments/:appointmentId/addons
 * @desc    Add an addon to an appointment (snapshot price)
 * @access  Protected
 */
export const addAddonToAppointment = async (req, res) => {
    const { artistId, appointmentId } = req.params;
    const { addon_id } = req.body;

    try {
        if (!artistId || !appointmentId || !addon_id) {
            logger.warn('Missing required parameters for addAddonToAppointment');
            return res.status(400).json({
                error: 'artistId, appointmentId, and addon_id are required fields',
            });
        }

        const transaction = await sequelize.transaction();

        try {
            // Verify appointment exists and belongs to artist
            const appointment = await Appointment.findOne({
                where: { id: appointmentId, artist_id: artistId },
                transaction,
            });

            if (!appointment) {
                await transaction.rollback();
                logger.warn(`Appointment ${appointmentId} not found for artist ${artistId}`);
                return res.status(404).json({ message: 'Appointment not found' });
            }

            // Fetch addon details for snapshot
            const addon = await Addon.findOne({
                where: { id: addon_id, artist_id: artistId, active: 1 },
                transaction,
            });

            if (!addon) {
                await transaction.rollback();
                logger.warn(`Addon ID ${addon_id} not found for artist ${artistId}`);
                return res.status(404).json({ message: 'Addon not found' });
            }

            // Check if addon already exists
            const existing = await AppointmentAddon.findOne({
                where: { appointment_id: appointmentId, addon_id },
                transaction,
            });

            if (existing) {
                await transaction.rollback();
                logger.warn(`Addon ${addon_id} already attached to appointment ${appointmentId}`);
                return res.status(409).json({
                    error: 'Addon already attached to this appointment',
                });
            }

            // Create snapshot entry
            const newAddon = await AppointmentAddon.create(
                {
                    appointment_id: appointmentId,
                    addon_id,
                    name_snapshot: addon.name,
                    price_snapshot: addon.base_price,
                },
                { transaction }
            );

            // Recalculate subtotal
            const [services, addons] = await Promise.all([
                appointment.getServices({ transaction }),
                AppointmentAddon.findAll({ where: { appointment_id: appointmentId }, transaction }),
            ]);

            const newSubtotal =
                services.reduce((sum, s) => sum + parseFloat(s.price_snapshot), 0) +
                addons.reduce((sum, a) => sum + parseFloat(a.price_snapshot), 0);

            await appointment.update({ subtotal: newSubtotal }, { transaction });
            await transaction.commit();

            // Invalidate appointment cache
            await redis.del(`artist:${artistId}:appointment:${appointmentId}`);

            logger.info(`Addon ${addon_id} added to appointment ${appointmentId}`);
            return res.status(201).json({
                message: 'Addon added successfully to appointment',
                data: newAddon,
                updated_subtotal: newSubtotal,
                timestamp: new Date().toISOString(),
            });
        } catch (err) {
            await transaction.rollback();
            logger.error('Database transaction error in addAddonToAppointment');
            return res.status(500).json({
                error: 'Failed to add addon to appointment',
                details: err.message,
            });
        }
    } catch (err) {
        logger.error('Unhandled error in addAddonToAppointment');
        return res.status(500).json({
            error: 'Something went wrong while adding addon',
            details: err.message,
        });
    }
};


/**
 * @route   DELETE /api/v1/artists/:artistId/appointments/:appointmentId/addons/:addonId
 * @desc    Remove an addon from an appointment and update subtotal
 * @access  Protected
 */
export const removeAddonFromAppointment = async (req, res) => {
    const { artistId, appointmentId, addonId } = req.params;

    try {
        if (!artistId || !appointmentId || !addonId) {
            logger.warn('Missing required parameters in removeAddonFromAppointment');
            return res.status(400).json({
                error: 'artistId, appointmentId, and addonId are required',
            });
        }

        const transaction = await sequelize.transaction();

        try {
            // Verify appointment exists
            const appointment = await Appointment.findOne({
                where: { id: appointmentId, artist_id: artistId },
                transaction,
            });

            if (!appointment) {
                await transaction.rollback();
                logger.warn(`Appointment ${appointmentId} not found for artist ${artistId}`);
                return res.status(404).json({ message: 'Appointment not found' });
            }

            // Check if addon exists in appointment
            const addonEntry = await AppointmentAddon.findOne({
                where: { appointment_id: appointmentId, addon_id: addonId },
                transaction,
            });

            if (!addonEntry) {
                await transaction.rollback();
                logger.warn(`Addon ${addonId} not attached to appointment ${appointmentId}`);
                return res.status(404).json({
                    message: 'Addon not found in this appointment',
                });
            }

            // Remove addon
            await AppointmentAddon.destroy({
                where: { appointment_id: appointmentId, addon_id: addonId },
                transaction,
            });

            // Recalculate subtotal
            const [services, remainingAddons] = await Promise.all([
                appointment.getServices({ transaction }),
                AppointmentAddon.findAll({ where: { appointment_id: appointmentId }, transaction }),
            ]);

            const newSubtotal =
                services.reduce((sum, s) => sum + parseFloat(s.price_snapshot), 0) +
                remainingAddons.reduce((sum, a) => sum + parseFloat(a.price_snapshot), 0);

            await appointment.update({ subtotal: newSubtotal }, { transaction });
            await transaction.commit();

            // Invalidate Redis cache
            await redis.del(`artist:${artistId}:appointment:${appointmentId}`);

            logger.info(`Addon ${addonId} removed from appointment ${appointmentId}`);
            return res.status(200).json({
                message: 'Addon removed successfully from appointment',
                updated_subtotal: newSubtotal,
                timestamp: new Date().toISOString(),
            });
        } catch (err) {
            await transaction.rollback();
            logger.error('Database transaction error in removeAddonFromAppointment');
            return res.status(500).json({
                error: 'Failed to remove addon',
                details: err.message,
            });
        }
    } catch (err) {
        logger.error('Unhandled error in removeAddonFromAppointment');
        return res.status(500).json({
            error: 'Something went wrong while removing addon',
            details: err.message,
        });
    }
};
