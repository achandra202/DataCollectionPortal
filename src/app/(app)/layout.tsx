// src/app/(app)/layout.tsx
// Removed Header from here as it's now in the root layout
import { Toaster } from "@/components/ui/toaster"; // Toaster might be duplicated if not handled, but root layout has it.

export default function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col bg-background"> {/* min-h-screen removed as root body handles it */}
      {/* Header removed from here */}
      <div className="flex-grow container mx-auto px-4 py-8"> {/* main tag changed to div for semantic correctness as root layout has main */}
        {children}
      </div>
      <footer className="py-6 text-center text-muted-foreground text-sm border-t"> {/* Added border-t for visual separation */}
        © {new Date().getFullYear()} Forms Portal - Council Of Scientific and Industrial Research. All rights reserved.
      </footer>
      {/* Toaster is in root layout, can be removed if causing issues, but usually fine. */}
    </div>
  );
}
