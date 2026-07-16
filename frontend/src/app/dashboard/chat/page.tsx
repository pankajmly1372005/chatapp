"use client";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { GroupMessage } from "../../../types/chat";
import useChat from "@/context/ChatContext";
import dayjs from "dayjs";
import isToday from "dayjs/plugin/isToday";
import isYesterday from "dayjs/plugin/isYesterday";
import { getMedia, saveMedia } from "../../../../lib/db/indexedDB";
import { getMessagesFromDB, saveMessagesToDB } from "../../../../lib/db/chatDB";
import {
  getConversationkey,
  saveConversationkey,
} from "../../../../lib/db/conversationKey";
import GroupMembers from "@/ui/GroupMembers";
import { useAuth } from "@/context/AuthContext";
import { Socket } from "socket.io-client";
import formatBytes from "../../../../lib/Tools/fileSize";
import formatDateLabel from "../../../../lib/Tools/formatDate";
import EmojiPicker from "emoji-picker-react";
import {
  decryptMessage,
  deriveConversationKey,
  encryptMessage,
  generateConversationKey,
  importPublicKey,
} from "../../../../lib/crypto2";
import { getKey } from "../../../../lib/db/crypto";
import { clearScreenDown } from "readline";
// import {
//   encryptMessage,
//   importPublicKey,
//   decryptMessage,
// } from "../../../../lib/crypto";

dayjs.extend(isToday);
dayjs.extend(isYesterday);

let typingTimeout: any;

function emitTyping({
  socket,
  chatId,
  userId,
}: {
  socket: Socket;
  chatId: string;
  userId: string;
}) {
  socket.emit("typing", { chatId, userId, isTyping: true });
  clearTimeout(typingTimeout);
  typingTimeout = setTimeout(() => {
    socket.emit("typing", { chatId, userId, isTyping: false });
  }, 5000);
}

