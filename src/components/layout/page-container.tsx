import * as React from "react";

export function PageContainer({ children }: { children: React.ReactNode }) {
  return (
    <div className="mx-auto w-full max-w-5xl min-w-0 flex-1 px-3 py-4 pb-24 md:px-6 md:py-6 md:pb-8">
      {children}
    </div>
  );
}
