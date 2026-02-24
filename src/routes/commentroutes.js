var express = require("express");
var router = express.Router();
var ctrl = require("../Controllers/commentcontroller");
var { authenticate } = require("../Middleware/authMiddleware");

// comments on tickets
router.post("/:id/comments", authenticate, ctrl.addComment);
router.get("/:id/comments", authenticate, ctrl.getComments);
router.patch("/:id/comments/:commentId", authenticate, ctrl.updateComment);
router.delete("/:id/comments/:commentId", authenticate, ctrl.deleteComment);

module.exports = router;
