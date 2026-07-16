"use client";
import { Chat } from "@/types/types";
import React, {
  createContext,
  SetStateAction,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { connectSocket } from "../../lib/socket";
import { Socket } from "socket.io-client";
import { saveMessagesToDB } from "../../lib/db/chatDB";
import { useAuth } from "./AuthContext";

export type ChatContextValue = {
  trustedUser: Record<string, unknown> | null;
  setTrustedUser: React.Dispatch<
    SetStateAction<Record<string, unknown> | null>
  >;
  chats: Chat[];
  setChats: React.Dispatch<SetStateAction<Chat[]>>;
  selectedChat: Chat | null;
  setSelectedChat: React.Dispatch<SetStateAction<Chat | null>>;
  showSidebar: boolean;
  setshowSidebar: React.Dispatch<SetStateAction<boolean>>;
  unreadCounts: Record<string, number>;
  setUnreadCounts: React.Dispatch<SetStateAction<Record<string, number>>>;
  socket: Socket | null;
  setSocket: React.Dispatch<SetStateAction<Socket | null>>;
  handleStartPrivateChat: (targetUser: { _id: string }) => Promise<void>;
  filterUser: Chat[];
  setFilterUser: React.Dispatch<SetStateAction<Chat[]>>;
  onlineUsers: string[];
};

const ChatContext = createContext<ChatContextValue | undefined>(undefined);

export const ChatProvider = ({ children }: { children: React.ReactNode }) => {
  const [trustedUser, setTrustedUser] = useState<Record<
    string,
    unknown
  > | null>(null);
  const [socket, setSocket] = useState<Socket | null>(null);
  const [chats, setChats] = useState<Chat[]>([]);
  const [filterUser, setFilterUser] = useState(chats);
  const [unreadCounts, setUnreadCounts] = useState<Record<string, number>>({});
  const [showSidebar, setshowSidebar] = useState<boolean>(false);
  const [selectedChat, setSelectedChat] = useState<Chat | null>(null);
  const selectedChatRef = useRef<Chat | null>(null);
  const [onlineUsers, setOnlineUsers] = useState<string[]>([]);
  const { user } = useAuth();

  useEffect(() => {
    selectedChatRef.current = selectedChat;
  }, [selectedChat]);
  useEffect(() => {
    const handleVisibility = () => {
      if (document.visibilityState === "visible") {
        if (socket && !socket.connected) {
          socket.connect();
        }
      }
    };

    document.addEventListener("visibilitychange", handleVisibility);

    return () =>
      document.removeEventListener("visibilitychange", handleVisibility);
  }, [socket]);

  useEffect(() => {
    if (!user) {
      setUnreadCounts({});
      return;
    }

    const loadUnread = async () => {
      try {
        const res = await fetch(
          `${process.env.NEXT_PUBLIC_API_URL}/api/chat/unread`,
          { credentials: "include" },
        );

        if (!res.ok) {
          console.error("Failed to load unread counts", res.status);
          return;
        }

        const data = await res.json();
        const counts: Record<string, number> = {};

        data.forEach((item: any) => {
          counts[item._id] = item.count;
        });
        setUnreadCounts(counts);
      } catch (error) {
        console.error("Unread fetch error", error);
      }
    };

    loadUnread();
  }, [user]);

  // show browser notification
  function showNotification({
    title,
    message,
  }: {
    title: string;
    message: string;
  }) {
    if (Notification.permission === "granted") {
      const notification = new Notification(title, {
        body: message,
      });

      notification.onclick = () => {
        window.focus();
      };
    }
  }

  const handleStartPrivateChat = async (targetUser: any) => {
    if (!targetUser) return;
    const { _id } = targetUser;

    const cha = chats.filter(
      (chat) =>
        chat._id == _id ||
        (chat.participants && chat.participants[0]._id == _id),
    );
    if (cha.length > 0) {
      setSelectedChat(cha[0]);
    } else {
      const res = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/api/chat/dm/${_id}`,
        {
          method: "POST",
          credentials: "include",
          headers: {
            "Content-Type": "application/json",
          },
        },
      );
      const conversation = await res.json();
      console.log(conversation);
      setChats((prev) => [
        conversation,
        ...prev.filter((c) => c._id !== conversation._id),
      ]);

      setSelectedChat(conversation);

      setshowSidebar(false);
      // Join socket room
      console.log("new conversation", conversation);
      socket?.emit("joinPrivate", conversation._id);
    }
    setFilterUser([]);
  };

  useEffect(() => {
    if (!user) {
      if (socket) {
        socket.removeAllListeners();
        socket.disconnect();
        setSocket(null);
      }
      return;
    }

    const token = localStorage.getItem("token");
    if (!token) return;

    const newSocket = connectSocket(token);
    setSocket(newSocket);

    newSocket.on("updateOnlineUsers", (users: string[]) => {
      setOnlineUsers(users);
    });

    newSocket.on("newPrivateMessage", async (data) => {
      const conversationId = data.conversationId;
      if (document.hidden) {
        showNotification({
          title: data.senderNickname,
          // message: data.message,
          message: "have new message",
        });
      }
      console.log("new private");
      const currentChatId = selectedChatRef.current?._id?.toString();

      if (currentChatId && currentChatId === conversationId.toString()) {
        newSocket?.emit("markAsRead", { chatId: conversationId });
        setUnreadCounts((prev) => ({
          ...prev,
          [conversationId]: 0,
        }));
        return;
      }

      setUnreadCounts((prev) => ({
        ...prev,
        [conversationId]: (prev[conversationId] || 0) + 1,
      }));
    });

    newSocket.on("newGroupMessage", async (data) => {
      if (document.hidden) {
        showNotification({ title: data.grpname, message: data.message });
      }
      const currentChatId = selectedChatRef.current?._id?.toString();
      if (currentChatId && currentChatId === data.groupId.toString()) {
        newSocket?.emit("markAsRead", { chatId: data.groupId });
        setUnreadCounts((prev) => ({
          ...prev,
          [data.groupId]: 0,
        }));
      } else {
        setUnreadCounts((prev) => ({
          ...prev,
          [data.groupId]: (prev[data.groupId] || 0) + 1,
        }));
      }
      await saveMessagesToDB([
        {
          ...data,
          chatId: data.groupId,
        },
      ]);
    });

    newSocket.on("newConversation", (conversation) => {
      console.log("new conversation ");
      setChats((prev) => {
        const exists = prev.find((c) => c._id === conversation._id);
        if (exists) return prev;

        return [conversation, ...prev];
      });
    });

    newSocket.on("removedFromGroup", (grp) => {
      console.log("removedFromGroup");
      setChats((prev) => prev.filter((c) => c._id !== grp._id));
    });

    newSocket.on("addedToGroup", (grp) => {
      console.log("addedToGroup");
      setChats((prev) => {
        const exists = prev.find((c) => c._id === grp._id);
        if (exists) return prev;

        return [grp, ...prev];
      });
    });

    newSocket.on("typing", ({ userId, realName }) => {
      console.log(`${realName} is typing...`);
    });
    //
    setInterval(() => {
      newSocket.emit("heartbeat");
    }, 30000);
    //

    newSocket.connect();

    newSocket.on("reconnect", () => {
      console.log("socket reconnected");

      chats.forEach((chat) => {
        if (chat.isGroup) {
          newSocket.emit("joinGroup", chat._id);
        } else {
          newSocket.emit("joinPrivate", chat._id);
        }
      });
    });

    return () => {
      newSocket.removeAllListeners();
      newSocket.disconnect();
      setSocket((current) => (current === newSocket ? null : current));
    };
  }, [user]);

  return (
    <ChatContext.Provider
      value={{
        chats,
        setChats,
        filterUser,
        setFilterUser,
        selectedChat,
        setSelectedChat,
        showSidebar,
        setshowSidebar,
        unreadCounts,
        setUnreadCounts,
        trustedUser,
        setTrustedUser,
        socket,
        setSocket,
        handleStartPrivateChat,
        onlineUsers,
      }}
    >
      {children}
    </ChatContext.Provider>
  );
};

const useChat = () => {
  const ch = useContext(ChatContext);
  if (!ch) {
    throw new Error("useChat must be used within ChatProvider");
  }
  return ch;
};
export default useChat;
