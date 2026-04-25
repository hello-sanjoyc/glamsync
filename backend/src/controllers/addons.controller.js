import { sequelize } from "../config/db.js";
import { Op } from "sequelize";
import { cache } from "../config/redis.js";
import { logger } from "../config/logger.js";
import { Service } from "../models/Service.js";
import { Addon } from "../models/Addon.js";

/**
 * @route   GET /api/v1/artists/:artistId/addons
 * @desc    Fetch all active addons offered by a specific artist
 * @access  Protected (requires valid JWT)
 */
export const getAddonsByArtist = async (req, res) => {
    const artistId = req.user?.id;
    const cacheKey = `artist:${artistId}:addons`;

    try {
        // Validate request params
        if (!artistId) {
            logger.warn("Artist ID missing in request params");
            return res.status(400).json({ error: "Artist ID is required" });
        }

        // Check Redis cache first
        const cached = await cache.get(cacheKey);
        if (cached) {
            logger.info(`Cache hit for addons of artist ${artistId}`);
            return res.status(200).json(JSON.parse(cached));
        }

        // Begin transaction (for consistent reads)
        const transaction = await sequelize.transaction();

        try {
            // Fetch active addons for the artist
            const addons = await Addon.findAll({
                where: { artist_id: artistId, active: 1 },
                order: [["name", "ASC"]],
                transaction,
            });

            await transaction.commit();

            // Handle case where no addons are found
            if (!addons || addons.length === 0) {
                logger.info(`No addons found for artist ${artistId}`);
                return res.status(404).json({
                    message: "No addons found for this artist",
                    count: 0,
                    data: [],
                    timestamp: new Date().toISOString(),
                });
            }

            // Cache the result for 5 minutes
            await cache.set(
                cacheKey,
                JSON.stringify({
                    message: "Addons fetched successfully",
                    count: addons.length,
                    data: addons,
                    timestamp: new Date().toISOString(),
                }),
                300
            );

            logger.info(
                `Fetched ${addons.length} addons for artist ${artistId}`
            );

            // Send response
            return res.status(200).json({
                message: "Addons fetched successfully",
                count: addons.length,
                data: addons,
                timestamp: new Date().toISOString(),
            });
        } catch (err) {
            await transaction.rollback();
            logger.error("Database transaction error while fetching addons");
            return res.status(500).json({
                error: "Failed to fetch addons due to database error",
                details: err.message,
            });
        }
    } catch (err) {
        logger.error("Unhandled error in getAddonsByArtist");
        return res.status(500).json({
            error: "Something went wrong while fetching addons",
            details: err.message,
        });
    }
};

/**
 * @route   GET /api/v1/artists/:artistId/addons/:addonId
 * @desc    Fetch a specific addon by ID for a given artist
 * @access  Protected (requires valid JWT)
 */
export const getAddonById = async (req, res) => {
    const { artistId, addonId } = req.params;
    const cacheKey = `artist:${artistId}:addon:${addonId}`;

    try {
        // Validate parameters
        if (!artistId || !addonId) {
            logger.warn("Missing artistId or addonId in request params");
            return res.status(400).json({
                error: "Artist ID and Addon ID are required",
            });
        }

        // Check Redis cache
        const cached = await cache.get(cacheKey);
        if (cached) {
            logger.info(`Cache hit for addon ${addonId} of artist ${artistId}`);
            return res.status(200).json(JSON.parse(cached));
        }

        // Begin transaction for consistent reads
        const transaction = await sequelize.transaction();

        try {
            // Fetch addon record
            const addon = await Addon.findOne({
                where: { id: addonId, artist_id: artistId, active: 1 },
                transaction,
            });

            await transaction.commit();

            // Handle no result found
            if (!addon) {
                logger.warn(
                    `Addon with ID ${addonId} not found for artist ${artistId}`
                );
                return res.status(404).json({
                    message: "Addon not found",
                    timestamp: new Date().toISOString(),
                });
            }

            // Cache addon result for 5 minutes
            await cache.set(
                cacheKey,
                JSON.stringify({
                    message: "Addon fetched successfully",
                    data: addon,
                    timestamp: new Date().toISOString(),
                }),
                300
            );

            logger.info(`Fetched addon ID ${addonId} for artist ${artistId}`);

            // Send success response
            return res.status(200).json({
                message: "Addon fetched successfully",
                data: addon,
                timestamp: new Date().toISOString(),
            });
        } catch (err) {
            await transaction.rollback();
            logger.error("Database transaction error while fetching addon");
            return res.status(500).json({
                error: "Failed to fetch addon due to database error",
                details: err.message,
            });
        }
    } catch (err) {
        logger.error("Unhandled error in getAddonById");
        return res.status(500).json({
            error: "Something went wrong while fetching addon",
            details: err.message,
        });
    }
};

