var db = require("../config/db");

// status flow rules
var nextStatus = {
  OPEN: "IN_PROGRESS",
  IN_PROGRESS: "RESOLVED",
  RESOLVED: "CLOSED",
};

// create ticket
exports.createTicket = async function (req, res) {
  var title = req.body.title;
  var desc = req.body.description;
  var priority = req.body.priority || "MEDIUM";

  if (!title || title.length < 5) {
    return res.status(400).send({ msg: "title too short" });
  }
  if (!desc || desc.length < 10) {
    return res.status(400).send({ msg: "description too short" });
  }

  try {
    await db.query(
      "INSERT INTO tickets (title,description,priority,created_by) VALUES (?,?,?,?)",
      [title, desc, priority, req.user.id],
    );
    res.status(201).send({ msg: "ticket created" });
  } catch (e) {
    console.log(e);
    res.status(500).send({ msg: "error" });
  }
};

// get tickets based on role
exports.getTickets = async function (req, res) {
  var query = `SELECT t.id, t.title, t.description, t.status, t.priority, t.created_at,
        c.id as cid, c.name as cname, c.email as cemail, c.created_at as cdate,
        cr.id as crid, cr.name as crname,
        a.id as aid, a.name as aname, a.email as aemail, a.created_at as adate,
        ar.id as arid, ar.name as arname
        FROM tickets t
        LEFT JOIN users c ON t.created_by=c.id
        LEFT JOIN roles cr ON c.role_id=cr.id
        LEFT JOIN users a ON t.assigned_to=a.id
        LEFT JOIN roles ar ON a.role_id=ar.id`;

  var params = [];

  // filter based on role
  if (req.user.role == "USER") {
    query += " WHERE t.created_by=?";
    params.push(req.user.id);
  } else if (req.user.role == "SUPPORT") {
    query += " WHERE t.assigned_to=?";
    params.push(req.user.id);
  }

  try {
    var [rows] = await db.query(query, params);

    // format result
    var result = [];
    for (var i = 0; i < rows.length; i++) {
      var r = rows[i];
      var ticket = {
        id: r.id,
        title: r.title,
        description: r.description,
        status: r.status,
        priority: r.priority,
        created_at: r.created_at,
        created_by: null,
        assigned_to: null,
      };

      if (r.cid) {
        ticket.created_by = {
          id: r.cid,
          name: r.cname,
          email: r.cemail,
          role: { id: r.crid, name: r.crname },
          created_at: r.cdate,
        };
      }
      if (r.aid) {
        ticket.assigned_to = {
          id: r.aid,
          name: r.aname,
          email: r.aemail,
          role: { id: r.arid, name: r.arname },
          created_at: r.adate,
        };
      }
      result.push(ticket);
    }
    res.send(result);
  } catch (e) {
    console.log(e);
    res.status(500).send({ msg: "error" });
  }
};

// assign ticket to user
exports.assignTicket = async function (req, res) {
  var userId = req.body.userId;
  var ticketId = req.params.id;

  if (!userId) {
    return res.status(400).send({ msg: "userId missing" });
  }

  try {
    // check user exists and is not USER role
    var [user] = await db.query(
      "SELECT r.name as role FROM users u JOIN roles r ON u.role_id=r.id WHERE u.id=?",
      [userId],
    );
    if (!user.length) {
      return res.status(404).send({ msg: "user not found" });
    }
    if (user[0].role == "USER") {
      return res.status(400).send({ msg: "cant assign to regular user" });
    }

    // check ticket exists
    var [ticket] = await db.query("SELECT id FROM tickets WHERE id=?", [
      ticketId,
    ]);
    if (!ticket.length) {
      return res.status(404).send({ msg: "ticket not found" });
    }

    await db.query("UPDATE tickets SET assigned_to=? WHERE id=?", [
      userId,
      ticketId,
    ]);
    res.send({ msg: "assigned" });
  } catch (e) {
    console.log(e);
    res.status(500).send({ msg: "error" });
  }
};

// update status
exports.updateStatus = async function (req, res) {
  var newStatus = req.body.status;
  var ticketId = req.params.id;

  if (!newStatus) {
    return res.status(400).send({ msg: "status required" });
  }

  try {
    var [rows] = await db.query("SELECT * FROM tickets WHERE id=?", [ticketId]);
    if (!rows.length) {
      return res.status(404).send({ msg: "ticket not found" });
    }

    var ticket = rows[0];

    // check valid transition
    if (nextStatus[ticket.status] != newStatus) {
      return res.status(400).send({ msg: "invalid status change" });
    }

    await db.query("UPDATE tickets SET status=? WHERE id=?", [
      newStatus,
      ticketId,
    ]);

    // log the change
    await db.query(
      "INSERT INTO ticket_status_logs (ticket_id,old_status,new_status,changed_by) VALUES (?,?,?,?)",
      [ticketId, ticket.status, newStatus, req.user.id],
    );

    res.send({ msg: "status changed" });
  } catch (e) {
    console.log(e);
    res.status(500).send({ msg: "error" });
  }
};

// delete ticket
exports.deleteTicket = async function (req, res) {
  var ticketId = req.params.id;

  try {
    var [ticket] = await db.query("SELECT id FROM tickets WHERE id=?", [
      ticketId,
    ]);
    if (!ticket.length) {
      return res.status(404).send({ msg: "not found" });
    }

    await db.query("DELETE FROM tickets WHERE id=?", [ticketId]);
    res.status(204).send();
  } catch (e) {
    console.log(e);
    res.status(500).send({ msg: "error" });
  }
};
