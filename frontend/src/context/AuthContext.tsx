"use client";

import { User, AuthContextType } from "@/types/types";
import React, { createContext, useContext, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { getKey } from "../../lib/db/crypto";
import { generateKey } from "../../lib/crypto";
// import { getKey, savekey } from "../../lib/db/crypto";
// import { exportPublicKey, generateRSAKeyPair } from "../../lib/crypto";
const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider = ({ children }: { children: React.ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);

  const [loading, setLoading] = useState(true);
  const router = useRouter();

  useEffect(() => {
    const verifyUser = async () => {
      try {
        const token = localStorage.getItem("token");
        if (token) {
          const response = await fetch(
            `${process.env.NEXT_PUBLIC_API_URL}/api/auth/verify`,
            {
              credentials: "include",
            },
          );
          const data = await response.json();
          if (data) {
            if (data.message == "Unauthorized middleware") {
              router.push("/login");
              return;
            }
            setUser(data.user);
            console.log(data);
          }
        } else {
          setUser(null);
          setLoading(false);
          router.push("/login");
          return;
        }
      } catch (error) {
        setUser(null);
        router.push("/login");
      } finally {
        setLoading(false);
      }
    };
    verifyUser();
  }, []);

  const login = async (user: User) => {
    //check private or generate private and  set to indexedDB

    const privatekey = await getKey(user.name as string);
    if (privatekey) return console.log(privatekey);

    try {
      const generatedkey = generateKey({ id: user.name as string });
      if (!generatedkey) return console.log("error in generating keypair  ");
      console.log("key generated and stored in indexedDB");
      setUser(user);
    } catch (e) {
      console.log(e);
      return e;
    }
  };
  console.log("login done");

  const logout = () => {
    setUser(null);
    localStorage.removeItem("token");
    router.push("/login");
  };

  return (
    <AuthContext.Provider value={{ user, login, logout, loading }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within AuthProvider");
  }
  return context;
};
