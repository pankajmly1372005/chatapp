import Header from "@/ui/Header";
import Aside from "@/ui/Aside";
import { Suspense } from "react";
import ChatPage from "./page";
import { Chat } from "@/types/types";

function layout() {
  return (
    <div className="flex h-full flex-col w-full ">
      {/* <Header /> */}
      <div className="flex  flex-1 ">
        {/* <Aside /> */}
        <Suspense>
          <ChatPage />
        </Suspense>
      </div>
    </div>
  );
}

export default layout;
