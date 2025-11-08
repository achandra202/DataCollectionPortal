import type {Metadata} from 'next';
import './globals.css';
import { Toaster } from "@/components/ui/toaster";
import Header from '@/components/layout/header'; // Import the Header component

export const metadata: Metadata = {
  title: 'Council Of Scientific and Industrial Research',
  description: 'Data collection portal by Council Of Scientific and Industrial Research',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap" rel="stylesheet" />
        <link href="https://fonts.googleapis.com/css2?family=Poppins:wght@400;500;600;700&display=swap" rel="stylesheet" />
      </head>
      <body className="font-body antialiased flex flex-col min-h-screen"> {/* Added flex flex-col min-h-screen */}
        <Header /> {/* Add the Header component here */}
        <main className="flex-grow"> {/* Add flex-grow to main content */}
          {children}
        </main>
        <Toaster />
      </body>
    </html>
  );
}
