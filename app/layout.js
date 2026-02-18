export const metadata = {
  title: "LevelUp \u2014 HR & People Function Diagnostic",
  description: "A 10-minute guided diagnostic to assess the health of your HR function across Operating Model, Processes, and Technology. Powered by LevelUp.",
  icons: { icon: "/favicon.ico" },
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <head>
        <link
          href="https://fonts.googleapis.com/css2?family=DM+Sans:ital,wght@0,400;0,500;0,600;0,700;1,400&display=swap"
          rel="stylesheet"
        />
      </head>
      <body style={{ margin: 0, padding: 0 }}>{children}</body>
    </html>
  );
}
