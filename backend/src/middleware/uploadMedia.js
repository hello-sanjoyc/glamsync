import multer from "multer";
import path from "path";
import sharp from "sharp";

const IMAGE_TYPES = [".jpeg", ".jpg", ".png"];
const VIDEO_TYPES = [".mp4", ".mpeg", ".webm", ".mov", ".avi"];

const resizeDimensions = {
    avatar: { width: 512, height: 512 },
    studio: { width: 1024, height: 768 },
    service: { width: 512, height: 512 },
    gallery: [
        { width: 1024, height: 768 },
        { width: 768, height: 1024 },
    ],
    promotion: { width: 1024, height: 768 },
};

const fileFilter = (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    const mime = file.mimetype.toLowerCase();

    const isImage = IMAGE_TYPES.includes(ext) && mime.startsWith("image/");
    const isVideo = VIDEO_TYPES.includes(ext) && mime.startsWith("video/");

    if (isImage || isVideo) {
        cb(null, true);
    } else if (mime.startsWith("image/")) {
        cb(new Error("Invalid image format. Allowed: jpeg, jpg, png."));
    } else if (mime.startsWith("video/")) {
        cb(
            new Error(
                "Invalid video format. Allowed: mp4, mpeg, webm, mov, avi."
            )
        );
    } else {
        cb(
            new Error(
                "Unsupported file type. Only images and videos are allowed."
            )
        );
    }
};

const upload = multer({
    storage: multer.memoryStorage(),
    fileFilter,
    limits: { fileSize: 10 * 1024 * 1024 },
});

export const uploadMedia = (req, res, next) => {
    const handler = upload.any();
    handler(req, res, (err) => {
        if (err) {
            return res
                .status(400)
                .json({ error: "error here : " + err.message });
        }
        next();
    });
};

export const resizeUploadedImages = async (files, context) => {
    const results = [];

    for (const file of files) {
        const ext = path.extname(file.originalname).toLowerCase();
        const isImage = IMAGE_TYPES.includes(ext);

        if (!isImage) {
            results.push(file);
            continue;
        }

        const dims = resizeDimensions[context?.toLowerCase()];
        if (!dims) throw new Error(`Invalid resize context: ${context}`);

        const metadata = await sharp(file.buffer).metadata();
        const isPortrait = metadata.height > metadata.width;

        const targets = Array.isArray(dims) ? dims : [dims];

        const target =
            targets.find((dim) =>
                isPortrait ? dim.height > dim.width : dim.width > dim.height
            ) || targets[0];

        const resizedBuffer = await sharp(file.buffer)
            .resize(target.width, target.height, { fit: "cover" })
            .toFormat("jpeg")
            .toBuffer();

        results.push({
            originalname: file.originalname,
            mimetype: "image/jpeg",
            buffer: resizedBuffer,
            size: resizedBuffer.length,
            width: target.width,
            height: target.height,
            fieldname: file.fieldname,
            encoding: file.encoding,
        });
    }

    return results;
};
