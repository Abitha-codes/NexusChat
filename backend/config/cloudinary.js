// ============================================================
// config/cloudinary.js
// ============================================================
const cloudinary = require("cloudinary").v2;
const { CloudinaryStorage } = require("multer-storage-cloudinary");
const multer = require("multer");

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key:    process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

// ── Profile picture storage ───────────────────────────────────
const profileStorage = new CloudinaryStorage({
  cloudinary,
  params: {
    folder:           "nexus-chat/profiles",
    allowed_formats:  ["jpg","jpeg","png","webp"],
    transformation:   [{ width: 400, height: 400, crop: "fill" }],
  },
});

// ── Chat media storage — images, videos, audio, documents ────
const mediaStorage = new CloudinaryStorage({
  cloudinary,
  params: async (req, file) => {
    const mime = file.mimetype;

    if (mime.startsWith("image/")) {
      return {
        folder:        "nexus-chat/images",
        resource_type: "image",
        allowed_formats: ["jpg","jpeg","png","webp","gif"],
      };
    }

    if (mime.startsWith("video/")) {
      return {
        folder:        "nexus-chat/videos",
        resource_type: "video",
        allowed_formats: ["mp4","mov","webm","avi"],
      };
    }

    if (mime.startsWith("audio/")) {
      return {
        folder:        "nexus-chat/audio",
        resource_type: "video",  // Cloudinary uses 'video' resource_type for audio
        allowed_formats: ["mp3","wav","ogg","webm","m4a"],
      };
    }

    // Everything else: PDFs, Office docs, archives, text files
    // Use resource_type "raw" for arbitrary files — Cloudinary doesn't
    // transform them, but they upload and serve correctly.
    return {
      folder:        "nexus-chat/files",
      resource_type: "raw",
      // No allowed_formats restriction — let any document through
    };
  },
});

const uploadProfile = multer({
  storage: profileStorage,
  limits:  { fileSize: 5  * 1024 * 1024 },  // 5 MB
});

const uploadMedia = multer({
  storage: mediaStorage,
  limits:  { fileSize: 50 * 1024 * 1024 },  // 50 MB
  fileFilter: (_req, file, cb) => {
    // Block executables; accept everything else
    const blocked = ["application/x-msdownload","application/x-sh","application/x-bat"];
    if (blocked.includes(file.mimetype)) {
      return cb(new Error("File type not allowed"), false);
    }
    cb(null, true);
  },
});

module.exports = { cloudinary, uploadProfile, uploadMedia };
