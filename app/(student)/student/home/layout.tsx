export default function DashboardLayout({
  children,
  upload,
}: Readonly<{
  children: React.ReactNode;
  upload: React.ReactNode;
}>) {
  return (
    <>
      {children}
      {upload}
    </>
  );
}
