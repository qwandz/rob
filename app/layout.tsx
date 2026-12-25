import "./style.css";
import "./disco.css";
export const metadata = { title: "Last Online · ROB Studio" };
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <div aria-hidden="true" className="club">
          <div />
          <div />
          <div />
        </div>
        {children}
      </body>
    </html>
  );
}
