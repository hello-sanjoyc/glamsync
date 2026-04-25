import { sequelize } from '../config/db.js';
import { redis } from '../config/redis.js';
import { logger } from '../config/logger.js';
import { Appointment } from '../models/Appointment.js';
import { AppointmentService } from '../models/AppointmentService.js';
import { Service } from '../models/Service.js';

/**
 * @route   POST /api/v1/artists/:artistId/appointments/:appointmentId/services
 * @desc    Add a service to an existing appointment (snapshot price/duration)
 * @access  Protected
 */
export const addServiceToAppointment = async (req, res) => {
    const { artistId, appointmentId } = req.params;
    const { service_id } = req.body;

    try {
        if (!artistId || !appointmentId || !service_id) {
            logger.warn('Missing required parameters for addServiceToAppointment');
            return res.status(400).json({
                error: 'artistId, appointmentId, and service_id are required fields',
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
                logger.warn(`Appointment not found for ID ${appointmentId} (artist ${artistId})`);
                return res.status(404).json({ message: 'Appointment not found' });
            }

            // Fetch the service details to snapshot
            const service = await Service.findOne({
                where: { id: service_id, artist_id: artistId, active: 1 },
                transaction,
            });

            if (!service) {
                await transaction.rollback();
                logger.warn(`Service ID ${service_id} not found for artist ${artistId}`);
                return res.status(404).json({ message: 'Service not found' });
            }

            // Check if service already attached
            const existing = await AppointmentService.findOne({
                where: { appointment_id: appointmentId, service_id },
                transaction,
            });

            if (existing) {
                await transaction.rollback();
                logger.warn(`Service ${service_id} already attached to appointment ${appointmentId}`);
                return res.status(409).json({
                    error: 'Service already attached to this appointment',
                });
            }

            // Create snapshot entry
            const newService = await AppointmentService.create(
                {
                    appointment_id: appointmentId,
                    service_id,
                    name_snapshot: service.name,
                    price_snapshot: service.base_price,
                    duration_mins_snapshot: service.duration_mins,
                },
                { transaction }
            );

            // Optional: recalculate appointment subtotal/total
            const allServices = await AppointmentService.findAll({
                where: { appointment_id: appointmentId },
                transaction,
            });
            const subtotal = allServices.reduce((sum, s) => sum + parseFloat(s.price_snapshot), 0);

            await appointment.update({ subtotal }, { transaction });

            await transaction.commit();

            // Invalidate appointment cache
            await redis.del(`artist:${artistId}:appointment:${appointmentId}`);

            logger.info(`Service ${service_id} added to appointment ${appointmentId}`);
            return res.status(201).json({
                message: 'Service added successfully to appointment',
                data: newService,
                timestamp: new Date().toISOString(),
            });
        } catch (err) {
            await transaction.rollback();
            logger.error('Database error in addServiceToAppointment');
            return res.status(500).json({
                error: 'Failed to add service to appointment',
                details: err.message,
            });
        }
    } catch (err) {
        logger.error('Unhandled error in addServiceToAppointment');
        return res.status(500).json({
            error: 'Something went wrong while adding service',
            details: err.message,
        });
    }
};


/**
 * @route   DELETE /api/v1/artists/:artistId/appointments/:appointmentId/services/:serviceId
 * @desc    Remove a service from an appointment and recalc subtotal
 * @access  Protected
 */
export const removeServiceFromAppointment = async (req, res) => {
    const { artistId, appointmentId, serviceId } = req.params;

    try {
        if (!artistId || !appointmentId || !serviceId) {
            logger.warn('Missing required params in removeServiceFromAppointment');
            return res.status(400).json({
                error: 'artistId, appointmentId, and serviceId are required',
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

            // Verify service exists in appointment
            const serviceEntry = await AppointmentService.findOne({
                where: { appointment_id: appointmentId, service_id: serviceId },
                transaction,
            });

            if (!serviceEntry) {
                await transaction.rollback();
                logger.warn(`Service ${serviceId} not attached to appointment ${appointmentId}`);
                return res.status(404).json({
                    message: 'Service not found in this appointment',
                });
            }

            // Remove service
            await AppointmentService.destroy({
                where: { appointment_id: appointmentId, service_id: serviceId },
                transaction,
            });

            // Recalculate subtotal
            const remaining = await AppointmentService.findAll({
                where: { appointment_id: appointmentId },
                transaction,
            });

            const newSubtotal = remaining.reduce(
                (sum, s) => sum + parseFloat(s.price_snapshot),
                0
            );

            await appointment.update({ subtotal: newSubtotal }, { transaction });
            await transaction.commit();

            // Invalidate cache
            await redis.del(`artist:${artistId}:appointment:${appointmentId}`);

            logger.info(`Service ${serviceId} removed from appointment ${appointmentId}`);
            return res.status(200).json({
                message: 'Service removed successfully from appointment',
                updated_subtotal: newSubtotal,
                timestamp: new Date().toISOString(),
            });
        } catch (err) {
            await transaction.rollback();
            logger.error('Database transaction error while removing service');
            return res.status(500).json({
                error: 'Failed to remove service',
                details: err.message,
            });
        }
    } catch (err) {
        logger.error('Unhandled error in removeServiceFromAppointment');
        return res.status(500).json({
            error: 'Something went wrong while removing service',
            details: err.message,
        });
    }
};
