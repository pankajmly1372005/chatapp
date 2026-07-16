export interface GroupMessage {
  groupId: string;
  _id: string;
  senderRealname: string;
  message?: string;
  senderNickname: string;
  createdAt: string;
  fileType?: string | "";
  originalName?: string;
  fileName?: string;
  media?: any;
  encrypted?: any;
}
