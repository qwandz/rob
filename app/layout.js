import "./style.css";
export const metadata = {
  title: "Folio • Cartoon studio",
  description: "Direct and render a vertical short on this device.",
};
export default function Layout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
