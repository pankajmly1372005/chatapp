"use client"
import { useAuth } from "@/context/AuthContext";
import { redirect } from "next/navigation";
import { ReactNode } from "react";

function layout({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  
  return user?.role == "admin" ? <>{children}</> : redirect("/login");
}

export default layout;
