export type User = {
  _id: string;
  name: String;
  realName?: String;
  role: String;
  isTrusted: Boolean;
};
export type AuthContextType = {
  user: User | null;
  login: (user: User) => void;
  logout: () => void;
  loading: boolean;
};
export type ChatContext = {};
export type Chat = {
  participants: any;
  realName?: String;
  nickname?: String;
  _id: number;
  name: string;
  message?: string;
  time?: string;
  unread?: number;
  online?: boolean;
  isGroup?: boolean;
  avatar?: string;
  cipherText?: string;
  iv?: string;
  encryptedKey?: string;
};
