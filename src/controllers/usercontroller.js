var db = require("../config/db");
var bcrypt = require("bcrypt");

exports.createUser = async function (req, res) {
  var name = req.body.name;
  var email = req.body.email;
  var pass = req.body.password;
  var role = req.body.role;

  var [r] = await db.query("SELECT id FROM roles WHERE name=?", [role]);
  if (!r.length) {
    return res.status(400).send({ msg: "invalid role" });
  }

  var hash = await bcrypt.hash(pass, 10);
  await db.query(
    "INSERT INTO users (name,email,password,role_id) VALUES (?,?,?,?)",
    [name, email, hash, r[0].id],
  );
  res.status(201).send({ msg: "user created" });
};

exports.getUsers = async function (req, res) {
  var [rows] = await db.query(
    "SELECT u.id, u.name, u.email, r.name as role, u.created_at FROM users u JOIN roles r ON u.role_id=r.id",
  );
  res.send(rows);
};
