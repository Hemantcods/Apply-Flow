"use client";

import { Download, Upload } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";

export function ResumeActions() {
  return (
    <div className="flex flex-wrap gap-2">
      <Button
        variant="outline"
        onClick={() =>
          toast.success("Resume upload ready", {
            description: "File picking is disabled in the demo workspace.",
          })
        }
      >
        <Upload />
        Upload new resume
      </Button>
      <Button
        onClick={() =>
          toast.success("Preparing download", {
            description: "hemant-yadav-resume.docx (demo).",
          })
        }
      >
        <Download />
        Download resume
      </Button>
    </div>
  );
}
