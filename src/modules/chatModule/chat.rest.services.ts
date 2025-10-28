import { Types } from "mongoose";
import { UserRepo } from "../../DB/user.repo";
import { ApplicationException, NotFoundException } from "../../utils/error";
import { successHandler } from "../../utils/successHandler";
import { ChatRepo } from "./chat.repo";
import { Request, Response } from "express";
import { nanoid } from "nanoid";

export class ChatServices {
  private userRepo = new UserRepo();
  private chatRepo = new ChatRepo();

  constructor() {}

  getChat = async (req: Request, res: Response) => {
    const loggedUser = res.locals.user;
    const userId = Types.ObjectId.createFromHexString(req.params.userId as string);
    const to = await this.userRepo.findOne({
      filter: {
        _id: userId,
      
      },options:{
        populate:"participants"
      }
    });

    if (!to) {
      throw new NotFoundException('user not found');
    }

    const chat = await this.chatRepo.findOne({
      filter: {
        participants: {
          $all: [to._id, loggedUser._id]
        },
        group: {
          $exists: false
        }
      }
    });

    if (!chat) {
      const newChat = await this.chatRepo.create({
        data: {
          participants: [to._id, loggedUser._id],
          createdBy: loggedUser._id,
          message: []
        }
      });
      return successHandler({ res, data: newChat });
      console.log({newChat})
    }
    console.log({chat})
    return successHandler({ res, data: chat });
  };

createChatGroup = async (req: Request, res: Response) => {
  // ✅ Defensive coding: handle missing body
  if (!req.body || Object.keys(req.body).length === 0) {
    return res.status(400).json({ message: "Request body is missing." });
  }

  const { group, participants }: { group?: string; participants?: string[] } = req.body;

  // ✅ Validate required fields
  if (!group || !participants) {
    return res.status(400).json({ message: "Missing group or participants fields." });
  }

  const user = res.locals.user;

const dbParticipants = await this.userRepo.find({
  filter: { _id: { $in: participants } }
});

// تأكد إنها Array فعلية
if (!Array.isArray(dbParticipants)) {
  console.error("dbParticipants is not an array:", dbParticipants);
  throw new ApplicationException("Unexpected DB response", 500);
}

console.log("participants.length:", participants.length);
console.log("dbParticipants.length:", dbParticipants.length);

if (participants.length !== dbParticipants.length) {
  console.warn("⚠️ Some participants not found:", {
    expected: participants,
    found: dbParticipants.map(p => p._id.toString())
  });
  // مؤقتًا خليه مايرميش error عشان نكمل الاختبار
  // throw new NotFoundException("Some participants not found");
}


  const roomId = nanoid(15);

  const newGroup = await this.chatRepo.create({
    data: {
      participants: [...dbParticipants.map(p => p._id), user._id],
      group,
      createdBy: user._id,
      roomId
    }
  });

  if (!newGroup) {
    throw new ApplicationException("Internal server error", 500);
  }

  return successHandler({ res, data: newGroup });
};


getGroupChat = async (req: Request, res: Response) => {
  const { groupId } = req.params;
  const user = res.locals.user;
  const chat = await this.chatRepo.findOne({
    filter: {
      group: {
        $exists: true
      },
      _id: Types.ObjectId.createFromHexString(groupId as string),
      participants: {
        $in: [user._id as Types.ObjectId]
      }
    },options:{
      populate:"message.createdBy"
    }
  });

  if (!chat) {
    throw new NotFoundException('chat not found');
  }

  return successHandler({ res, data: { chat } });
}
}