import type { Metadata } from "next";
import { MentorProvider } from "@/context/MentorContext";
import "./globals.css";

export const metadata: Metadata = {
  title: "Student Career Mentor | Turn Career Goals Into Daily Achievements",
  description:
    "An AI-powered platform that helps students organise their learning, improve technical skills and prepare for internships and placements.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-dvh flex flex-col bg-slate-50 text-slate-900 selection:bg-indigo-100 selection:text-indigo-900">
        <MentorProvider>{children}</MentorProvider>
      </body>
    </html>
  );
}
