import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Plus } from "lucide-react"

export default function CourseBuilderPage() {
  return (
    <div className="space-y-6 animate-fade-in-up">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Course Builder</h1>
          <p className="text-secondary mt-1">Assemble reels into structured courses with quizzes</p>
        </div>
        <Button>
          <Plus className="mr-2 h-4 w-4" />
          Create Course
        </Button>
      </div>

      <Card>
        <CardContent className="py-12 text-center">
          <p className="text-secondary mb-4">No courses yet. Create your first course to get started!</p>
          <Button>
            <Plus className="mr-2 h-4 w-4" />
            Create Course
          </Button>
        </CardContent>
      </Card>
    </div>
  )
}
