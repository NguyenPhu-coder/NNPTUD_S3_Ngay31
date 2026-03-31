var express = require("express");
var router = express.Router();
let messageModel = require("../schemas/messages");
let messageController = require("../controllers/messages");
let { CheckLogin } = require("../utils/authHandler");

// GET /api/v1/messages/:userID - Get all messages between current user and userID
router.get("/:userID", CheckLogin, async function (req, res, next) {
  try {
    const currentUserId = req.user._id;
    const targetUserId = req.params.userID;

    // Validate if userID is valid MongoDB ObjectId
    if (!currentUserId || !targetUserId) {
      return res.status(400).send({ message: "Missing user ID" });
    }

    const messages = await messageController.getMessagesBetweenUsers(
      currentUserId,
      targetUserId
    );

    res.send({
      success: true,
      data: messages
    });
  } catch (error) {
    res.status(400).send({ success: false, message: error.message });
  }
});

// POST /api/v1/messages/:userID - Send message to userID
router.post("/:userID", CheckLogin, async function (req, res, next) {
  try {
    const currentUserId = req.user._id;
    const targetUserId = req.params.userID;
    const { type, text, filePath } = req.body;

    // Validate input
    if (!targetUserId) {
      return res.status(400).send({ message: "Target user ID is required" });
    }

    if (!type || !["file", "text"].includes(type)) {
      return res.status(400).send({
        message: "Message type is required and must be 'file' or 'text'"
      });
    }

    if (!text) {
      return res.status(400).send({
        message:
          "Message text is required (content for text, file path for file)"
      });
    }

    let messageText = text;

    // If type is file, use filePath as message text
    if (type === "file") {
      messageText = filePath || text;
    }

    const savedMessage = await messageController.createMessage(
      currentUserId,
      targetUserId,
      type,
      messageText
    );

    res.status(201).send({
      success: true,
      message: "Message sent successfully",
      data: savedMessage
    });
  } catch (error) {
    res.status(400).send({ success: false, message: error.message });
  }
});

// GET /api/v1/messages - Get latest message from each conversation
router.get("/", CheckLogin, async function (req, res, next) {
  try {
    const currentUserId = req.user._id;

    const conversations = await messageController.getLatestConversations(
      currentUserId
    );

    res.send({
      success: true,
      data: conversations
    });
  } catch (error) {
    res.status(400).send({ success: false, message: error.message });
  }
});

module.exports = router;
