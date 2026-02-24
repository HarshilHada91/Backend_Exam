function authorize() {
  var allowedRoles = Array.from(arguments);
  return function (req, res, next) {
    if (!req.user) {
      return res.status(401).send({ msg: "login first" });
    }
    if (allowedRoles.indexOf(req.user.role) == -1) {
      return res.status(403).send({ msg: "access denied" });
    }
    next();
  };
}

module.exports = { authorize };
