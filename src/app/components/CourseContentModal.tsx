import { ChapterModal } from "./coursedetail/ChapterModal";
import { LessonModal } from "./coursedetail/LessonModal";
import { AssessmentModal } from "./coursedetail/AssessmentModal";

interface ContentModalProps {
  type: "sub_module" | "lesson" | "assessment";
  courseId: string;
  subId?: number;
  onClose: () => void;
  onSuccess: () => void;
  currentOrder?: number;
  editData?: any;
}

export function CourseContentModal(props: ContentModalProps) {
  // Dispatcher berdasarkan type
  if (props.type === "sub_module") {
    return <ChapterModal {...props} />;
  }

  if (props.type === "lesson") {
    return <LessonModal {...props} />;
  }

  if (props.type === "assessment") {
    return <AssessmentModal {...props} />;
  }

  return null;
}