import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { MessageSquare, Trash2 } from "lucide-react";
import { Button } from "~/components/ui/button";
import { Textarea } from "~/components/ui/textarea";
import { UserAvatar } from "~/components/user-avatar";

interface Comment {
  id: number;
  lessonId: number;
  userId: number;
  body: string;
  deletedAt: string | null;
  createdAt: string;
  userName: string;
  userAvatarUrl: string | null;
}

function timeAgo(isoString: string): string {
  const seconds = Math.floor(
    (Date.now() - new Date(isoString).getTime()) / 1000
  );
  if (seconds < 60) return "just now";
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days}d ago`;
  const months = Math.floor(days / 30);
  return `${months}mo ago`;
}

export function LessonComments({
  lessonId,
  currentUserId,
  isInstructor,
  enrolled,
}: {
  lessonId: number;
  courseId: number;
  currentUserId: number | null;
  isInstructor: boolean;
  enrolled: boolean;
}) {
  const [comments, setComments] = useState<Comment[]>([]);
  const [body, setBody] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  const fetchComments = useCallback(async () => {
    try {
      const res = await fetch(`/api/lesson-comments?lessonId=${lessonId}`);
      if (res.ok) {
        const data = await res.json();
        setComments(data.comments);
      }
    } catch {
      // silently fail on fetch
    } finally {
      setIsLoading(false);
    }
  }, [lessonId]);

  useEffect(() => {
    if (enrolled && currentUserId) {
      fetchComments();
    }
  }, [enrolled, currentUserId, fetchComments]);

  const handleSubmit = async () => {
    const trimmed = body.trim();
    if (!trimmed) return;

    setIsSubmitting(true);
    try {
      const res = await fetch("/api/lesson-comments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ intent: "create", lessonId, body: trimmed }),
      });
      if (res.ok) {
        setBody("");
        toast.success("Comment posted");
        fetchComments();
      } else {
        toast.error("Failed to post comment");
      }
    } catch {
      toast.error("Failed to post comment");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async (commentId: number) => {
    if (!window.confirm("Delete this comment?")) return;

    try {
      const res = await fetch("/api/lesson-comments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ intent: "delete", commentId }),
      });
      if (res.ok) {
        toast.success("Comment deleted");
        fetchComments();
      } else {
        toast.error("Failed to delete comment");
      }
    } catch {
      toast.error("Failed to delete comment");
    }
  };

  if (!enrolled || !currentUserId) return null;

  return (
    <div className="mb-8">
      <div className="mb-4 flex items-center gap-2">
        <MessageSquare className="size-5" />
        <h2 className="text-xl font-bold">Comments</h2>
        {comments.length > 0 && (
          <span className="rounded-full bg-muted px-2 py-0.5 text-xs font-medium text-muted-foreground">
            {comments.filter((c) => !c.deletedAt).length}
          </span>
        )}
      </div>

      {/* Comment form */}
      <div className="mb-6">
        <Textarea
          placeholder="Share your thoughts on this lesson..."
          value={body}
          onChange={(e) => setBody(e.target.value)}
          maxLength={500}
          rows={3}
          className="mb-2"
        />
        <div className="flex items-center justify-between">
          <span className="text-xs text-muted-foreground">
            {body.length} / 500
          </span>
          <Button
            onClick={handleSubmit}
            disabled={!body.trim() || isSubmitting}
            size="sm"
          >
            {isSubmitting ? "Posting..." : "Post Comment"}
          </Button>
        </div>
      </div>

      {/* Comment list */}
      {isLoading ? (
        <p className="text-sm text-muted-foreground">Loading comments...</p>
      ) : comments.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          No comments yet. Be the first to share your thoughts!
        </p>
      ) : (
        <div className="space-y-4">
          {comments.map((comment) => (
            <div key={comment.id} className="rounded-lg border p-4">
              <div className="mb-2 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <UserAvatar
                    name={comment.userName}
                    avatarUrl={comment.userAvatarUrl}
                    className="size-6"
                  />
                  <span className="text-sm font-medium">
                    {comment.userName}
                  </span>
                  <span className="text-xs text-muted-foreground">
                    {timeAgo(comment.createdAt)}
                  </span>
                </div>
                {!comment.deletedAt &&
                  (currentUserId === comment.userId || isInstructor) && (
                    <button
                      onClick={() => handleDelete(comment.id)}
                      className="text-muted-foreground hover:text-destructive"
                      title="Delete comment"
                    >
                      <Trash2 className="size-4" />
                    </button>
                  )}
              </div>
              {comment.deletedAt ? (
                <p className="text-sm italic text-muted-foreground">
                  [This comment has been deleted]
                </p>
              ) : (
                <p className="text-sm whitespace-pre-wrap">{comment.body}</p>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
