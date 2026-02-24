var express = require("express");
var cors = require("cors");
require("dotenv").config();

var app = express();
app.use(cors());
app.use(express.json());

// routes
var auth = require("./src/routes/authroutes");
var users = require("./src/routes/userroutes");
var tickets = require("./src/routes/ticketroutes");
var comments = require("./src/routes/commentroutes");

app.use("/auth", auth);
app.use("/users", users);
app.use("/tickets", tickets);
app.use("/tickets", comments);

app.get("/", function (req, res) {
  res.send({ msg: "api working" });
});

// 404
app.use(function (req, res) {
  res.status(404).send({ msg: "not found" });
});

var port = process.env.PORT || 3000;
app.listen(port, function () {
  console.log("running on " + port);
});
