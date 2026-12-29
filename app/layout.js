import "./style.css";
export const metadata = {
  title: "ROB Studio",
  description: "Generate a video from your own direction.",
};
export default function Layout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
