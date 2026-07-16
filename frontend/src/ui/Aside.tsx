"use client";

import { useAuth } from "@/context/AuthContext";
import useChat from "@/context/ChatContext";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

export default function ChatSidebar() {
  const {
    chats,
    setChats,
    unreadCounts,
    setUnreadCounts,
    showSidebar,
    setSelectedChat,
    setshowSidebar,
    selectedChat,
    setTrustedUser,
    handleStartPrivateChat,
    onlineUsers,
  } = useChat();
  const { user, logout } = useAuth();
  const [isopen, setIsOpen] = useState(false);
  const router = useRouter();

  const adminop = [
    {
      option: "Create User",
      onclick: () => router.push("/dashboard/createUser"),
    },
    {
      option: "Create Group",
      onclick: () => router.push("/dashboard/createGroup"),
    },
  ];
  const userop = [{ option: "Log out", onclick: logout }];

  useEffect(() => {
    if (!user) return;

    const dataUser = async () => {
      if (user?.isTrusted) {
        const data = await fetch(
          `${process.env.NEXT_PUBLIC_API_URL}/api/chat/trusted-users`,
          { credentials: "include" },
        );
        const res = await data.json();
        setTrustedUser(res);
      }
    };

    dataUser();

    const getChats = async () => {
      const res = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/api/chat/my-groups`,
        { credentials: "include" },
      );
      const data = await res.json();
      setChats(data);
      setSelectedChat(data[0]);
    };
    getChats();
  }, [user]);

  return (
    <>
      {/* Mobile overlay */}
      {showSidebar && (
        <div
          className="fixed inset-0 z-30 lg:hidden"
          style={{ background: "rgba(0,0,0,0.5)" }}
          onClick={() => setshowSidebar(false)}
        />
      )}

      <div
        className={`
          fixed top-14 left-0 z-40
          h-[calc(100vh-3.5rem)] w-72
          transition-transform duration-300 ease-in-out
          ${showSidebar ? "translate-x-0" : "-translate-x-full"}
          lg:translate-x-0
          flex flex-col
        `}
        style={{
          background: "var(--surface)",
          borderRight: "1px solid var(--border)",
        }}
      >
        {/* Chat list header */}
        <div
          className="px-4 py-3 text-xs font-semibold uppercase tracking-wider"
          style={{
            color: "var(--muted)",
            borderBottom: "1px solid var(--border)",
          }}
        >
          Conversations
        </div>

        {/* Chat List */}
        <div className="flex-1 overflow-y-auto slim-scroll">
          {chats.length === 0 && (
            <p
              className="text-center text-sm mt-8"
              style={{ color: "var(--muted)" }}
            >
              No conversations yet
            </p>
          )}
          {chats.map((chat, i) => {
            const unread = unreadCounts[chat._id];
            const isSelected = selectedChat?._id === chat._id;
            const chatName = chat.name
              ? chat.name
              : chat.participants?.[0]?.realName || "Unknown";
            const isOnline =
              !chat.name &&
              chat.participants?.[0] &&
              onlineUsers.includes(chat.participants[0]._id);
            const initials = chatName.slice(0, 1).toUpperCase();

            return (
              <button
                // key={chat._id}
                key={i}
                onClick={() => {
                  router.push("chat");
                  if (!selectedChat || selectedChat._id === chat._id) return;
                  setSelectedChat(chat);
                  setshowSidebar(false);
                  setTimeout(() => {
                    setUnreadCounts((prev: any) => ({
                      ...prev,
                      [chat._id]: 0,
                    }));
                  }, 1000);
                }}
                className="w-full flex items-center gap-3 px-4 py-3 text-left transition-colors"
                style={{
                  background: isSelected ? "var(--surface-2)" : "transparent",
                  borderLeft: isSelected
                    ? "2px solid var(--accent)"
                    : "2px solid transparent",
                }}
                onMouseEnter={(e) => {
                  if (!isSelected)
                    e.currentTarget.style.background = "rgba(255,255,255,0.04)";
                }}
                onMouseLeave={(e) => {
                  if (!isSelected)
                    e.currentTarget.style.background = "transparent";
                }}
              >
                {/* Avatar */}
                <div
                  className="shrink-0 w-9 h-9 rounded-full flex items-center justify-center text-sm font-semibold relative"
                  style={{ background: "var(--accent)", color: "#fff" }}
                >
                  {initials}
                  {isOnline && (
                    <span
                      className="absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full border-2"
                      style={{
                        background: "var(--success)",
                        borderColor: "var(--surface)",
                      }}
                    />
                  )}
                </div>

                {/* Name */}
                <span
                  className="flex-1 text-sm truncate"
                  style={{ color: "var(--foreground)" }}
                >
                  {chatName}
                </span>

                {/* Unread badge */}
                {unread > 0 && (
                  <span
                    className="shrink-0 text-xs px-1.5 py-0.5 rounded-full font-medium"
                    style={{ background: "var(--danger)", color: "#fff" }}
                  >
                    {unread}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Profile section */}
        <div
          className="relative"
          style={{ borderTop: "1px solid var(--border)" }}
        >
          <button
            onClick={() => setIsOpen(!isopen)}
            className="w-full flex items-center gap-3 px-4 py-3 transition-colors"
            style={{ color: "var(--foreground)" }}
            onMouseEnter={(e) =>
              (e.currentTarget.style.background = "var(--surface-2)")
            }
            onMouseLeave={(e) =>
              (e.currentTarget.style.background = "transparent")
            }
          >
            {/* Avatar */}
            <div
              className="w-8 h-8 rounded-full flex items-center justify-center text-sm font-semibold shrink-0"
              style={{ background: "#4f46e5", color: "#fff" }}
            >
              {(user?.name || user?.realName || "?").slice(0, 1).toUpperCase()}
            </div>
            <span className="flex-1 text-sm text-left truncate">
              {user?.realName || user?.name}
            </span>
            <svg
              xmlns="http://www.w3.org/2000/svg"
              width="14"
              height="14"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              className={`shrink-0 transition-transform ${isopen ? "rotate-180" : ""}`}
              style={{ color: "var(--muted)" }}
            >
              <path d="m18 15-6-6-6 6" />
            </svg>
          </button>

          {/* Dropdown */}
          {isopen && (
            <div
              className="absolute bottom-full left-2 right-2 mb-1 rounded-xl shadow-2xl overflow-hidden"
              style={{
                background: "var(--surface-2)",
                border: "1px solid var(--border)",
              }}
            >
              {user?.role === "admin" &&
                adminop.map((op, i) => (
                  <button
                    key={i}
                    onClick={op.onclick}
                    className="flex items-center gap-2 w-full text-left px-4 py-2.5 text-sm transition-colors"
                    style={{ color: "var(--foreground)" }}
                    onMouseEnter={(e) =>
                      (e.currentTarget.style.background = "var(--surface)")
                    }
                    onMouseLeave={(e) =>
                      (e.currentTarget.style.background = "transparent")
                    }
                  >
                    {op.option}
                  </button>
                ))}
              <div
                style={{ borderTop: "1px solid var(--border)" }}
                className={user?.role === "admin" ? "" : "hidden"}
              />
              {userop.map((op, i) => (
                <button
                  key={i}
                  onClick={op.onclick}
                  className="flex items-center gap-2 w-full text-left px-4 py-2.5 text-sm transition-colors"
                  style={{ color: "var(--danger)" }}
                  onMouseEnter={(e) =>
                    (e.currentTarget.style.background = "rgba(239,68,68,0.08)")
                  }
                  onMouseLeave={(e) =>
                    (e.currentTarget.style.background = "transparent")
                  }
                >
                  {op.option}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </>
  );
}
