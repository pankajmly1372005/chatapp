"use client";

import useChat from "@/context/ChatContext";
import { useRef } from "react";

const Navbar = () => {
  const {
    trustedUser,
    filterUser,
    setFilterUser,
    chats,
    handleStartPrivateChat,
    showSidebar,
    setshowSidebar,
  } = useChat();
  const searchRef = useRef();
  const handleSearch = async (e: any) => {
    e.preventDefault();
    let combo;
    {
      trustedUser?.length > 0
        ? (combo = [...chats, ...trustedUser])
        : (combo = [...chats]);
    }

    const value = e.target.value;

    if (value == "") {
      setFilterUser([]);
      return;
    }

    const filter = combo.filter(
      (user) =>
        user.name?.toLowerCase().includes(value.toLowerCase()) ||
        user.realName?.toLowerCase().includes(value.toLowerCase()) ||
        user.nickname?.toLowerCase().includes(value.toLowerCase()),
    );
    setFilterUser(filter);
  };

  return (
    <nav
      className="fixed top-0 left-0 w-full z-50 px-4 sm:px-6"
      style={{
        background: "var(--surface)",
        borderBottom: "1px solid var(--border)",
        height: "56px",
        display: "flex",
        alignItems: "center",
      }}
    >
      <div className="w-full flex items-center justify-between gap-3">
        {/* Brand */}
        <div
          className="text-lg font-bold tracking-tight shrink-0"
          style={{ color: "var(--foreground)" }}
        >
          AnonyX
        </div>

        {/* Search */}
        <div className="relative flex-1 max-w-xs sm:max-w-sm">
          <div
            className="absolute left-3 top-1/2 -translate-y-1/2"
            style={{ color: "var(--muted)" }}
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              width="15"
              height="15"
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
            type="text"
            ref={searchRef}
            className="w-full pl-9 pr-4 py-1.5 text-sm rounded-lg outline-none transition-all"
            placeholder="Search chats..."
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
          {/* Search dropdown */}
          {filterUser.length > 0 && (
            <div
              className="absolute top-full mt-1 left-0 w-full rounded-lg shadow-xl overflow-hidden z-50"
              style={{
                background: "var(--surface)",
                border: "1px solid var(--border)",
              }}
            >
              {filterUser.map((user, i) => (
                <button
                  key={i}
                  className="w-full text-left px-4 py-2.5 text-sm transition-colors"
                  style={{ color: "var(--foreground)" }}
                  onMouseEnter={(e) =>
                    (e.currentTarget.style.background = "var(--surface-2)")
                  }
                  onMouseLeave={(e) =>
                    (e.currentTarget.style.background = "transparent")
                  }
                  onClick={() => {
                    handleStartPrivateChat(user);
                    setFilterUser([]);
                    searchRef.current.value = "";
                  }}
                >
                  {user?.name?.toLowerCase() ||
                    user?.realName?.toLowerCase() ||
                    user?.nickname?.toLowerCase()}
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="opacity-0 max:lg-hidden">.</div>

        {/* Mobile hamburger */}
        <button
          className="lg:hidden p-1.5 rounded-lg transition-colors"
          aria-label="Toggle menu"
          onClick={() => setshowSidebar(!showSidebar)}
          style={{ color: "var(--muted)" }}
          onMouseEnter={(e) =>
            (e.currentTarget.style.color = "var(--foreground)")
          }
          onMouseLeave={(e) => (e.currentTarget.style.color = "var(--muted)")}
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            width="22"
            height="22"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M4 6h16" />
            <path d="M7 12h13" />
            <path d="M10 18h10" />
          </svg>
        </button>
      </div>
    </nav>
  );
};

export default Navbar;
