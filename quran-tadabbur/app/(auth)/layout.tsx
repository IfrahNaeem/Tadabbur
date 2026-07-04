export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-[calc(100vh-3.5rem)] md:min-h-[calc(100vh-4rem)] flex items-center justify-center bg-gradient-to-br from-[#0F1A2E] via-navy-dark to-navy px-4 py-10">
      {children}
    </div>
  );
}
