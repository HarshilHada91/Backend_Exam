var jwt = require("jsonwebtoken");

function authenticate(req, res, next) {
  var authHeader = req.headers.authorization;
  if (!authHeader) {
    return res.status(401).send({ msg: "no token provided" });
  }

  var parts = authHeader.split(" ");
  if (parts.length != 2 || parts[0] != "Bearer") {
    return res.status(401).send({ msg: "bad token format" });
  }

  var token = parts[1];
  try {
    var decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = decoded;
    next();
  } catch (e) {
    if (e.name == "TokenExpiredError") {
      return res.status(401).send({ msg: "token expired" });
    }
    res.status(401).send({ msg: "invalid token" });
  }
}

module.exports = { authenticate };
