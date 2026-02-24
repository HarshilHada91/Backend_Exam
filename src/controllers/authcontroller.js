var db = require("../config/db");
var bcrypt = require("bcrypt");
var jwt = require("jsonwebtoken");

exports.login = async function (req, res) {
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

    if (!rows.length) {
      return res.status(401).send({ msg: "wrong credentials" });
    }

    var user = rows[0];
    var match = await bcrypt.compare(pass, user.password);

    if (!match) {
      return res.status(401).send({ msg: "wrong credentials" });
    }

    var token = jwt.sign(
      { id: user.id, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: "1d" },
    );

    res.send({
      msg: "logged in",
      token: token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    });
  } catch (e) {
    console.log(e);
    res.status(500).send({ msg: "error" });
  }
};
