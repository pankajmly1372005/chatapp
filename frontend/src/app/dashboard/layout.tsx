import Header from "@/ui/Header";
import Aside from "@/ui/Aside";
import { ReactNode, Suspense } from "react";

function layout({ children }: { children: ReactNode }) {
  return (
    <div
      className="flex h-full flex-col w-full min-h-dvh"
      style={{ background: "var(--background)" }}
    >
      <Header />
      <div className="flex flex-1 pt-14">
        <Aside />
        <Suspense>
          <div className="flex-1 flex flex-col lg:ml-72 relative min-h-0">
            {children}
          </div>
        </Suspense>
      </div>
    </div>
  );
}

export default layout;
