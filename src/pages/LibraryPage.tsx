import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { Search, Filter, Video } from "lucide-react"
import { Link } from "react-router-dom"
import { useQuery } from "@tanstack/react-query"
import { api } from "@/lib/api"
import type { Reel } from "@/types"

export default function LibraryPage() {
  const [searchQuery, setSearchQuery] = useState("")
  const [selectedTags, setSelectedTags] = useState<string[]>([])

  const { data: reels, isLoading } = useQuery({
    queryKey: ["reels", "all", searchQuery],
    queryFn: () => api.get<Reel[]>(`/reels?search=${encodeURIComponent(searchQuery)}`),
  })

  const filteredReels = reels?.filter((reel) => {
    if (selectedTags.length === 0) return true
    return selectedTags.every((tag) => reel.tags.includes(tag))
  })

  const allTags = Array.from(new Set(reels?.flatMap((r) => r.tags) || []))

  return (
    <div className="space-y-6 animate-fade-in-up">
      <div>
        <h1 className="text-3xl font-bold">Content Library</h1>
        <p className="text-secondary mt-1">Discover and browse training reels</p>
      </div>

      {/* Search and Filters */}
      <Card>
        <CardContent className="p-4">
          <div className="flex gap-4">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search reels, transcripts, tags..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10"
              />
            </div>
            <Button variant="outline">
              <Filter className="mr-2 h-4 w-4" />
              Filters
            </Button>
          </div>

          {/* Tags Filter */}
          {allTags.length > 0 && (
            <div className="mt-4 flex flex-wrap gap-2">
              {allTags.map((tag) => (
                <Badge
                  key={tag}
                  variant={selectedTags.includes(tag) ? "default" : "outline"}
                  className="cursor-pointer"
                  onClick={() => {
                    setSelectedTags((prev) =>
                      prev.includes(tag)
                        ? prev.filter((t) => t !== tag)
                        : [...prev, tag]
                    )
                  }}
                >
                  {tag}
                </Badge>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Reels Grid */}
      {isLoading ? (
        <div className="grid gap-4 md:grid-cols-3 lg:grid-cols-4">
          {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
            <Skeleton key={i} className="h-64" />
          ))}
        </div>
      ) : filteredReels && filteredReels.length > 0 ? (
        <div className="grid gap-4 md:grid-cols-3 lg:grid-cols-4">
          {filteredReels.map((reel) => (
            <Link key={reel.id} to={`/reels/${reel.id}`} className="group">
              <Card className="card-hover h-full">
                <div className="aspect-video bg-muted rounded-t-lg flex items-center justify-center">
                  {reel.thumbnail_url ? (
                    <img
                      src={reel.thumbnail_url}
                      alt={reel.title}
                      className="w-full h-full object-cover rounded-t-lg"
                    />
                  ) : (
                    <Video className="h-12 w-12 text-muted-foreground" />
                  )}
                </div>
                <CardHeader>
                  <div className="flex items-start justify-between mb-2">
                    <Badge variant={reel.status === "published" ? "success" : "secondary"}>
                      {reel.status.toUpperCase()}
                    </Badge>
                    <span className="text-xs text-muted-foreground">
                      {Math.round(reel.duration)}s
                    </span>
                  </div>
                  <CardTitle className="text-base group-hover:text-primary transition-colors line-clamp-2">
                    {reel.title}
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-secondary line-clamp-2 mb-3">
                    {reel.description}
                  </p>
                  {reel.tags && reel.tags.length > 0 && (
                    <div className="flex flex-wrap gap-1">
                      {reel.tags.slice(0, 2).map((tag) => (
                        <Badge key={tag} variant="outline" className="text-xs">
                          {tag}
                        </Badge>
                      ))}
                      {reel.tags.length > 2 && (
                        <Badge variant="outline" className="text-xs">
                          +{reel.tags.length - 2}
                        </Badge>
                      )}
                    </div>
                  )}
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      ) : (
        <Card>
          <CardContent className="py-12 text-center">
            <Video className="h-12 w-12 mx-auto mb-4 text-muted-foreground opacity-50" />
            <p className="text-secondary">No reels found. Try adjusting your search or filters.</p>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
