import { useState, useEffect } from "react"
import { useParams, Link, useNavigate } from "react-router-dom"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import { toast } from "sonner"
import { format } from "date-fns"
import {
  ArrowLeft,
  Save,
  History,
  RefreshCw,
  FileText,
  Lock,
  X,
  Check,
  Clock,
  AlertCircle,
} from "lucide-react"

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Badge } from "@/components/ui/badge"
import { Skeleton } from "@/components/ui/skeleton"
import { Separator } from "@/components/ui/separator"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { api } from "@/lib/api"
import { cn } from "@/lib/utils"
import type { Reel, ReelVersion, MetadataChangeHistory, ReprocessJob, TranscriptSegment } from "@/types"

const metadataSchema = z.object({
  title: z.string().min(1, "Title is required"),
  description: z.string().min(1, "Description is required"),
  machine_model: z.string().optional(),
  tooling: z.string().optional(),
  process_step: z.string().optional(),
  skill_level: z.enum(["beginner", "intermediate", "advanced"]),
  language: z.string().default("en"),
  visibility: z.enum(["public", "tenant", "internal"]),
  status: z.enum(["draft", "pending", "published", "archived"]),
})

type MetadataForm = z.infer<typeof metadataSchema>

export default function EditReelPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const [tags, setTags] = useState<string[]>([])
  const [tagInput, setTagInput] = useState("")
  const [selectedVersion, setSelectedVersion] = useState<ReelVersion | null>(null)
  const [reprocessDialogOpen, setReprocessDialogOpen] = useState(false)
  const [reprocessSettings, setReprocessSettings] = useState({
    resolution: "1080p",
    bitrate: "5000k",
  })
  const [transcript, setTranscript] = useState<TranscriptSegment[]>([])
  const [editingTranscript, setEditingTranscript] = useState(false)

  // Fetch reel data
  const { data: reel, isLoading } = useQuery({
    queryKey: ["reels", id],
    queryFn: () => api.get<Reel>(`/reels/${id}`),
    enabled: !!id,
  })

  // Fetch version history
  const { data: versions } = useQuery({
    queryKey: ["reels", id, "versions"],
    queryFn: () => api.get<ReelVersion[]>(`/reels/${id}/versions`),
    enabled: !!id,
  })

  // Fetch change history
  const { data: changeHistory } = useQuery({
    queryKey: ["reels", id, "change-history"],
    queryFn: () => api.get<MetadataChangeHistory[]>(`/reels/${id}/change-history`),
    enabled: !!id,
  })

  // Fetch reprocess job status
  const { data: reprocessJob } = useQuery({
    queryKey: ["reels", id, "reprocess-job"],
    queryFn: () => api.get<ReprocessJob | null>(`/reels/${id}/reprocess-job`),
    enabled: !!id,
    refetchInterval: (query) => {
      const job = query.state.data as ReprocessJob | null | undefined
      return job?.status === "processing" ? 5000 : false
    },
  })

  // Initialize form with reel data
  const {
    register,
    handleSubmit,
    formState: { errors, isDirty },
    reset,
    watch,
    setValue,
  } = useForm<MetadataForm>({
    resolver: zodResolver(metadataSchema),
    defaultValues: reel
      ? {
          title: reel.title,
          description: reel.description,
          machine_model: reel.machine_model || "",
          tooling: reel.tooling || "",
          process_step: reel.process_step || "",
          skill_level: reel.skill_level,
          language: reel.language,
          visibility: "tenant" as const,
          status: reel.status,
        }
      : undefined,
  })

  // Update form when reel data loads
  useEffect(() => {
    if (reel) {
      reset({
        title: reel.title,
        description: reel.description,
        machine_model: reel.machine_model || "",
        tooling: reel.tooling || "",
        process_step: reel.process_step || "",
        skill_level: reel.skill_level,
        language: reel.language,
        visibility: "tenant" as const,
        status: reel.status,
      })
      setTags(reel.tags || [])
      setTranscript(reel.transcript || [])
    }
  }, [reel, reset])

  // Update metadata mutation
  const updateMetadataMutation = useMutation({
    mutationFn: async (data: MetadataForm & { tags: string[] }) => {
      return api.put(`/reels/${id}`, data)
    },
    onSuccess: () => {
      toast.success("Metadata updated successfully")
      queryClient.invalidateQueries({ queryKey: ["reels", id] })
      queryClient.invalidateQueries({ queryKey: ["reels", id, "change-history"] })
    },
    onError: (error: any) => {
      toast.error(`Failed to update metadata: ${error.message}`)
    },
  })

  // Rollback version mutation
  const rollbackVersionMutation = useMutation({
    mutationFn: async (versionId: string) => {
      return api.post(`/reels/${id}/versions/${versionId}/rollback`, {})
    },
    onSuccess: () => {
      toast.success("Version rolled back successfully")
      queryClient.invalidateQueries({ queryKey: ["reels", id] })
      queryClient.invalidateQueries({ queryKey: ["reels", id, "versions"] })
      setSelectedVersion(null)
    },
    onError: (error: any) => {
      toast.error(`Failed to rollback version: ${error.message}`)
    },
  })

  // Reprocess video mutation
  const reprocessMutation = useMutation({
    mutationFn: async (settings: { resolution: string; bitrate: string }) => {
      return api.post(`/reels/${id}/reprocess`, settings)
    },
    onSuccess: () => {
      toast.success("Video reprocessing started")
      setReprocessDialogOpen(false)
      queryClient.invalidateQueries({ queryKey: ["reels", id, "reprocess-job"] })
    },
    onError: (error: any) => {
      toast.error(`Failed to start reprocessing: ${error.message}`)
    },
  })

  // Update transcript mutation
  const updateTranscriptMutation = useMutation({
    mutationFn: async (transcript: TranscriptSegment[]) => {
      return api.put(`/reels/${id}/transcript`, { transcript })
    },
    onSuccess: () => {
      toast.success("Transcript updated successfully")
      setEditingTranscript(false)
      queryClient.invalidateQueries({ queryKey: ["reels", id] })
    },
    onError: (error: any) => {
      toast.error(`Failed to update transcript: ${error.message}`)
    },
  })

  const onSubmit = (data: MetadataForm) => {
    updateMetadataMutation.mutate({ ...data, tags })
  }

  const addTag = () => {
    if (tagInput.trim() && !tags.includes(tagInput.trim())) {
      setTags([...tags, tagInput.trim()])
      setTagInput("")
    }
  }

  const removeTag = (tag: string) => {
    setTags(tags.filter((t) => t !== tag))
  }

  const handleRollback = () => {
    if (selectedVersion) {
      rollbackVersionMutation.mutate(selectedVersion.id)
    }
  }

  const handleReprocess = () => {
    reprocessMutation.mutate(reprocessSettings)
  }

  const handleSaveTranscript = () => {
    updateTranscriptMutation.mutate(transcript)
  }

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60)
    const secs = Math.floor(seconds % 60)
    return `${mins}:${secs.toString().padStart(2, "0")}`
  }

  if (isLoading) {
    return (
      <div className="space-y-6 animate-fade-in-up">
        <Skeleton className="h-10 w-32" />
        <Skeleton className="h-96 w-full" />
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
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button variant="ghost" asChild>
            <Link to={`/reels/${id}`}>
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back to Reel
            </Link>
          </Button>
          <div>
            <h1 className="text-3xl font-bold">Edit Reel</h1>
            <p className="text-secondary mt-1">Manage metadata, versions, and transcript</p>
          </div>
        </div>
        <Badge variant={reel.status === "published" ? "success" : "secondary"}>
          {reel.status.toUpperCase()}
        </Badge>
      </div>

      {/* Main Content Tabs */}
      <Tabs defaultValue="metadata" className="space-y-6">
        <TabsList>
          <TabsTrigger value="metadata">Metadata</TabsTrigger>
          <TabsTrigger value="versions">Version History</TabsTrigger>
          <TabsTrigger value="reprocess">Reprocess</TabsTrigger>
          <TabsTrigger value="transcript">Transcript</TabsTrigger>
          <TabsTrigger value="permissions">Permissions</TabsTrigger>
        </TabsList>

        {/* Metadata Tab */}
        <TabsContent value="metadata" className="space-y-6">
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Basic Information</CardTitle>
                <CardDescription>Update the reel's title, description, and metadata</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="title">Title *</Label>
                  <Input
                    id="title"
                    {...register("title")}
                    placeholder="Machine Setup: Tool Change"
                  />
                  {errors.title && (
                    <p className="text-sm text-destructive">{errors.title.message}</p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="description">Description *</Label>
                  <Textarea
                    id="description"
                    {...register("description")}
                    placeholder="Brief description of what this reel covers..."
                    rows={4}
                  />
                  {errors.description && (
                    <p className="text-sm text-destructive">{errors.description.message}</p>
                  )}
                </div>

                <div className="grid gap-4 md:grid-cols-2">
                  <div className="space-y-2">
                    <Label htmlFor="machine_model">Machine Model</Label>
                    <Input
                      id="machine_model"
                      {...register("machine_model")}
                      placeholder="CNC-5000"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="tooling">Tooling</Label>
                    <Input
                      id="tooling"
                      {...register("tooling")}
                      placeholder="End Mill #4"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="process_step">Process Step</Label>
                  <Input
                    id="process_step"
                    {...register("process_step")}
                    placeholder="Setup, Maintenance, Troubleshooting"
                  />
                </div>

                <div className="grid gap-4 md:grid-cols-2">
                  <div className="space-y-2">
                    <Label htmlFor="skill_level">Skill Level *</Label>
                    <select
                      id="skill_level"
                      {...register("skill_level")}
                      className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                    >
                      <option value="beginner">Beginner</option>
                      <option value="intermediate">Intermediate</option>
                      <option value="advanced">Advanced</option>
                    </select>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="language">Language</Label>
                    <Input
                      id="language"
                      {...register("language")}
                      placeholder="en"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="tags">Tags</Label>
                  <div className="flex gap-2">
                    <Input
                      id="tags"
                      value={tagInput}
                      onChange={(e) => setTagInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault()
                          addTag()
                        }
                      }}
                      placeholder="Add a tag and press Enter"
                    />
                    <Button type="button" onClick={addTag} variant="outline">
                      Add
                    </Button>
                  </div>
                  {tags.length > 0 && (
                    <div className="flex flex-wrap gap-2 mt-2">
                      {tags.map((tag) => (
                        <Badge key={tag} variant="outline" className="cursor-pointer">
                          {tag}
                          <X
                            className="ml-2 h-3 w-3"
                            onClick={() => removeTag(tag)}
                          />
                        </Badge>
                      ))}
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>

            {/* Change History */}
            {changeHistory && changeHistory.length > 0 && (
              <Card>
                <CardHeader>
                  <CardTitle>Change History</CardTitle>
                  <CardDescription>Recent changes to this reel's metadata</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {changeHistory.slice(0, 5).map((change) => (
                      <div
                        key={change.id}
                        className="flex items-start justify-between p-3 rounded-lg border border-border hover:bg-muted/50 transition-colors"
                      >
                        <div className="flex-1">
                          <p className="text-sm font-medium">
                            {change.field_name.replace(/_/g, " ").replace(/\b\w/g, (l) => l.toUpperCase())}
                          </p>
                          <div className="flex items-center gap-2 mt-1 text-xs text-secondary">
                            <span className="line-through">{change.old_value || "empty"}</span>
                            <span>→</span>
                            <span>{change.new_value || "empty"}</span>
                          </div>
                          <p className="text-xs text-muted-foreground mt-1">
                            {format(new Date(change.changed_at), "MMM d, yyyy 'at' h:mm a")}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Actions */}
            <div className="flex gap-4 justify-end">
              <Button
                type="button"
                variant="outline"
                onClick={() => navigate(`/reels/${id}`)}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={updateMetadataMutation.isPending || !isDirty}
              >
                {updateMetadataMutation.isPending ? (
                  <>
                    <Clock className="mr-2 h-4 w-4 animate-spin" />
                    Saving...
                  </>
                ) : (
                  <>
                    <Save className="mr-2 h-4 w-4" />
                    Save Changes
                  </>
                )}
              </Button>
            </div>
          </form>
        </TabsContent>

        {/* Version History Tab */}
        <TabsContent value="versions" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Version History</CardTitle>
              <CardDescription>
                View and restore previous versions of this reel
              </CardDescription>
            </CardHeader>
            <CardContent>
              {versions && versions.length > 0 ? (
                <div className="space-y-3">
                  {versions.map((version) => (
                    <div
                      key={version.id}
                      className="flex items-start justify-between p-4 rounded-lg border border-border hover:bg-muted/50 transition-colors"
                    >
                      <div className="flex-1">
                        <div className="flex items-center gap-2">
                          <Badge variant="outline">Version {version.version_number}</Badge>
                          <p className="text-sm text-secondary">
                            {format(new Date(version.created_at), "MMM d, yyyy 'at' h:mm a")}
                          </p>
                        </div>
                        <p className="text-sm mt-2">{version.change_description}</p>
                        <p className="text-xs text-muted-foreground mt-1">
                          Created by: {version.created_by}
                        </p>
                      </div>
                      <Dialog>
                        <DialogTrigger asChild>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => setSelectedVersion(version)}
                          >
                            <History className="mr-2 h-4 w-4" />
                            View Details
                          </Button>
                        </DialogTrigger>
                        <DialogContent>
                          <DialogHeader>
                            <DialogTitle>Version {version.version_number} Details</DialogTitle>
                            <DialogDescription>
                              {version.change_description}
                            </DialogDescription>
                          </DialogHeader>
                          <div className="space-y-4 py-4">
                            <div>
                              <p className="text-sm font-medium mb-2">Metadata Snapshot</p>
                              <div className="space-y-2 text-sm">
                                <div className="flex justify-between">
                                  <span className="text-secondary">Title:</span>
                                  <span>{version.metadata_snapshot.title}</span>
                                </div>
                                {version.metadata_snapshot.machine_model && (
                                  <div className="flex justify-between">
                                    <span className="text-secondary">Machine Model:</span>
                                    <span>{version.metadata_snapshot.machine_model}</span>
                                  </div>
                                )}
                                <div className="flex justify-between">
                                  <span className="text-secondary">Skill Level:</span>
                                  <span className="capitalize">
                                    {version.metadata_snapshot.skill_level}
                                  </span>
                                </div>
                              </div>
                            </div>
                          </div>
                          <DialogFooter>
                            <Button
                              variant="outline"
                              onClick={() => setSelectedVersion(null)}
                            >
                              Cancel
                            </Button>
                            <Button
                              onClick={handleRollback}
                              disabled={rollbackVersionMutation.isPending}
                            >
                              {rollbackVersionMutation.isPending ? (
                                <>
                                  <Clock className="mr-2 h-4 w-4 animate-spin" />
                                  Rolling back...
                                </>
                              ) : (
                                <>
                                  <History className="mr-2 h-4 w-4" />
                                  Rollback to This Version
                                </>
                              )}
                            </Button>
                          </DialogFooter>
                        </DialogContent>
                      </Dialog>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8 text-secondary">
                  <History className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
                  <p>No version history available</p>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Reprocess Tab */}
        <TabsContent value="reprocess" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Reprocess Video</CardTitle>
              <CardDescription>
                Re-encode the video with different quality settings
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              {reprocessJob && reprocessJob.status !== "completed" && (
                <div className="p-4 rounded-lg border border-border bg-muted/50">
                  <div className="flex items-center gap-2 mb-2">
                    {reprocessJob.status === "processing" ? (
                      <Clock className="h-5 w-5 text-primary animate-spin" />
                    ) : reprocessJob.status === "failed" ? (
                      <AlertCircle className="h-5 w-5 text-destructive" />
                    ) : (
                      <Clock className="h-5 w-5 text-secondary" />
                    )}
                    <p className="font-medium">
                      Status: {reprocessJob.status.charAt(0).toUpperCase() + reprocessJob.status.slice(1)}
                    </p>
                  </div>
                  {reprocessJob.status === "processing" && (
                    <p className="text-sm text-secondary">
                      Processing video... This may take several minutes.
                    </p>
                  )}
                  {reprocessJob.status === "failed" && reprocessJob.error_message && (
                    <p className="text-sm text-destructive mt-2">
                      Error: {reprocessJob.error_message}
                    </p>
                  )}
                </div>
              )}

              <div className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="resolution">Resolution</Label>
                  <Select
                    value={reprocessSettings.resolution}
                    onValueChange={(value) =>
                      setReprocessSettings({ ...reprocessSettings, resolution: value })
                    }
                  >
                    <SelectTrigger id="resolution">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="720p">720p (HD)</SelectItem>
                      <SelectItem value="1080p">1080p (Full HD)</SelectItem>
                      <SelectItem value="1440p">1440p (2K)</SelectItem>
                      <SelectItem value="2160p">2160p (4K)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="bitrate">Bitrate</Label>
                  <Select
                    value={reprocessSettings.bitrate}
                    onValueChange={(value) =>
                      setReprocessSettings({ ...reprocessSettings, bitrate: value })
                    }
                  >
                    <SelectTrigger id="bitrate">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="2000k">2000 kbps (Low)</SelectItem>
                      <SelectItem value="5000k">5000 kbps (Medium)</SelectItem>
                      <SelectItem value="8000k">8000 kbps (High)</SelectItem>
                      <SelectItem value="12000k">12000 kbps (Very High)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <Button
                onClick={() => setReprocessDialogOpen(true)}
                disabled={reprocessJob?.status === "processing"}
              >
                <RefreshCw className="mr-2 h-4 w-4" />
                Start Reprocessing
              </Button>

              <Dialog open={reprocessDialogOpen} onOpenChange={setReprocessDialogOpen}>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Confirm Reprocessing</DialogTitle>
                    <DialogDescription>
                      This will re-encode the video with the selected quality settings. The process
                      may take several minutes.
                    </DialogDescription>
                  </DialogHeader>
                  <div className="space-y-2 py-4">
                    <div className="flex justify-between text-sm">
                      <span className="text-secondary">Resolution:</span>
                      <span>{reprocessSettings.resolution}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-secondary">Bitrate:</span>
                      <span>{reprocessSettings.bitrate}</span>
                    </div>
                  </div>
                  <DialogFooter>
                    <Button
                      variant="outline"
                      onClick={() => setReprocessDialogOpen(false)}
                    >
                      Cancel
                    </Button>
                    <Button
                      onClick={handleReprocess}
                      disabled={reprocessMutation.isPending}
                    >
                      {reprocessMutation.isPending ? (
                        <>
                          <Clock className="mr-2 h-4 w-4 animate-spin" />
                          Starting...
                        </>
                      ) : (
                        <>
                          <RefreshCw className="mr-2 h-4 w-4" />
                          Start Reprocessing
                        </>
                      )}
                    </Button>
                  </DialogFooter>
                </DialogContent>
              </Dialog>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Transcript Tab */}
        <TabsContent value="transcript" className="space-y-6">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle>Transcript Editor</CardTitle>
                  <CardDescription>
                    Edit the time-aligned transcript. Click timestamps to seek in the video.
                  </CardDescription>
                </div>
                {!editingTranscript && (
                  <Button
                    variant="outline"
                    onClick={() => setEditingTranscript(true)}
                  >
                    <FileText className="mr-2 h-4 w-4" />
                    Edit Transcript
                  </Button>
                )}
              </div>
            </CardHeader>
            <CardContent>
              {transcript.length > 0 ? (
                <div className="space-y-4">
                  <div className="max-h-96 overflow-y-auto space-y-2">
                    {transcript.map((segment, index) => (
                      <div
                        key={segment.id || index}
                        className={cn(
                          "p-3 rounded-lg border border-border transition-colors",
                          editingTranscript
                            ? "hover:bg-muted/50 cursor-text"
                            : "hover:bg-primary/10 cursor-pointer"
                        )}
                        onClick={() => {
                          if (!editingTranscript) {
                            // Seek to timestamp in video player
                            // This would integrate with the video player component
                            toast.info(`Seeking to ${formatTime(segment.start)}`)
                          }
                        }}
                      >
                        <div className="flex items-center gap-2 mb-1">
                          <span className="text-xs text-secondary font-mono">
                            {formatTime(segment.start)} → {formatTime(segment.end)}
                          </span>
                          {segment.confidence && (
                            <Badge variant="outline" className="text-xs">
                              {Math.round(segment.confidence * 100)}% confidence
                            </Badge>
                          )}
                        </div>
                        {editingTranscript ? (
                          <Textarea
                            value={segment.text}
                            onChange={(e) => {
                              const newTranscript = [...transcript]
                              newTranscript[index] = { ...segment, text: e.target.value }
                              setTranscript(newTranscript)
                            }}
                            className="min-h-[60px] resize-none"
                          />
                        ) : (
                          <p className="text-sm">{segment.text}</p>
                        )}
                      </div>
                    ))}
                  </div>
                  {editingTranscript && (
                    <div className="flex gap-4 justify-end pt-4 border-t border-border">
                      <Button
                        variant="outline"
                        onClick={() => {
                          setEditingTranscript(false)
                          // Reset transcript to original
                          setTranscript(reel.transcript || [])
                        }}
                      >
                        Cancel
                      </Button>
                      <Button
                        onClick={handleSaveTranscript}
                        disabled={updateTranscriptMutation.isPending}
                      >
                        {updateTranscriptMutation.isPending ? (
                          <>
                            <Clock className="mr-2 h-4 w-4 animate-spin" />
                            Saving...
                          </>
                        ) : (
                          <>
                            <Check className="mr-2 h-4 w-4" />
                            Save Transcript
                          </>
                        )}
                      </Button>
                    </div>
                  )}
                </div>
              ) : (
                <div className="text-center py-8 text-secondary">
                  <FileText className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
                  <p>No transcript available</p>
                  <p className="text-sm text-muted-foreground mt-2">
                    Generate a transcript from the upload page or use the reprocess feature.
                  </p>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Permissions Tab */}
        <TabsContent value="permissions" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Visibility & Permissions</CardTitle>
              <CardDescription>
                Control who can view and access this reel
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-2">
                <Label htmlFor="visibility">Visibility</Label>
                <Select
                  value={watch("visibility")}
                  onValueChange={(value: "public" | "tenant" | "internal") =>
                    setValue("visibility", value)
                  }
                >
                  <SelectTrigger id="visibility">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="public">Public - Anyone can view</SelectItem>
                    <SelectItem value="tenant">Tenant - Only your organization</SelectItem>
                    <SelectItem value="internal">Internal - Winbro admins only</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="status">Status</Label>
                <Select
                  value={watch("status")}
                  onValueChange={(value: "draft" | "pending" | "published" | "archived") =>
                    setValue("status", value)
                  }
                >
                  <SelectTrigger id="status">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="draft">Draft</SelectItem>
                    <SelectItem value="pending">Pending Review</SelectItem>
                    <SelectItem value="published">Published</SelectItem>
                    <SelectItem value="archived">Archived</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <Separator />

              <div className="space-y-4">
                <h4 className="font-medium">Access Control</h4>
                <div className="space-y-3">
                  <div className="flex items-center justify-between p-3 rounded-lg border border-border">
                    <div>
                      <p className="text-sm font-medium">Download Offline</p>
                      <p className="text-xs text-secondary">
                        Allow users to download for offline viewing
                      </p>
                    </div>
                    <input type="checkbox" className="h-4 w-4" defaultChecked />
                  </div>
                  <div className="flex items-center justify-between p-3 rounded-lg border border-border">
                    <div>
                      <p className="text-sm font-medium">Comments</p>
                      <p className="text-xs text-secondary">
                        Enable comments and annotations
                      </p>
                    </div>
                    <input type="checkbox" className="h-4 w-4" defaultChecked />
                  </div>
                </div>
              </div>

              <div className="flex gap-4 justify-end pt-4 border-t border-border">
                <Button
                  variant="outline"
                  onClick={() => navigate(`/reels/${id}`)}
                >
                  Cancel
                </Button>
                <Button
                  onClick={handleSubmit(onSubmit)}
                  disabled={updateMetadataMutation.isPending}
                >
                  {updateMetadataMutation.isPending ? (
                    <>
                      <Clock className="mr-2 h-4 w-4 animate-spin" />
                      Saving...
                    </>
                  ) : (
                    <>
                      <Lock className="mr-2 h-4 w-4" />
                      Save Permissions
                    </>
                  )}
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}
