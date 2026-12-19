import { Geist } from "next/font/google";
import "./globals.css";
import NotificationProvider from "../src/components/notifications/NotificationProvider";

const geist = Geist({
  variable: "--font-geist",
  subsets: ["latin"],
});

export const metadata = {
  title: "QALB — Islamic Preparation & Worship",
  description: "Your daily Islamic preparation and worship dashboard",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" className={geist.variable}>
      <body><NotificationProvider>{children}</NotificationProvider></body>
    </html>
  );
}
