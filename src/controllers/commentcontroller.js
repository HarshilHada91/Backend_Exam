var db = require("../config/db");

// add comment
exports.addComment = async function (req, res) {
  var ticketId = req.params.id;
  var text = req.body.comment;

  if (!text || text.trim() == "") {
    return res.status(400).send({ msg: "comment cant be empty" });
  }

  try {
    // check ticket exists
    var [t] = await db.query("SELECT id FROM tickets WHERE id=?", [ticketId]);
    if (!t.length) {
      return res.status(404).send({ msg: "ticket not found" });
    }

    var [result] = await db.query(
      "INSERT INTO ticket_comments (ticket_id,user_id,comment) VALUES (?,?,?)",
      [ticketId, req.user.id, text.trim()],
    );

    res.status(201).send({ msg: "comment added", id: result.insertId });
  } catch (e) {
    console.log(e);
    res.status(500).send({ msg: "error" });
  }
};

// get comments for ticket
exports.getComments = async function (req, res) {
  var ticketId = req.params.id;

  try {
    var [t] = await db.query("SELECT id FROM tickets WHERE id=?", [ticketId]);
    if (!t.length) {
      return res.status(404).send({ msg: "ticket not found" });
    }

    var [rows] = await db.query(
      `SELECT c.id, c.comment, c.created_at, 
             u.id as uid, u.name as uname, u.email as uemail,
             r.id as rid, r.name as rname
             FROM ticket_comments c
             JOIN users u ON c.user_id=u.id
             JOIN roles r ON u.role_id=r.id
             WHERE c.ticket_id=?
             ORDER BY c.created_at`,
      [ticketId],
    );

    // format output
    var comments = [];
    for (var i = 0; i < rows.length; i++) {
      var row = rows[i];
      comments.push({
        id: row.id,
        comment: row.comment,
        created_at: row.created_at,
        user: {
          id: row.uid,
          name: row.uname,
          email: row.uemail,
          role: { id: row.rid, name: row.rname },
        },
      });
    }
    res.send(comments);
  } catch (e) {
    console.log(e);
    res.status(500).send({ msg: "error" });
  }
};

// edit comment - only owner
exports.updateComment = async function (req, res) {
  var commentId = req.params.commentId;
  var newText = req.body.comment;

  if (!newText || newText.trim() == "") {
    return res.status(400).send({ msg: "comment required" });
  }

  try {
    var [rows] = await db.query("SELECT * FROM ticket_comments WHERE id=?", [
      commentId,
    ]);
    if (!rows.length) {
      return res.status(404).send({ msg: "comment not found" });
    }

    // only owner can edit
    if (rows[0].user_id != req.user.id) {
      return res.status(403).send({ msg: "not your comment" });
    }

    await db.query("UPDATE ticket_comments SET comment=? WHERE id=?", [
      newText.trim(),
      commentId,
    ]);
    res.send({ msg: "updated" });
  } catch (e) {
    console.log(e);
    res.status(500).send({ msg: "error" });
  }
};

// delete comment - owner or manager
exports.deleteComment = async function (req, res) {
  var commentId = req.params.commentId;

  try {
    var [rows] = await db.query("SELECT * FROM ticket_comments WHERE id=?", [
      commentId,
    ]);
    if (!rows.length) {
      return res.status(404).send({ msg: "not found" });
    }

    // check permission
    if (rows[0].user_id != req.user.id && req.user.role != "MANAGER") {
      return res.status(403).send({ msg: "not allowed" });
    }

    await db.query("DELETE FROM ticket_comments WHERE id=?", [commentId]);
    res.status(204).send();
  } catch (e) {
    console.log(e);
    res.status(500).send({ msg: "error" });
  }
};
