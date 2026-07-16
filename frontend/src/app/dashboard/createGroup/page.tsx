"use client";

import { useAuth } from "@/context/AuthContext";
import useChat from "@/context/ChatContext";

import { useEffect, useState } from "react";

type User = {
  _id: string;
  realName: string;
  email: string;
};

export default function CreateGroupPage() {
  const [groupName, setGroupName] = useState("");
  const [users, setUsers] = useState<User[]>([]);
  const [selectedUsers, setSelectedUsers] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<{
    text: string;
    type: "success" | "error";
  } | null>(null);

  const [filter, setFilter] = useState<User[]>(users);

  const handleSearch = (e: any) => {
    const search = e.target.value;
    const filterdata = users.filter(
      (u) =>
        u.realName.toLowerCase().includes(search) ||
        u.email.toLowerCase().includes(search),
    );
    setFilter(search !== "" ? filterdata : users);
  };

  useEffect(() => {
    const fetchUsers = async () => {
      try {
        const res = await fetch(
          `${process.env.NEXT_PUBLIC_API_URL}/api/admin/users`,
          { credentials: "include" },
        );
        const data = await res.json();
        setUsers(data);
        setFilter(data);
      } catch (error) {
        console.error("Failed to fetch users:", error);
      }
    };

    fetchUsers();
  }, []);

  const toggleUser = (userId: string) => {
    setSelectedUsers((prev) =>
      prev.includes(userId)
        ? prev.filter((id) => id !== userId)
        : [...prev, userId],
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setMessage(null);

    try {
      const res = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/api/admin/create-group`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
          body: JSON.stringify({ name: groupName, users: selectedUsers }),
        },
      );

      if (!res.ok) throw new Error("Failed to create group");

      setMessage({ text: "Group created successfully!", type: "success" });
      setGroupName("");
      setSelectedUsers([]);
    } catch (error) {
      console.error(error);
      setMessage({
        text: "Error creating group. Please try again.",
        type: "error",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="min-h-full flex items-center justify-center p-4 sm:p-6"
      style={{ background: "var(--background)" }}
    >
      <div
        className="w-full max-w-md rounded-2xl shadow-2xl p-6 sm:p-8"
        style={{
          background: "var(--surface)",
          border: "1px solid var(--border)",
        }}
      >
        {/* Header */}
        <div className="mb-6">
          <h1
            className="text-2xl font-bold"
            style={{ color: "var(--foreground)" }}
          >
            Create Group
          </h1>
          <p className="text-sm mt-1" style={{ color: "var(--muted)" }}>
            Set up a new group conversation
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Group Name */}
          <div>
            <label
              className="block text-sm font-medium mb-1.5"
              style={{ color: "#94a3b8" }}
            >
              Group Name
            </label>
            <input
              type="text"
              value={groupName}
              onChange={(e) => setGroupName(e.target.value)}
              required
              placeholder="Enter group name"
              className="w-full px-4 py-2.5 rounded-lg text-sm outline-none transition-all"
              style={{
                background: "var(--surface-2)",
                border: "1px solid var(--border)",
                color: "var(--foreground)",
              }}
              onFocus={(e) =>
                (e.currentTarget.style.borderColor = "var(--accent)")
              }
              onBlur={(e) =>
                (e.currentTarget.style.borderColor = "var(--border)")
              }
            />
          </div>

          {/* Users List */}
          <div>
            <label
              className="block text-sm font-medium mb-1.5"
              style={{ color: "#94a3b8" }}
            >
              Select Members
              {selectedUsers.length > 0 && (
                <span
                  className="ml-2 text-xs px-1.5 py-0.5 rounded-full"
                  style={{ background: "var(--accent)", color: "#fff" }}
                >
                  {selectedUsers.length} selected
                </span>
              )}
            </label>

            {/* Search */}
            <div className="relative mb-2">
              <div
                className="absolute left-3 top-1/2 -translate-y-1/2"
                style={{ color: "var(--muted)" }}
              >
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  width="14"
                  height="14"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                >
                  <circle cx="11" cy="11" r="8" />
                  <path d="m21 21-4.35-4.35" />
                </svg>
              </div>
              <input
                className="w-full pl-9 pr-4 py-2 text-sm rounded-lg outline-none transition-all"
                placeholder="Search users..."
                type="text"
                onChange={handleSearch}
                style={{
                  background: "var(--surface-2)",
                  border: "1px solid var(--border)",
                  color: "var(--foreground)",
                }}
                onFocus={(e) =>
                  (e.currentTarget.style.borderColor = "var(--accent)")
                }
                onBlur={(e) =>
                  (e.currentTarget.style.borderColor = "var(--border)")
                }
              />
            </div>

            {/* User list */}
            <div
              className="overflow-y-auto slim-scroll rounded-lg"
              style={{
                maxHeight: "180px",
                minHeight: "120px",
                background: "var(--surface-2)",
                border: "1px solid var(--border)",
              }}
            >
              {filter.length > 0 ? (
                filter.map((u) => {
                  const isChecked = selectedUsers.includes(u._id);
                  return (
                    <label
                      key={u._id}
                      className="flex items-center gap-3 px-4 py-2.5 cursor-pointer transition-colors"
                      style={{
                        background: isChecked
                          ? "rgba(59,130,246,0.08)"
                          : "transparent",
                      }}
                      onMouseEnter={(e) => {
                        if (!isChecked)
                          (e.currentTarget as HTMLElement).style.background =
                            "rgba(255,255,255,0.04)";
                      }}
                      onMouseLeave={(e) => {
                        if (!isChecked)
                          (e.currentTarget as HTMLElement).style.background =
                            "transparent";
                      }}
                    >
                      {/* Custom checkbox */}
                      <div
                        className="w-4 h-4 rounded flex items-center justify-center shrink-0 transition-all"
                        style={{
                          background: isChecked
                            ? "var(--accent)"
                            : "transparent",
                          border: isChecked
                            ? "none"
                            : "1.5px solid var(--border)",
                        }}
                      >
                        {isChecked && (
                          <svg
                            xmlns="http://www.w3.org/2000/svg"
                            width="10"
                            height="10"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="#fff"
                            strokeWidth="3"
                          >
                            <path d="M20 6 9 17l-5-5" />
                          </svg>
                        )}
                      </div>
                      <input
                        type="checkbox"
                        checked={isChecked}
                        onChange={() => toggleUser(u._id)}
                        className="hidden"
                      />
                      <div className="min-w-0">
                        <p
                          className="text-sm font-medium truncate"
                          style={{ color: "var(--foreground)" }}
                        >
                          {u.realName}
                        </p>
                        <p
                          className="text-xs truncate"
                          style={{ color: "var(--muted)" }}
                        >
                          {u.email}
                        </p>
                      </div>
                    </label>
                  );
                })
              ) : (
                <p
                  className="text-center text-sm py-6"
                  style={{ color: "var(--muted)" }}
                >
                  No users found
                </p>
              )}
            </div>
          </div>

          {/* Feedback */}
          {message && (
            <p
              className="text-sm text-center py-2 px-3 rounded-lg"
              style={{
                color:
                  message.type === "success"
                    ? "var(--success)"
                    : "var(--danger)",
                background:
                  message.type === "success"
                    ? "rgba(34,197,94,0.1)"
                    : "rgba(239,68,68,0.1)",
                border: `1px solid ${
                  message.type === "success"
                    ? "rgba(34,197,94,0.2)"
                    : "rgba(239,68,68,0.2)"
                }`,
              }}
            >
              {message.text}
            </p>
          )}

          {/* Submit */}
          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 rounded-lg text-sm font-semibold transition-all duration-200"
            style={{
              background: loading ? "var(--border)" : "var(--accent)",
              color: "#fff",
              cursor: loading ? "not-allowed" : "pointer",
            }}
            onMouseEnter={(e) => {
              if (!loading)
                e.currentTarget.style.background = "var(--accent-hover)";
            }}
            onMouseLeave={(e) => {
              if (!loading) e.currentTarget.style.background = "var(--accent)";
            }}
          >
            {loading ? "Creating..." : "Create Group"}
          </button>
        </form>
      </div>
    </div>
  );
}
