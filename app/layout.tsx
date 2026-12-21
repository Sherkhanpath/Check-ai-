import "./globals.css";
import localFont from "next/font/local";
import Shell from "@/components/layout/Shell";
import { PRODUCT_NAME, PRODUCT_TAGLINE } from "@/lib/brand";
const inter = localFont({
  src: "../node_modules/@fontsource-variable/inter/files/inter-latin-wght-normal.woff2",
  weight: "100 900",
});
export const metadata = {
  title: PRODUCT_NAME,
  description: PRODUCT_TAGLINE,
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className={inter.className}>
        <Shell>{children}</Shell>
      </body>
    </html>
  );
}
