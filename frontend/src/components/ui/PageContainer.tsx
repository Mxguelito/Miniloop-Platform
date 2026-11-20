
import type { ReactNode } from "react";

interface PageContainerProps {
  children: ReactNode;
  className?: string;
}

function PageContainer({
  children,
  className = "",
}: PageContainerProps) {
  return (
    <main className={`page-container ${className}`}>
      {children}
    </main>
  );
}

export default PageContainer;
