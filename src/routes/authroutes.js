var express = require("express");
var bcrypt = require("bcrypt");
var jwt = require("jsonwebtoken");
var db = require("../config/db");

var router = express.Router();

// register new user
router.post("/register", async function (req, res) {
  var name = req.body.name;
  var email = req.body.email;
  var pass = req.body.password;

  if (!name || !email || !pass) {
    return res.status(400).send({ msg: "fill all fields" });
  }

  if (pass.length < 6) {
    return res.status(400).send({ msg: "password too short" });
  }

  try {
    // check if email exists
    var [rows] = await db.query("SELECT id FROM users WHERE email=?", [email]);
    if (rows.length > 0) {
      return res.status(400).send({ msg: "email taken" });
    }

    var hash = await bcrypt.hash(pass, 10);
    await db.query(
      "INSERT INTO users (name,email,password,role_id) VALUES (?,?,?,3)",
      [name, email, hash],
    );
    res.status(201).send({ msg: "registered" });
  } catch (err) {
    console.log(err);
    res.status(500).send({ msg: "something went wrong" });
  }
});

// login
router.post("/login", async function (req, res) {
  var email = req.body.email;
  var pass = req.body.password;

  if (!email || !pass) {
    return res.status(400).send({ msg: "enter email and password" });
  }

  try {
    var [rows] = await db.query(
      "SELECT u.*, r.name as role FROM users u JOIN roles r ON u.role_id=r.id WHERE u.email=?",
      [email],
    );

    if (rows.length == 0) {
      return res.status(401).send({ msg: "wrong credentials" });
    }

    var user = rows[0];
    var match = await bcrypt.compare(pass, user.password);

    if (!match) {
      return res.status(401).send({ msg: "wrong credentials" });
    }

    var tkn = jwt.sign(
      { id: user.id, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: "1d" },
    );

    res.send({
      msg: "logged in",
      token: tkn,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    });
  } catch (err) {
    console.log(err);
    res.status(500).send({ msg: "error" });
  }
});

module.exports = router;
