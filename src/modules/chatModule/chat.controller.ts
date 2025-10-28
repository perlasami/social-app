import { Router } from "express";
import { ChatServices } from "./chat.rest.services";
import { auth } from "../../middleware/auth.middleware";

const chatRouter = Router({ mergeParams: true });
const chatServices = new ChatServices();

chatRouter.get("/", auth(), chatServices.getChat);
chatRouter.post("/createGroup", auth(), chatServices.createChatGroup);
chatRouter.get("/get-chat-group/:groupId", auth(), chatServices.getGroupChat);
export default chatRouter;
