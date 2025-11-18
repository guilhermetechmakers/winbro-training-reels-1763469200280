import { useParams, Link } from "react-router-dom"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Skeleton } from "@/components/ui/skeleton"
import { ArrowLeft, Play, Download, Share2, Heart, Plus, Edit } from "lucide-react"
import { useQuery } from "@tanstack/react-query"
import { api } from "@/lib/api"
import type { Reel } from "@/types"

export default function ReelDetailPage() {
  const { id } = useParams<{ id: string }>()
  const { data: reel, isLoading } = useQuery({
    queryKey: ["reels", id],
    queryFn: () => api.get<Reel>(`/reels/${id}`),
    enabled: !!id,
  })

  if (isLoading) {
    return (
      <div className="space-y-6 animate-fade-in-up">
        <Skeleton className="h-10 w-32" />
        <Skeleton className="aspect-video w-full" />
        <Skeleton className="h-64 w-full" />
      </div>
    )
  }

  if (!reel) {
    return (
      <div className="text-center py-12">
        <p className="text-secondary">Reel not found</p>
        <Button asChild className="mt-4">
          <Link to="/library">Back to Library</Link>
        </Button>
      </div>
    )
  }

  return (
    <div className="space-y-6 animate-fade-in-up">
      <Button variant="ghost" asChild>
        <Link to="/library">
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back to Library
        </Link>
      </Button>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Video Player */}
        <div className="lg:col-span-2 space-y-4">
          <Card>
            <div className="aspect-video bg-muted rounded-t-lg flex items-center justify-center relative">
              {reel.thumbnail_url ? (
                <img
                  src={reel.thumbnail_url}
                  alt={reel.title}
                  className="w-full h-full object-cover rounded-t-lg"
                />
              ) : (
                <Play className="h-16 w-16 text-muted-foreground" />
              )}
              <div className="absolute bottom-4 left-4 right-4 flex gap-2">
                <Button size="sm" className="flex-1">
                  <Play className="mr-2 h-4 w-4" />
                  Play
                </Button>
                <Button size="sm" variant="outline">
                  <Download className="h-4 w-4" />
                </Button>
                <Button size="sm" variant="outline">
                  <Share2 className="h-4 w-4" />
                </Button>
                <Button size="sm" variant="outline">
                  <Heart className="h-4 w-4" />
                </Button>
              </div>
            </div>
            <CardHeader>
              <CardTitle>{reel.title}</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-secondary mb-4">{reel.description}</p>
              <div className="flex flex-wrap gap-2">
                {reel.tags.map((tag) => (
                  <Badge key={tag} variant="outline">
                    {tag}
                  </Badge>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Transcript */}
          {reel.transcript && reel.transcript.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle>Transcript</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2 max-h-96 overflow-y-auto">
                  {reel.transcript.map((segment, index) => (
                    <div
                      key={index}
                      className="p-2 rounded hover:bg-muted cursor-pointer transition-colors"
                    >
                      <span className="text-xs text-muted-foreground">
                        {Math.floor(segment.start)}s
                      </span>
                      <p className="text-sm mt-1">{segment.text}</p>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}
        </div>

        {/* Metadata Sidebar */}
        <div className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Details</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <p className="text-sm text-muted-foreground">Duration</p>
                <p className="font-medium">{Math.round(reel.duration)} seconds</p>
              </div>
              {reel.machine_model && (
                <div>
                  <p className="text-sm text-muted-foreground">Machine Model</p>
                  <p className="font-medium">{reel.machine_model}</p>
                </div>
              )}
              {reel.tooling && (
                <div>
                  <p className="text-sm text-muted-foreground">Tooling</p>
                  <p className="font-medium">{reel.tooling}</p>
                </div>
              )}
              {reel.process_step && (
                <div>
                  <p className="text-sm text-muted-foreground">Process Step</p>
                  <p className="font-medium">{reel.process_step}</p>
                </div>
              )}
              <div>
                <p className="text-sm text-muted-foreground">Skill Level</p>
                <Badge variant="outline">{reel.skill_level}</Badge>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Status</p>
                <Badge variant={reel.status === "published" ? "success" : "secondary"}>
                  {reel.status.toUpperCase()}
                </Badge>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Actions</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              <Button className="w-full" variant="outline" asChild>
                <Link to={`/reels/${id}/edit`}>
                  <Edit className="mr-2 h-4 w-4" />
                  Edit Reel
                </Link>
              </Button>
              <Button className="w-full" variant="outline">
                <Plus className="mr-2 h-4 w-4" />
                Add to Course
              </Button>
              <Button className="w-full" variant="outline">
                Request Retake
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
