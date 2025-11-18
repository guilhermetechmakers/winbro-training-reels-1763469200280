import { useState } from "react"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Badge } from "@/components/ui/badge"
import { Upload, X } from "lucide-react"
import { useNavigate } from "react-router-dom"
import { useMutation } from "@tanstack/react-query"
import { api } from "@/lib/api"
import { toast } from "sonner"

const uploadSchema = z.object({
  title: z.string().min(1, "Title is required"),
  description: z.string().min(1, "Description is required"),
  machine_model: z.string().optional(),
  tooling: z.string().optional(),
  process_step: z.string().optional(),
  skill_level: z.enum(["beginner", "intermediate", "advanced"]),
  language: z.string().default("en"),
  auto_transcribe: z.boolean().default(true),
})

type UploadForm = z.infer<typeof uploadSchema>

export default function UploadReelPage() {
  const navigate = useNavigate()
  const [file, setFile] = useState<File | null>(null)
  const [tags, setTags] = useState<string[]>([])
  const [tagInput, setTagInput] = useState("")

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<UploadForm>({
    resolver: zodResolver(uploadSchema),
    defaultValues: {
      skill_level: "beginner",
      language: "en",
      auto_transcribe: true,
    },
  })

  const uploadMutation = useMutation({
    mutationFn: async (data: UploadForm & { file: File; tags: string[] }) => {
      // In a real app, this would handle file upload
      return api.post("/reels/upload", data)
    },
    onSuccess: () => {
      toast.success("Reel uploaded successfully! It will be reviewed before publishing.")
      navigate("/library")
    },
    onError: (error: any) => {
      toast.error(`Upload failed: ${error.message}`)
    },
  })

  const onSubmit = (data: UploadForm) => {
    if (!file) {
      toast.error("Please select a video file")
      return
    }
    uploadMutation.mutate({ ...data, file, tags })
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

  return (
    <div className="space-y-6 animate-fade-in-up max-w-4xl">
      <div>
        <h1 className="text-3xl font-bold">Upload Reel</h1>
        <p className="text-secondary mt-1">Upload a new training reel with metadata</p>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
        {/* File Upload */}
        <Card>
          <CardHeader>
            <CardTitle>Video File</CardTitle>
            <CardDescription>Upload a video file (max 30 seconds, MP4 recommended)</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="border-2 border-dashed border-border rounded-lg p-8 text-center">
              {file ? (
                <div className="space-y-4">
                  <p className="font-medium">{file.name}</p>
                  <p className="text-sm text-secondary">
                    {(file.size / 1024 / 1024).toFixed(2)} MB
                  </p>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setFile(null)}
                  >
                    <X className="mr-2 h-4 w-4" />
                    Remove
                  </Button>
                </div>
              ) : (
                <div className="space-y-4">
                  <Upload className="h-12 w-12 mx-auto text-muted-foreground" />
                  <div>
                    <Label htmlFor="file" className="cursor-pointer">
                      <span className="text-primary hover:underline">
                        Click to upload
                      </span>{" "}
                      or drag and drop
                    </Label>
                    <input
                      id="file"
                      type="file"
                      accept="video/*"
                      className="hidden"
                      onChange={(e) => {
                        const selectedFile = e.target.files?.[0]
                        if (selectedFile) {
                          setFile(selectedFile)
                        }
                      }}
                    />
                  </div>
                  <p className="text-sm text-secondary">
                    MP4, MOV, AVI up to 100MB
                  </p>
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Metadata */}
        <Card>
          <CardHeader>
            <CardTitle>Metadata</CardTitle>
            <CardDescription>Provide details about your training reel</CardDescription>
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

        {/* Options */}
        <Card>
          <CardHeader>
            <CardTitle>Options</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center space-x-2">
              <input
                type="checkbox"
                id="auto_transcribe"
                {...register("auto_transcribe")}
                className="h-4 w-4"
              />
              <Label htmlFor="auto_transcribe" className="cursor-pointer">
                Automatically generate transcript
              </Label>
            </div>
          </CardContent>
        </Card>

        {/* Actions */}
        <div className="flex gap-4 justify-end">
          <Button type="button" variant="outline" onClick={() => navigate("/library")}>
            Cancel
          </Button>
          <Button type="submit" disabled={uploadMutation.isPending}>
            {uploadMutation.isPending ? "Uploading..." : "Submit for Review"}
          </Button>
        </div>
      </form>
    </div>
  )
}
