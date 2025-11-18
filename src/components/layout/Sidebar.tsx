import { Link, useLocation } from "react-router-dom"
import { cn } from "@/lib/utils"
import {
  LayoutDashboard,
  Library,
  Video,
  BookOpen,
  Settings,
  BarChart3,
  Users,
  FileVideo,
} from "lucide-react"

interface NavItem {
  title: string
  href: string
  icon: React.ComponentType<{ className?: string }>
}

const navItems: NavItem[] = [
  { title: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
  { title: "Library", href: "/library", icon: Library },
  { title: "My Reels", href: "/reels", icon: Video },
  { title: "Courses", href: "/courses", icon: BookOpen },
  { title: "Analytics", href: "/analytics", icon: BarChart3 },
  { title: "Settings", href: "/settings", icon: Settings },
]

const adminNavItems: NavItem[] = [
  { title: "User Management", href: "/admin/users", icon: Users },
  { title: "Content Moderation", href: "/admin/moderation", icon: FileVideo },
]

interface SidebarProps {
  userRole?: string
}

export function Sidebar({ userRole }: SidebarProps) {
  const location = useLocation()

  return (
    <div className="w-[280px] bg-background border-r border-border h-screen fixed left-0 top-0 flex flex-col">
      <div className="p-6 border-b border-border">
        <h1 className="text-xl font-bold text-foreground">Winbro Training</h1>
      </div>
      <nav className="flex-1 p-4 space-y-1">
        {navItems.map((item) => {
          const Icon = item.icon
          const isActive = location.pathname === item.href || location.pathname.startsWith(item.href + "/")
          
          return (
            <Link
              key={item.href}
              to={item.href}
              className={cn(
                "flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium transition-colors",
                isActive
                  ? "bg-muted text-foreground font-bold"
                  : "text-secondary hover:bg-muted/50"
              )}
            >
              <Icon className="h-5 w-5" />
              {item.title}
            </Link>
          )
        })}
        
        {userRole === "admin" && (
          <>
            <div className="pt-4 mt-4 border-t border-border">
              <p className="px-4 text-xs font-semibold text-muted-foreground uppercase mb-2">
                Admin
              </p>
              {adminNavItems.map((item) => {
                const Icon = item.icon
                const isActive = location.pathname === item.href || location.pathname.startsWith(item.href + "/")
                
                return (
                  <Link
                    key={item.href}
                    to={item.href}
                    className={cn(
                      "flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium transition-colors",
                      isActive
                        ? "bg-muted text-foreground font-bold"
                        : "text-secondary hover:bg-muted/50"
                    )}
                  >
                    <Icon className="h-5 w-5" />
                    {item.title}
                  </Link>
                )
              })}
            </div>
          </>
        )}
      </nav>
    </div>
  )
}
