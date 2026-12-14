const multer = require("multer");

module.exports = multer({
  storage: multer.memoryStorage(),
  limits: {
    // Busboy signals its limit as soon as the last permitted byte is reached.
    fileSize: 3 * 1024 * 1024 + 1,
    files: 1,
    fields: 3,
    fieldSize: 40000,
  },
});
