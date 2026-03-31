let messageModel = require("../schemas/messages");
const mongoose = require("mongoose");

// Get all messages between two users
async function getMessagesBetweenUsers(userId1, userId2) {
  try {
    const messages = await messageModel
      .find({
        $or: [
          { from: userId1, to: userId2 },
          { from: userId2, to: userId1 }
        ],
        isDeleted: false
      })
      .populate({
        path: "from",
        select: "username fullName avatarUrl"
      })
      .populate({
        path: "to",
        select: "username fullName avatarUrl"
      })
      .sort({ createdAt: 1 });

    return messages;
  } catch (error) {
    throw new Error(error.message);
  }
}

// Create a new message
async function createMessage(fromUserId, toUserId, messageType, messageText) {
  try {
    const newMessage = new messageModel({
      from: fromUserId,
      to: toUserId,
      messageContent: {
        type: messageType,
        text: messageText
      }
    });

    const savedMessage = await newMessage.save();
    const populatedMessage = await messageModel
      .findById(savedMessage._id)
      .populate({
        path: "from",
        select: "username fullName avatarUrl"
      })
      .populate({
        path: "to",
        select: "username fullName avatarUrl"
      });

    return populatedMessage;
  } catch (error) {
    throw new Error(error.message);
  }
}

// Get latest message from each conversation
async function getLatestConversations(userId) {
  try {
    const userObjectId = new mongoose.Types.ObjectId(userId);
    
    const conversations = await messageModel.aggregate([
      {
        $match: {
          $or: [
            { from: userObjectId },
            { to: userObjectId }
          ],
          isDeleted: false
        }
      },
      {
        $sort: { createdAt: -1 }
      },
      {
        $group: {
          _id: {
            $cond: [
              { $eq: ["$from", userObjectId] },
              "$to",
              "$from"
            ]
          },
          lastMessage: { $first: "$$ROOT" }
        }
      },
      {
        $lookup: {
          from: "users",
          localField: "_id",
          foreignField: "_id",
          as: "userInfo"
        }
      },
      {
        $unwind: "$userInfo"
      },
      {
        $sort: { "lastMessage.createdAt": -1 }
      }
    ]);

    // Populate message content
    const result = await Promise.all(
      conversations.map(async (conv) => {
        const populated = await messageModel
          .findById(conv.lastMessage._id)
          .populate({
            path: "from",
            select: "username fullName avatarUrl"
          })
          .populate({
            path: "to",
            select: "username fullName avatarUrl"
          });
        return {
          otherUser: conv.userInfo,
          lastMessage: populated
        };
      })
    );

    return result;
  } catch (error) {
    throw new Error(error.message);
  }
}

module.exports = {
  getMessagesBetweenUsers,
  createMessage,
  getLatestConversations
};
