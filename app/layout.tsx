import "./globals.css";
export const metadata = {
  title: "SignalPM AI • Customer intelligence",
  description: "From customer conversations to product decisions.",
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
