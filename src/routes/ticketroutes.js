var express = require("express");
var router = express.Router();
var ctrl = require("../Controllers/ticketcontroller");
var { authenticate } = require("../Middleware/authMiddleware");
var { authorize } = require("../Middleware/roleMiddleware");

// ticket routes
router.post("/", authenticate, authorize("USER", "MANAGER"), ctrl.createTicket);
router.get("/", authenticate, ctrl.getTickets);
router.patch(
  "/:id/assign",
  authenticate,
  authorize("MANAGER", "SUPPORT"),
  ctrl.assignTicket,
);
router.patch(
  "/:id/status",
  authenticate,
  authorize("MANAGER", "SUPPORT"),
  ctrl.updateStatus,
);
router.delete("/:id", authenticate, authorize("MANAGER"), ctrl.deleteTicket);

module.exports = router;
