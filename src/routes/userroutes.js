var express = require("express");
var bcrypt = require("bcrypt");
var db = require("../config/db");
var { authenticate } = require("../Middleware/authMiddleware");
var { authorize } = require("../Middleware/roleMiddleware");

var router = express.Router();

// create user - manager only
router.post("/", authenticate, authorize("MANAGER"), async function (req, res) {
  var { name, email, password, role_id } = req.body;

  if (!name || !email || !password || !role_id) {
    return res.status(400).send({ msg: "missing fields" });
  }

  var [existing] = await db.query("SELECT id FROM users WHERE email=?", [
    email,
  ]);
  if (existing.length) {
    return res.status(400).send({ msg: "email exists" });
  }

  var hash = await bcrypt.hash(password, 10);
  await db.query(
    "INSERT INTO users (name,email,password,role_id) VALUES (?,?,?,?)",
    [name, email, hash, role_id],
  );
  res.status(201).send({ msg: "user created" });
});

// get all users
router.get("/", authenticate, authorize("MANAGER"), async function (req, res) {
  var [users] = await db.query(
    "SELECT u.id, u.name, u.email, r.name as role, u.created_at FROM users u JOIN roles r ON u.role_id=r.id",
  );
  res.send(users);
});

module.exports = router;