/**
 * @route   POST /api/v1/artists/addons
 * @desc    Create a new addon for an artist (addon name must be unique per artist)
 * @access  Protected (requires valid JWT)
 */
export const createAddon = async (req, res) => {
    const artistId = req.user?.id;
    const { name, description, base_price, duration_mins } = req.body;

    try {
        // Validate required parameters
        if (!artistId) {
            logger.warn("Artist ID missing in request params");
            return res.status(400).json({ error: "Artist ID is required" });
        }

        if (!name || !base_price || !duration_mins) {
            logger.warn("Missing required fields for creating an addon");
            return res.status(400).json({
                error: "Name, base_price, and duration_mins are required fields",
            });
        }

        // Begin transaction
        const transaction = await sequelize.transaction();

        try {
            // Check for duplicate addon name (case-insensitive)
            const existingAddon = await Addon.findOne({
                where: {
                    artist_id: artistId,
                    name: sequelize.where(
                        sequelize.fn("LOWER", sequelize.col("name")),
                        Op.eq,
                        name.toLowerCase()
                    ),
                },
                transaction,
            });

            if (existingAddon) {
                await transaction.rollback();
                logger.warn(
                    `Duplicate addon "${name}" attempted for artist ${artistId}`
                );
                return res.status(409).json({
                    error: `You already have addon with the name "${name}".`,
                    timestamp: new Date().toISOString(),
                });
            }

            // Create new addon
            const newAddon = await Addon.create(
                {
                    artist_id: artistId,
                    name,
                    description,
                    base_price,
                    duration_mins,
                    active: 1,
                },
                { transaction }
            );

            await transaction.commit();

            // Invalidate related Redis cache
            const cacheKey = `artist:${artistId}:addons`;
            await cache.del(cacheKey);
            logger.info(
                `Cache invalidated for ${cacheKey} after creating new addon`
            );

            // Log and return response
            logger.info(
                `New addon created successfully for artist ${artistId}`,
                {
                    addonId: newAddon.id,
                    name: newAddon.name,
                }
            );

            const sortedAddons = await Addon.findAll({
                where: { artist_id: artistId },
                order: [["name", "ASC"]],
            });

            return res.status(201).json({
                message: "Addon created successfully",
                data: newAddon,
                addons: sortedAddons,
                timestamp: new Date().toISOString(),
            });
        } catch (err) {
            await transaction.rollback();
            logger.error("Database transaction error during addon creation");
            return res.status(500).json({
                error: "Failed to create addon due to database error",
                details: err.message,
            });
        }
    } catch (err) {
        logger.error("Unhandled error in createAddon");
        return res.status(500).json({
            error: "Something went wrong while creating addon",
            details: err.message,
        });
    }
};

/**
 * @route   PUT /api/v1/artists/addons/:addonId
 * @desc    Update an existing addon for a specific artist
 * @access  Protected (requires valid JWT)
 */