// ─── Media grid helper ───────────────────────────────────────────────────────
function MediaGrid({
  msg,
  downloadedFiles,
  handleDownload,
  setSelectedImage,
  setSelectedVideo,
}: {
  msg: GroupMessage;
  downloadedFiles: { [key: string]: string };
  handleDownload: (
    messageId: string,
    fileType: string,
    originalName: string,
    fileIndex: number,
  ) => void;
  setSelectedImage: (url: string) => void;
  setSelectedVideo: (url: string) => void;
}) {
  if (!msg.media || msg.media.length === 0) return null;

  const visualFiles = msg.media.filter(
    (f: any) =>
      f.fileType?.startsWith("image/") || f.fileType?.startsWith("video/"),
  );
  const audioFiles = msg.media.filter((f: any) =>
    f.fileType?.startsWith("audio/"),
  );
  const otherFiles = msg.media.filter(
    (f: any) =>
      f.fileType &&
      !f.fileType.startsWith("image/") &&
      !f.fileType.startsWith("video/") &&
      !f.fileType.startsWith("audio/"),
  );

  const count = visualFiles.length;
  const gridCols =
    count === 1 ? "grid-cols-1" : count === 2 ? "grid-cols-2" : "grid-cols-3";
  const maxShow = 4;
  const overflowCount = count > maxShow ? count - maxShow : 0;
  const shownVisual =
    overflowCount > 0 ? visualFiles.slice(0, maxShow) : visualFiles;

  return (
    <div className="mt-1 space-y-1.5 max-w-sm">
      {/* Image / Video grid */}
      {visualFiles.length > 0 && (
        <div className={`grid ${gridCols} gap-1 rounded-xl overflow-hidden`}>
          {shownVisual.map((file: any, i: number) => {
            const fileIndex = msg.media!.indexOf(file);
            const fileKey = `${msg._id}_${fileIndex}`;
            const isImage = file.fileType?.startsWith("image/");
            const isVideo = file.fileType?.startsWith("video/");
            const isLast = overflowCount > 0 && i === maxShow - 1;

            return (
              <div key={fileKey} className="relative aspect-square">
                {downloadedFiles[fileKey] ? (
                  <>
                    {isImage && (
                      <img
                        src={downloadedFiles[fileKey]}
                        className="w-full h-full object-cover cursor-pointer hover:brightness-90 transition-all"
                        onClick={() =>
                          setSelectedImage(downloadedFiles[fileKey])
                        }
                        alt={file.originalName}
                      />
                    )}
                    {isVideo && (
                      <video
                        src={downloadedFiles[fileKey]}
                        className="w-full h-full object-cover cursor-pointer"
                        onClick={() =>
                          setSelectedVideo(downloadedFiles[fileKey])
                        }
                      />
                    )}
                    {isLast && overflowCount > 0 && (
                      <div
                        className="absolute inset-0 flex items-center justify-center text-white text-xl font-bold cursor-pointer"
                        style={{ background: "rgba(0,0,0,0.55)" }}
                        onClick={() =>
                          setSelectedImage(downloadedFiles[fileKey])
                        }
                      >
                        +{overflowCount + 1}
                      </div>
                    )}
                  </>
                ) : (
                  <button
                    onClick={() =>
                      handleDownload(
                        msg._id,
                        file.fileType,
                        file.originalName,
                        fileIndex,
                      )
                    }
                    className="w-full h-full flex flex-col items-center justify-center gap-1 text-xs transition-colors"
                    style={{
                      background: "var(--surface-2)",
                      color: "var(--muted)",
                      minHeight: "80px",
                    }}
                    onMouseEnter={(e) =>
                      (e.currentTarget.style.background = "#252a36")
                    }
                    onMouseLeave={(e) =>
                      (e.currentTarget.style.background = "var(--surface-2)")
                    }
                  >
                    <span className="text-lg">{isImage ? "🖼" : "🎥"}</span>
                    <span style={{ color: "var(--accent)" }}>Download</span>
                    <span style={{ color: "var(--muted)" }}>
                      {formatBytes(file.fileSize)}
                    </span>
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Audio files */}
      {audioFiles.map((file: any) => {
        const fileIndex = msg.media!.indexOf(file);
        const fileKey = `${msg._id}_${fileIndex}`;
        return (
          <div key={fileKey}>
            {downloadedFiles[fileKey] ? (
              <audio
                controls
                className="w-full max-w-xs"
                style={{ accentColor: "var(--accent)" }}
              >
                <source src={downloadedFiles[fileKey]} type={file.fileType} />
              </audio>
            ) : (
              <button
                onClick={() =>
                  handleDownload(
                    msg._id,
                    file.fileType,
                    file.originalName,
                    fileIndex,
                  )
                }
                className="flex items-center gap-2 px-3 py-2 rounded-lg text-sm transition-colors"
                style={{
                  background: "var(--surface-2)",
                  border: "1px solid var(--border)",
                  color: "var(--foreground)",
                }}
                onMouseEnter={(e) =>
                  (e.currentTarget.style.background = "#252a36")
                }
                onMouseLeave={(e) =>
                  (e.currentTarget.style.background = "var(--surface-2)")
                }
              >
                <span>🎵</span>
                <span className="truncate max-w-40">{file.originalName}</span>
                <span style={{ color: "var(--muted)" }}>
                  {formatBytes(file.fileSize)}
                </span>
              </button>
            )}
          </div>
        );
      })}

      {/* Other files */}
      {otherFiles.map((file: any) => {
        const fileIndex = msg.media!.indexOf(file);
        const fileKey = `${msg._id}_${fileIndex}`;
        return (
          <button
            key={fileKey}
            onClick={() =>
              handleDownload(
                msg._id,
                file.fileType,
                file.originalName,
                fileIndex,
              )
            }
            className="flex items-center gap-2 px-3 py-2 rounded-lg text-sm w-full text-left transition-colors"
            style={{
              background: "var(--surface-2)",
              border: "1px solid var(--border)",
              color: "var(--foreground)",
            }}
            onMouseEnter={(e) => (e.currentTarget.style.background = "#252a36")}
            onMouseLeave={(e) =>
              (e.currentTarget.style.background = "var(--surface-2)")
            }
          >
            <span>📄</span>
            <span className="truncate flex-1">{file.originalName}</span>
            <span style={{ color: "var(--muted)" }}>
              {formatBytes(file.fileSize)}
            </span>
          </button>
        );
      })}
    </div>
  );
}

// ─── Main component ───────────────────────────────────────────────────────────
export default function ChatPage() {
  const [showEmoji, setShowEmoji] = useState(false);
  const handleEmojiClick = (emojiData: any) => {
    setInput((prev) => prev + emojiData.emoji);
  };
  const { user } = useAuth();
  const [openSettings, setOpenSettings] = useState(false);
  const loadingRef = useRef(false);
  const [hasMore, setHasMore] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [oldestDate, setOldestDate] = useState<string | null>(null);
  const chatContainerRef = useRef<HTMLDivElement>(null);
  const isFirstLoad = useRef(true);
  const [messages, setMessages] = useState<GroupMessage[]>([]);
  const [input, setInput] = useState<string>("");
  const [file, setFile] = useState<File[]>([]);
  const messageInputRef = useRef<HTMLTextAreaElement | null>(null);
  const {
    socket,
    unreadCounts,
    selectedChat,
    setSelectedChat,
    setUnreadCounts,
  } = useChat();
  const chat = selectedChat;
  const groupId = String(chat?._id);
  const [selectedVideo, setSelectedVideo] = useState<string | null>(null);
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [isZoomed, setIsZoomed] = useState(false);
  const [downloadedFiles, setDownloadedFiles] = useState<{
    [key: string]: string;
  }>({});

  useEffect(() => {
    if (selectedChat) {
      messageInputRef.current?.focus();
    }
    isFirstLoad.current = true;
    hasFetchedNewMessages.current = false;
    setMessages([]);
    setOldestDate(null);
    setHasMore(true);
    setShowEmoji(false);
  }, [selectedChat]);

  const [isRecording, setIsRecording] = useState(false);
  const [recordedAudio, setRecordedAudio] = useState<Blob | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const hasFetchedNewMessages = useRef(false);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunks = useRef<Blob[]>([]);

  const scrollToBottom = () => {
    chatContainerRef.current?.scrollTo({
      behavior: "smooth",
      top: chatContainerRef.current.scrollHeight,
    });
  };

  useEffect(() => {
    const handleEsc = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setSelectedImage(null);
        setSelectedVideo(null);
        setShowEmoji(false);
      }
    };
    window.addEventListener("keydown", handleEsc);
    return () => window.removeEventListener("keydown", handleEsc);
  }, []);

  useLayoutEffect(() => {
    const container = chatContainerRef.current;
    if (!container) return;
    if (isFirstLoad.current && messages.length > 0) {
      container.scrollTop = container.scrollHeight;
      isFirstLoad.current = false;
    }
  }, [messages]);

  const sendRecordedAudio = async () => {
    if (!recordedAudio) return;
    const formData = new FormData();
    formData.append("files", recordedAudio, "voice-message.webm");
    const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/upload`, {
      method: "POST",
      body: formData,
      credentials: "include",
    });
    const data = await res.json();
    const mediaData = [
      {
        fileName: data[0].fileName,
        fileType: data[0].fileType,
        originalName: "Voice message",
      },
    ];
    if (chat?.name) {
      socket?.emit("sendGroupMessage", {
        groupId,
        message: "",
        media: mediaData,
      });
    } else {
      socket?.emit("sendPrivateMessage", {
        conversationId: selectedChat?._id,
        message: "",
        media: mediaData,
      });
    }
    setRecordedAudio(null);
    setPreviewUrl(null);
  };

  const cancelRecording = () => {
    setRecordedAudio(null);
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setPreviewUrl(null);
  };

  const startRecording = async () => {
    if (!navigator.mediaDevices?.getUserMedia) {
      alert("Your browser does not support audio recording");
      return;
    }
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    const mediaRecorder = new MediaRecorder(stream, {
      mimeType: "audio/webm;codecs=opus",
    });
    mediaRecorderRef.current = mediaRecorder;
    audioChunks.current = [];
    mediaRecorder.ondataavailable = (event) => {
      if (event.data && event.data.size > 0)
        audioChunks.current.push(event.data);
    };
    mediaRecorder.start(100);
    setIsRecording(true);
  };

  const stopRecording = () => {
    const recorder = mediaRecorderRef.current;
    if (!recorder) return;
    recorder.onstop = () => {
      const blob = new Blob(audioChunks.current, {
        type: mediaRecorderRef.current?.mimeType || "audio/webm",
      });
      if (blob.size === 0) {
        alert("Recording too short. Try again.");
        return;
      }
      setRecordedAudio(blob);
      const url = URL.createObjectURL(blob);
      setPreviewUrl(url);
      recorder.stream.getTracks().forEach((track) => track.stop());
    };
    recorder.stop();
    setIsRecording(false);
  };

  useEffect(() => {
    return () => {
      Object.values(downloadedFiles).forEach((url) => URL.revokeObjectURL(url));
    };
  }, [downloadedFiles]);

  const handleDownload = async (
    messageId: string,
    fileType: string,
    originalName: string,
    fileIndex: number,
  ) => {
    try {
      const res = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/api/files/download/${messageId}/${fileIndex}`,
        { credentials: "include" },
      );
      const blob = await res.blob();
      await saveMedia(messageId + "_" + fileIndex, blob);
      const blobUrl = URL.createObjectURL(blob);
      if (
        fileType.startsWith("image/") ||
        fileType.startsWith("audio/") ||
        fileType.startsWith("video/")
      ) {
        setDownloadedFiles((prev) => ({
          ...prev,
          [messageId + "_" + fileIndex]: blobUrl,
        }));
      } else {
        const a = document.createElement("a");
        a.href = blobUrl;
        a.download = originalName || "file";
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(blobUrl);
      }
    } catch (error) {
      console.error("Download failed", error);
    }
  };

  useEffect(() => {
    const container = chatContainerRef.current;
    if (!container || loadingMore) return;
    const isNearBottom =
      container.scrollHeight - container.scrollTop - container.clientHeight <
      120;
    if (isNearBottom) container.scrollTop = container.scrollHeight;
  }, [messages]);

  const LoadOlderMessages = async () => {
    if (!hasMore || loadingRef.current || !oldestDate) return;
    const container = chatContainerRef.current;
    if (!container) return;
    loadingRef.current = true;
    setLoadingMore(true);
    const previousScrollHeight = container.scrollHeight;
    const res = await fetch(
      `${process.env.NEXT_PUBLIC_API_URL}/api/chat/group-messages/${groupId}?before=${oldestDate}&limit=50`,
      { credentials: "include" },
    );
    const data = await res.json();
    const olderMsgs = Array.isArray(data) ? data : data.messages || [];
    if (olderMsgs.length === 0) {
      setHasMore(false);
      setLoadingMore(false);
      loadingRef.current = false;
      return;
    }
    setOldestDate(olderMsgs[0].createdAt);
    setMessages((prev) => [...olderMsgs, ...prev]);
    await saveMessagesToDB(
      olderMsgs.map((m: any) => ({ ...m, chatId: selectedChat?._id })),
    );
    requestAnimationFrame(() => {
      const newScrollHeight = container.scrollHeight;
      container.scrollTop = newScrollHeight - previousScrollHeight;
    });
    setLoadingMore(false);
    loadingRef.current = false;
  };

  const LoadNewMessages = async (lastmsgDate: string) => {
    if (loadingRef.current) return;
    loadingRef.current = true;
    const res = await fetch(
      `${process.env.NEXT_PUBLIC_API_URL}/api/chat/group-messages/${groupId}?after=${lastmsgDate}`,
      { credentials: "include" },
    );
    const data = await res.json();
    const NewerMsgs = Array.isArray(data) ? data : data.messages || [];
    if (NewerMsgs.length === 0) {
      loadingRef.current = false;
      return;
    }
    setMessages((prev) => [...prev, ...NewerMsgs]);
    await saveMessagesToDB(
      NewerMsgs.map((m: any) => ({ ...m, chatId: selectedChat?._id })),
    );
    loadingRef.current = false;
  };

  const fetchMessages = async () => {
    if (groupId === "" || loadingRef.current) return;
    loadingRef.current = true;
    try {
      const res = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/api/chat/group-messages/${groupId}`,
        { credentials: "include" },
      );
      const data = await res.json();
      const msgs = Array.isArray(data) ? data : data.messages || [];
      const currentMessageCount = messages.length;
      if (
        msgs.length > 0 &&
        (currentMessageCount === 0 || msgs.length > currentMessageCount)
      ) {
        setMessages(msgs);
        await saveMessagesToDB(
          msgs.map((m: any) => ({ ...m, chatId: selectedChat?._id })),
        );
        if (msgs.length > 0) setOldestDate(msgs[0].createdAt);
      }
      setHasMore(msgs.length === 15);
    } finally {
      loadingRef.current = false;
    }
  };

  const sendMessage = async () => {
    //check that user have generated key or not

    const pub = selectedChat?.participants?.[0]?.publicKey;
    if (!chat?.name) {
      if (!pub) return alert("not get public key");
    }

    scrollToBottom();
    if (file.length > 30) {
      alert("You can upload maximum 30 files.");
      return;
    }

    if (!socket) return;
    if (!input.trim() && file.length === 0) return;

    let mediaData = null;
    if (file && file.length > 0) {
      const formData = new FormData();
      file.forEach((f) => formData.append("files", f));
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/upload`, {
        method: "POST",
        body: formData,
        credentials: "include",
      });
      const data = await res.json();
      mediaData = data.map((f: any) => ({
        fileName: f.fileName,
        fileType: f.fileType,
        originalName: f.originalName,
        fileSize: f.fileSize,
      }));
    }

    //
    // console.log(selectedChat?.participants?.[0]?.publicKey);
    // const pub = selectedChat?.participants?.[0]?.publicKey;
    // if (!pub) return alert("not get public key");

    let publicKey;
    let encryptedMsg;

    if (pub) {
      const pk = await JSON.parse(pub);
      publicKey = await importPublicKey(pk);
      console.log(user?.realName);
      let sharedKey = await getConversationkey(selectedChat._id.toString());

      if (!sharedKey) {
        if (!user?.realName) return alert("not get private key pls relogin ");
        const privateKey = await getKey(`${user?.realName}`);
        console.log(publicKey);
        sharedKey = await deriveConversationKey(privateKey.pk, publicKey);
        await saveConversationkey((selectedChat?._id).toString(), sharedKey);
      }
      encryptedMsg = await encryptMessage(input.trim(), sharedKey.ck);
    }

    const payload = chat?.name
      ? {
          event: "sendGroupMessage",
          data: { groupId, message: input.trim(), media: mediaData },
        }
      : {
          event: "sendPrivateMessage",
          data: {
            conversationId: selectedChat?._id,
            // message: input.trim(),
            message: encryptedMsg,
            media: mediaData,
          },
        };

    const emitMessage = () => socket.emit(payload.event, payload.data);

    if (!socket.connected) {
      socket.connect();
      socket.once("connect", () => emitMessage());
    } else {
      emitMessage();
    }

    setFile([]);
    if (messageInputRef.current) messageInputRef.current.style.height = "auto";
    setInput("");
  };

  useEffect(() => {
    const loadCachedMedia = async () => {
      const newDownloaded: { [key: string]: string } = {};
      await Promise.all(
        messages.flatMap((msg) =>
          (msg.media || []).map(async (_: any, index: number) => {
            const key = msg._id + "_" + index;
            const media = await getMedia(key);
            if (media?.blob)
              newDownloaded[key] = URL.createObjectURL(media.blob);
          }),
        ),
      ).then(() => {
        if (isFirstLoad.current) scrollToBottom();
      });
      setDownloadedFiles(newDownloaded);
    };
    if (messages.length > 0) loadCachedMedia();
  }, [messages]);

  useEffect(() => {
    const loadLocalChat = async () => {
      if (!selectedChat) return;
      const localMessages = await getMessagesFromDB(
        selectedChat._id.toString(),
      );
      setOldestDate(localMessages[0]?.createdAt || null);
      const lastmsgDate = localMessages[localMessages.length - 1]?.createdAt;
      if (localMessages.length > 0) {
        setMessages(localMessages);
        const unread = unreadCounts[groupId] ?? 0;
        if (unread > 0 && lastmsgDate && !hasFetchedNewMessages.current) {
          setTimeout(() => LoadNewMessages(lastmsgDate), 100);
          hasFetchedNewMessages.current = true;
        }
        if (unread > 0) {
          setUnreadCounts((prev: any) => ({ ...prev, [groupId]: 0 }));
          socket?.emit("markAsRead", { chatId: selectedChat?._id });
        }
      } else {
        fetchMessages();
      }
    };
    loadLocalChat();
  }, [selectedChat, unreadCounts]);

  useEffect(() => {
    if (!socket || !selectedChat) return;
    if (!selectedChat.name) socket.emit("joinPrivate", selectedChat._id);

    socket.on("connect", () => console.log("Connected to socket"));

    const handleNewGroupMessage = async (data: GroupMessage) => {
      console.log(data);
      if (String(data.groupId) === groupId) {
        await saveMessagesToDB([{ ...data, chatId: groupId }]);
        setMessages((prev) => [...prev, data]);
      }
    };

    const handleNewPrivateMessage = async (data: any) => {
      console.log(data.message);

      if (data.conversationId === selectedChat?._id) {
        let sharedKey = await getConversationkey(selectedChat._id.toString());

        if (!sharedKey) {
          console.log("sharedKey is not present");
          const pkk = await JSON.parse(
            selectedChat?.participants?.[0]?.publicKey,
          );
          const pk = await importPublicKey(pkk);

          const privateKey = await getKey(`${user?.realName}`);

          sharedKey = await generateConversationKey(
            selectedChat._id.toString(),
            privateKey.pk,
            pk,
          );
        }

        console.log("sharedKeysharedKey :", sharedKey);
        const de = await decryptMessage(
          data.message.encryptedData,
          data.message.iv,
          sharedKey.ck as CryptoKey,
        );

        console.log("output by socket :", de);
        data.message = de;
        await saveMessagesToDB([{ ...data, chatId: groupId }]);
        setMessages((prev) => [...prev, data]);
      }
    };

    socket.on("newGroupMessage", handleNewGroupMessage);
    socket.on("newPrivateMessage", handleNewPrivateMessage);
    setInput("");

    return () => {
      socket.off("newPrivateMessage", handleNewPrivateMessage);
      socket.off("newGroupMessage", handleNewGroupMessage);
    };
  }, [selectedChat, socket]);

  const chatName = chat?.name
    ? chat.name
    : chat?.participants?.[0]
      ? chat.participants[0].realName
      : "Unknown User";

  const chatInitial = chatName.slice(0, 1).toUpperCase();

  return (
    <div
      className="flex-1 h-full flex flex-col relative"
      style={{ background: "var(--background)" }}
    >
      {/* ── Chat header ── */}
      <div
        className="flex items-center justify-between px-4 py-3 shrink-0"
        style={{
          background: "var(--surface)",
          borderBottom: "1px solid var(--border)",
          minHeight: "56px",
        }}
      >
        <div className="flex items-center gap-3">
          <div
            className="w-9 h-9 rounded-full flex items-center justify-center text-sm font-semibold shrink-0"
            style={{ background: "var(--accent)", color: "#fff" }}
          >
            {chatInitial}
          </div>
          <div>
            <p
              className="text-sm font-semibold"
              style={{ color: "var(--foreground)" }}
            >
              {chatName}
            </p>
            {chat?.name && (
              <p className="text-xs" style={{ color: "var(--muted)" }}>
                Group
              </p>
            )}
          </div>
        </div>

        {user?.role === "admin" && selectedChat?.name && (
          <button
            className="p-2 rounded-lg transition-colors"
            style={{ color: "var(--muted)" }}
            onMouseEnter={(e) =>
              (e.currentTarget.style.color = "var(--foreground)")
            }
            onMouseLeave={(e) => (e.currentTarget.style.color = "var(--muted)")}
            onClick={() => setOpenSettings(true)}
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
            >
              <circle cx="12" cy="12" r="3" />
              <path d="M12 1v4M12 19v4M4.22 4.22l2.83 2.83M16.95 16.95l2.83 2.83M1 12h4M19 12h4M4.22 19.78l2.83-2.83M16.95 7.05l2.83-2.83" />
            </svg>
          </button>
        )}
      </div>

      {/* ── Group members modal ── */}
      {openSettings && user?.role === "admin" && (
        <div
          className="fixed inset-0 z-60 flex items-center justify-center"
          style={{ background: "rgba(0,0,0,0.75)" }}
        >
          <button
            onClick={() => setOpenSettings(false)}
            className="fixed top-5 right-5 text-white text-2xl cursor-pointer z-70"
            style={{ lineHeight: 1 }}
          >
            ✕
          </button>
          <GroupMembers
            id={selectedChat?._id.toString()}
            onClose={() => setOpenSettings(false)}
          />
        </div>
      )}

      {/* ── Messages ── */}
      <div
        ref={chatContainerRef}
        className="flex-1 overflow-y-auto slim-scroll px-4 py-4 space-y-1"
        style={{
          maxHeight: "calc(100vh - 56px - 56px - 70px)",
        }}
        onScroll={(e) => {
          const target = e.currentTarget;
          if (target.scrollTop <= 10 && !loadingMore) LoadOlderMessages();
        }}
      >
        {/* Loading older indicator */}
        {loadingMore && (
          <div className="flex justify-center py-2">
            <span className="text-xs" style={{ color: "var(--muted)" }}>
              Loading older messages...
            </span>
          </div>
        )}

        {messages.map((msg, index) => {
          const currentDate = dayjs(msg.createdAt).format("YYYY-MM-DD");
          const prevDate =
            index > 0
              ? dayjs(messages[index - 1].createdAt).format("YYYY-MM-DD")
              : null;
          const showDate = currentDate !== prevDate;
          const Time = new Date(msg.createdAt).toLocaleTimeString([], {
            hour: "2-digit",
            minute: "2-digit",
            hour12: true,
          });

          return (
            <div key={msg._id}>
              {/* Date separator */}
              {showDate && (
                <div className="flex items-center gap-3 my-4 ">
                  <div
                    className="flex-1 h-px"
                    style={{ background: "var(--border)" }}
                  />
                  <span
                    className="text-xs px-3 py-1 rounded-full shrink-0"
                    style={{
                      background: "var(--surface)",
                      color: "var(--muted)",
                      border: "1px solid var(--border)",
                    }}
                  >
                    {formatDateLabel(msg.createdAt)}
                  </span>
                  <div
                    className="flex-1 h-px"
                    style={{ background: "var(--border)" }}
                  />
                </div>
              )}

              {/* Message row */}
              <div
                className="group flex flex-col px-2 py-1 rounded-lg transition-colors"
                onMouseEnter={(e) =>
                  (e.currentTarget.style.background = "rgba(255,255,255,0.03)")
                }
                onMouseLeave={(e) =>
                  (e.currentTarget.style.background = "transparent")
                }
              >
                {/* Sender + time */}
                <div className="flex items-baseline gap-2 mb-0.5">
                  <span
                    className="text-sm font-semibold"
                    style={{ color: "var(--accent)" }}
                  >
                    {msg.senderRealname
                      ? `${msg.senderRealname}`
                      : msg.senderNickname}
                  </span>
                  {msg.senderRealname && msg.senderNickname && (
                    <span className="text-xs" style={{ color: "var(--muted)" }}>
                      ({msg.senderNickname})
                    </span>
                  )}
                  <span className="text-xs" style={{ color: "var(--muted)" }}>
                    {Time}
                  </span>
                </div>

                {/* Media grid */}
                <MediaGrid
                  msg={msg}
                  downloadedFiles={downloadedFiles}
                  handleDownload={handleDownload}
                  setSelectedImage={setSelectedImage}
                  setSelectedVideo={setSelectedVideo}
                />

                {/* Text message */}
                {msg.message && (
                  <p
                    className="text-sm leading-relaxed mt-1"
                    style={{
                      color: "var(--foreground)",
                      wordBreak: "break-word",
                      overflowWrap: "anywhere",
                      whiteSpace: "pre-wrap",
                      maxWidth: "min(100%, 680px)",
                    }}
                  >
                    {msg.message}
                  </p>
                )}
              </div>
            </div>
          );
        })}

        {/* Image lightbox */}
        {selectedImage && (
          <div
            className="fixed inset-0 flex items-center justify-center z-50"
            style={{ background: "rgba(0,0,0,0.9)" }}
            onClick={() => {
              setSelectedImage(null);
              setIsZoomed(false);
            }}
          >
            <button
              className="absolute top-4 right-4 text-white text-2xl z-10"
              onClick={() => {
                setSelectedImage(null);
                setIsZoomed(false);
              }}
            >
              ✕
            </button>
            <img
              src={selectedImage}
              className={`max-h-[90vh] max-w-[90vw] rounded-lg shadow-2xl transition-transform duration-300 ${
                isZoomed ? "scale-150 cursor-zoom-out" : "cursor-zoom-in"
              }`}
              onClick={(e) => {
                setIsZoomed((p) => !p);
                e.stopPropagation();
              }}
              alt="Preview"
            />
          </div>
        )}

        {/* Video lightbox */}
        {selectedVideo && (
          <div
            className="fixed inset-0 flex items-center justify-center z-50"
            style={{ background: "rgba(0,0,0,0.9)" }}
            onClick={() => setSelectedVideo(null)}
          >
            <button
              className="absolute top-4 right-4 text-white text-2xl z-10"
              onClick={() => setSelectedVideo(null)}
            >
              ✕
            </button>
            <video
              src={selectedVideo}
              controls
              autoPlay
              className="max-h-[90vh] max-w-[90vw] rounded-lg shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            />
          </div>
        )}
      </div>

      {/* ── Input area ── */}
      <div
        className="shrink-0 px-3 py-3 "
        style={{
          background: "var(--surface)",
          borderTop: "1px solid var(--border)",
        }}
      >
        {/* File preview strip */}
        {file.length > 0 && (
          <div className="flex gap-2 overflow-x-auto pb-2 mb-2 slim-scroll">
            {file.map((f, index) => {
              const preview = URL.createObjectURL(f);
              return (
                <div key={index} className="relative shrink-0">
                  {f.type.startsWith("image") ? (
                    <img
                      src={preview}
                      className="w-16 h-16 object-cover rounded-lg"
                      alt={f.name}
                    />
                  ) : (
                    <video
                      src={preview}
                      className="w-16 h-16 object-cover rounded-lg"
                    />
                  )}
                  <button
                    onClick={() =>
                      setFile((prev) => prev.filter((_, i) => i !== index))
                    }
                    className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full text-xs flex items-center justify-center font-bold"
                    style={{ background: "var(--danger)", color: "#fff" }}
                  >
                    ✕
                  </button>
                </div>
              );
            })}
          </div>
        )}

        {/* Voice preview */}
        {previewUrl ? (
          <div className="flex items-center gap-2">
            <audio
              controls
              src={previewUrl}
              className="flex-1 h-9"
              style={{ accentColor: "var(--accent)" }}
            />
            <button
              onClick={cancelRecording}
              className="w-9 h-9 rounded-full flex items-center justify-center text-sm transition-colors"
              style={{ background: "var(--surface-2)", color: "var(--danger)" }}
            >
              ✕
            </button>
            <button
              onClick={sendRecordedAudio}
              className="w-9 h-9 rounded-full flex items-center justify-center text-sm transition-colors"
              style={{ background: "var(--success)", color: "#fff" }}
            >
              ✓
            </button>
          </div>
        ) : (
          <div className="flex items-center gap-2">
            {/* Attach */}
            <label
              className="shrink-0 w-9 h-9 flex items-center justify-center rounded-full cursor-pointer transition-colors"
              style={{ color: "var(--muted)" }}
              onMouseEnter={(e) =>
                (e.currentTarget.style.color = "var(--foreground)")
              }
              onMouseLeave={(e) =>
                (e.currentTarget.style.color = "var(--muted)")
              }
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
              >
                <path d="m21.44 11.05-9.19 9.19a6 6 0 0 1-8.49-8.49l8.57-8.57A4 4 0 1 1 18 8.84l-8.59 8.57a2 2 0 0 1-2.83-2.83l8.49-8.48" />
              </svg>
              <input
                type="file"
                multiple
                className="hidden"
                accept="image/*,video/*"
                onChange={(e) => {
                  const selectedFiles = Array.from(e.target.files || []);
                  setFile((prev) => {
                    const newFiles = selectedFiles.filter(
                      (newFile) =>
                        !prev.some(
                          (existing) =>
                            existing.name === newFile.name &&
                            existing.size === newFile.size &&
                            existing.lastModified === newFile.lastModified,
                        ),
                    );
                    return [...prev, ...newFiles];
                  });
                  e.target.value = "";
                }}
              />
            </label>

            {/* Text input */}
            <div
              className="flex-1 flex items-end rounded-2xl px-4 py-2 gap-2"
              style={{
                background: "var(--surface-2)",
                border: "1px solid var(--border)",
              }}
            >
              <textarea
                ref={messageInputRef}
                value={input}
                onChange={(e) => {
                  setInput(e.target.value);
                  e.target.style.height = "auto";
                  e.target.style.height =
                    Math.min(e.target.scrollHeight, 128) + "px";
                  if (socket && selectedChat) {
                    emitTyping({
                      socket,
                      chatId: groupId,
                      userId: user?._id || "",
                    });
                  }
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey && !isRecording) {
                    e.preventDefault();
                    sendMessage();
                  }
                }}
                placeholder="Type a message…"
                rows={1}
                className={`flex-1 bg-transparent outline-none text-sm resize-none overflow-y-auto slim-scroll ${
                  isRecording ? "hidden" : ""
                }`}
                style={{
                  color: "var(--foreground)",
                  maxHeight: "128px",
                  lineHeight: "1.5",
                }}
              />
              {/* Emoji */}
              <button
                onClick={() => setShowEmoji((prev) => !prev)}
                className="shrink-0 transition-colors "
                style={{ color: "var(--muted)", fontSize: "18px" }}
                onMouseEnter={(e) =>
                  (e.currentTarget.style.color = "var(--foreground)")
                }
                onMouseLeave={(e) =>
                  (e.currentTarget.style.color = "var(--muted)")
                }
              >
                😊
              </button>
            </div>

            {/* Emoji picker */}
            {showEmoji && (
              <div className="absolute bottom-20 right-4 z-50">
                <EmojiPicker
                  onEmojiClick={handleEmojiClick}
                  theme={"dark" as any}
                />
              </div>
            )}

            {/* Send / Mic / Stop */}
            {input || file.length > 0 ? (
              <button
                onClick={sendMessage}
                className="shrink-0 w-9 h-9 rounded-full flex items-center justify-center transition-colors"
                style={{ background: "var(--accent)", color: "#fff" }}
                onMouseEnter={(e) =>
                  (e.currentTarget.style.background = "var(--accent-hover)")
                }
                onMouseLeave={(e) =>
                  (e.currentTarget.style.background = "var(--accent)")
                }
              >
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  width="16"
                  height="16"
                  viewBox="0 0 24 24"
                  fill="currentColor"
                >
                  <path d="M2.01 21 23 12 2.01 3 2 10l15 2-15 2z" />
                </svg>
              </button>
            ) : isRecording ? (
              <button
                onClick={stopRecording}
                className="shrink-0 w-9 h-9 rounded-full flex items-center justify-center animate-pulse"
                style={{ background: "var(--danger)", color: "#fff" }}
              >
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  width="14"
                  height="14"
                  viewBox="0 0 24 24"
                  fill="currentColor"
                >
                  <rect x="6" y="6" width="12" height="12" />
                </svg>
              </button>
            ) : (
              <button
                onClick={startRecording}
                className="shrink-0 w-9 h-9 rounded-full flex items-center justify-center transition-colors"
                style={{
                  background: "var(--surface-2)",
                  color: "var(--muted)",
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.background = "var(--accent)";
                  e.currentTarget.style.color = "#fff";
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.background = "var(--surface-2)";
                  e.currentTarget.style.color = "var(--muted)";
                }}
              >
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  width="16"
                  height="16"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                >
                  <path d="M12 2a3 3 0 0 1 3 3v7a3 3 0 0 1-6 0V5a3 3 0 0 1 3-3Z" />
                  <path d="M19 10v2a7 7 0 0 1-14 0v-2" />
                  <line x1="12" x2="12" y1="19" y2="22" />
                </svg>
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
