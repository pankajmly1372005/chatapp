"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useAuth } from "@/context/AuthContext";
import useChat from "@/context/ChatContext";

export default function CreateUserPage() {
  const { user } = useAuth();

  const [form, setForm] = useState({
    email: "",
    password: "",
    realName: "",
    nickname: "",
    role: "",
  });

  const [message, setMessage] = useState<{
    text: string;
    type: "success" | "error";
  } | null>(null);
  const [loading, setLoading] = useState(false);

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>,
  ) => {
    setForm({ ...form, [e.target.name]: e.target.value });
    setMessage(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setMessage(null);
    setLoading(true);
    try {
      const res = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/api/admin/create-user`,
        {
          method: "POST",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(form),
        },
      );

      const data = await res.json();

      if (!res.ok) {
        setMessage({
          text: data.message || "Something went wrong",
          type: "error",
        });
      } else if (res.status === 201) {
        setMessage({ text: "User created successfully!", type: "success" });
        setForm({
          email: "",
          password: "",
          realName: "",
          nickname: "",
          role: "",
        });
      }
    } catch (error) {
      setMessage({ text: "Server error. Please try again.", type: "error" });
      console.log(error);
    } finally {
      setLoading(false);
    }
  };

  const inputStyle = {
    background: "var(--surface-2)",
    border: "1px solid var(--border)",
    color: "var(--foreground)",
  };

  const inputClass =
    "w-full px-4 py-2.5 rounded-lg text-sm outline-none transition-all";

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
            Create User
          </h1>
          <p className="text-sm mt-1" style={{ color: "var(--muted)" }}>
            Add a new member to the system
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label
              className="block text-sm font-medium mb-1.5"
              style={{ color: "#94a3b8" }}
            >
              Email
            </label>
            <input
              type="email"
              name="email"
              placeholder="user@example.com"
              value={form.email}
              onChange={handleChange}
              required
              className={inputClass}
              style={inputStyle}
              onFocus={(e) =>
                (e.currentTarget.style.borderColor = "var(--accent)")
              }
              onBlur={(e) =>
                (e.currentTarget.style.borderColor = "var(--border)")
              }
            />
          </div>

          <div>
            <label
              className="block text-sm font-medium mb-1.5"
              style={{ color: "#94a3b8" }}
            >
              Password
            </label>
            <input
              type="password"
              name="password"
              placeholder="••••••••"
              value={form.password}
              onChange={handleChange}
              required
              className={inputClass}
              style={inputStyle}
              onFocus={(e) =>
                (e.currentTarget.style.borderColor = "var(--accent)")
              }
              onBlur={(e) =>
                (e.currentTarget.style.borderColor = "var(--border)")
              }
            />
          </div>

          <div>
            <label
              className="block text-sm font-medium mb-1.5"
              style={{ color: "#94a3b8" }}
            >
              Real Name
            </label>
            <input
              type="text"
              name="realName"
              placeholder="Full name"
              value={form.realName}
              onChange={handleChange}
              required
              className={inputClass}
              style={inputStyle}
              onFocus={(e) =>
                (e.currentTarget.style.borderColor = "var(--accent)")
              }
              onBlur={(e) =>
                (e.currentTarget.style.borderColor = "var(--border)")
              }
            />
          </div>

          <div>
            <label
              className="block text-sm font-medium mb-1.5"
              style={{ color: "#94a3b8" }}
            >
              Nickname
            </label>
            <input
              type="text"
              name="nickname"
              placeholder="Display name"
              value={form.nickname}
              onChange={handleChange}
              required
              className={inputClass}
              style={inputStyle}
              onFocus={(e) =>
                (e.currentTarget.style.borderColor = "var(--accent)")
              }
              onBlur={(e) =>
                (e.currentTarget.style.borderColor = "var(--border)")
              }
            />
          </div>

          <div>
            <label
              className="block text-sm font-medium mb-1.5"
              style={{ color: "#94a3b8" }}
            >
              Role
            </label>
            <select
              name="role"
              value={form.role}
              onChange={handleChange}
              required
              className={inputClass}
              style={inputStyle}
              onFocus={(e) =>
                (e.currentTarget.style.borderColor = "var(--accent)")
              }
              onBlur={(e) =>
                (e.currentTarget.style.borderColor = "var(--border)")
              }
            >
              <option value="" style={{ background: "#1c2028" }}>
                Select Role
              </option>
              <option value="admin" style={{ background: "#1c2028" }}>
                Admin
              </option>
              <option value="user" style={{ background: "#1c2028" }}>
                User
              </option>
            </select>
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

          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 rounded-lg text-sm font-semibold transition-all duration-200 mt-2"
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
            {loading ? "Creating..." : "Create User"}
          </button>
        </form>
      </div>
    </div>
  );
}
