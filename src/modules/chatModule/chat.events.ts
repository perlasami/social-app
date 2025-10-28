import { NotFoundException } from "../../utils/error";
import { AuthenticatedSocket } from "../gateway/gateway";
import { ChatSocketServices } from "./chat.socket.services";


export class ChatEvent {
  private chatSocketServices = new ChatSocketServices();
  private chatModel: any;

  constructor(chatModel?: any) {
    this.chatModel = chatModel;
  }

  sendMessage = async (socket: AuthenticatedSocket) => {
    socket.on('sendMessage', (data) => {
      return this.chatSocketServices.sendMessage(socket, data);
    });
    socket.on('join_room', (data) => {
  return this.chatSocketServices.joinRoom(socket, data.roomId);
})

  };
  joinRoom = async (socket: AuthenticatedSocket) => {
  socket.on('joinRoom', (data) => {
    return this.chatSocketServices.joinRoom(socket, data);
  });
}

sendGroupeMessage = async (socket: AuthenticatedSocket, data: { content: string, groupId: string }) => {
  try {
    const createdBy = socket.user?._id;
    const group = await this.chatModel.findOne({
      filter: {
        _id: data.groupId,
        participants: {
          $in: socket.user?._id
        },
        group: {
          $exists: true
        }
      }
    });

    if (!group) {
      throw new NotFoundException('group not found');
    }

    await group.updateOne({
      $push: {
        message: {
          content: data.content,
          createdBy
        }
      }
    });

    socket.emit('successMessage', data.content);
    socket.to(group.roomId as string).emit('newMessage', {
      content: data.content,
      from: socket.user
    });
  } catch (error) {
    socket.emit('customError', error);
  }
}
  
}