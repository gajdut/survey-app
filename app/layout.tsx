import { ReactNode } from "react";

export const metadata = {
  title: "Тривожність × Резильєнтність",
  description: "Дослідження тривожності та резильєнтності студентів",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="uk">
      <head>
        <link href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700;800&family=Space+Mono:wght@400;700&display=swap" rel="stylesheet" />
      </head>
      <body style={{ margin: 0, padding: 0, background: "#0a0a12" }}>{children}</body>
    </html>
  );
}