export const updateAddon = async (req, res) => {
    const artistId = req.user?.id;
    const { addonId } = req.params;
    const { name, base_price, duration_mins, active } = req.body;

    try {
        // Validate params
        if (!artistId || !addonId) {
            logger.warn("Missing artistId or addonId in update request");
            return res
                .status(400)
                .json({ error: "Artist ID and Addon ID are required" });
        }

        // Begin transaction
        const transaction = await sequelize.transaction();

        try {
            // Check if addon exists
            const addon = await Addon.findOne({
                where: { id: addonId, artist_id: artistId },
                transaction,
            });

            if (!addon) {
                await transaction.rollback();
                logger.warn(
                    `Addon with ID ${addonId} not found for artist ${artistId}`
                );
                return res.status(404).json({
                    message: "Addon not found",
                    timestamp: new Date().toISOString(),
                });
            }

            // Check for duplicate name (case-insensitive, excluding current addon)
            if (name) {
                const duplicate = await Addon.findOne({
                    where: {
                        artist_id: artistId,
                        id: { [Op.ne]: addonId },
                        name: sequelize.where(
                            sequelize.fn("LOWER", sequelize.col("name")),
                            Op.eq,
                            name.toLowerCase()
                        ),
                    },
                    transaction,
                });

                if (duplicate) {
                    await transaction.rollback();
                    logger.warn(
                        `Duplicate addon name "${name}" detected for artist ${artistId}`
                    );
                    return res.status(409).json({
                        error: `Addon with the name "${name}" already exists for this artist.`,
                        timestamp: new Date().toISOString(),
                    });
                }
            }

            // Prepare fields to update
            const updateFields = {};
            if (name !== undefined) updateFields.name = name;
            if (base_price !== undefined) updateFields.base_price = base_price;
            if (duration_mins !== undefined)
                updateFields.duration_mins = duration_mins;
            if (active !== undefined) updateFields.active = active;

            await Addon.update(updateFields, {
                where: { id: addonId, artist_id: artistId },
                transaction,
            });
            await transaction.commit();

            // Invalidate related Redis cache
            const cacheKeys = [
                `artist:${artistId}:addons`,
                `artist:${artistId}:addon:${addonId}`,
            ];
            for (const key of cacheKeys) {
                await cache.del(key);
                logger.info(`Cache invalidated for ${key} after addon update`);
            }

            // Fetch updated record
            const updatedAddon = await Addon.findOne({
                where: { id: addonId, artist_id: artistId },
            });

            const sortedAddons = await Addon.findAll({
                where: { artist_id: artistId },
                order: [["name", "ASC"]],
            });

            logger.info(
                `Addon ID ${addonId} updated successfully for artist ${artistId}`
            );
            return res.status(200).json({
                message: "Addon updated successfully",
                data: updatedAddon,
                addons: sortedAddons,
                timestamp: new Date().toISOString(),
            });
        } catch (err) {
            await transaction.rollback();
            logger.error("Database transaction error while updating addon");
            return res.status(500).json({
                error: "Failed to update addon due to database error",
                details: err.message,
            });
        }
    } catch (err) {
        logger.error("Unhandled error in updateAddon");
        return res.status(500).json({
            error: "Something went wrong while updating addon",
            details: err.message,
        });
    }
};

/**
 * @route   DELETE /api/v1/artists/:artistId/addons/:addonId
 * @desc    Permanently delete an addon belonging to a specific artist
 * @access  Protected (requires valid JWT)
 */
export const deleteAddon = async (req, res) => {
    const { artistId, addonId } = req.params;

    try {
        // Validate request params
        if (!artistId || !addonId) {
            logger.warn("Missing artistId or addonId in delete request");
            return res
                .status(400)
                .json({ error: "Artist ID and Addon ID are required" });
        }

        // Begin transaction
        const transaction = await sequelize.transaction();

        try {
            // Verify addon exists for this artist
            const addon = await Addon.findOne({
                where: { id: addonId, artist_id: artistId },
                transaction,
            });

            if (!addon) {
                await transaction.rollback();
                logger.warn(
                    `Addon with ID ${addonId} not found for artist ${artistId}`
                );
                return res.status(404).json({
                    message: "Addon not found",
                    timestamp: new Date().toISOString(),
                });
            }

            // Delete addon
            await Addon.destroy({
                where: { id: addonId, artist_id: artistId },
                transaction,
            });
            await transaction.commit();

            // Invalidate related Redis cache
            const cacheKeys = [
                `artist:${artistId}:addons`,
                `artist:${artistId}:addon:${addonId}`,
            ];
            for (const key of cacheKeys) {
                await cache.del(key);
                logger.info(
                    `Cache invalidated for ${key} after addon deletion`
                );
            }

            // Log and return success response
            logger.info(
                `Addon ID ${addonId} deleted successfully for artist ${artistId}`
            );
            return res.status(200).json({
                message: "Addon deleted successfully",
                deleted_addon_id: addonId,
                timestamp: new Date().toISOString(),
            });
        } catch (err) {
            await transaction.rollback();
            logger.error("Database transaction error while deleting addon");
            return res.status(500).json({
                error: "Failed to delete addon due to database error",
                details: err.message,
            });
        }
    } catch (err) {
        logger.error("Unhandled error in deleteAddon");
        return res.status(500).json({
            error: "Something went wrong while deleting addon",
            details: err.message,
        });
    }
};
