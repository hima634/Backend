import multer from 'multer';

const storage = multer.memoryStorage();

const upload = multer({
  storage,

  fileFilter: (req, file, cb) => {
    if (!file) {
      return cb(null, true); // allow no file
    }

    if (file.mimetype.startsWith("image/")) {
      cb(null, true);
    } else {
      cb(new Error("Only image files allowed"), false);
    }
  },

  limits: {
    fileSize: 5 * 1024 * 1024, // 5MB
  },
});

export default upload;
