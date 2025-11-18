import { Sidebar } from "./Sidebar"
import { TopNav } from "./TopNav"
import { useCurrentUser } from "@/hooks/useAuth"

interface DashboardLayoutProps {
  children: React.ReactNode
}

export default function DashboardLayout({ children }: DashboardLayoutProps) {
  const { data: user } = useCurrentUser()

  return (
    <div className="flex h-screen bg-background">
      <Sidebar userRole={user?.role} />
      <div className="flex-1 flex flex-col ml-[280px]">
        <TopNav user={user} />
        <main className="flex-1 overflow-y-auto p-6">
          {children}
        </main>
      </div>
    </div>
  )
}
