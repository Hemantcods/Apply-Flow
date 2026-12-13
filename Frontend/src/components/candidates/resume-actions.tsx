"use client";

import { Download, FileUp, RefreshCw, Upload } from "lucide-react";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { postJson, uploadForm } from "@/lib/api/client";
import { downloadUrl } from "@/lib/api/paths";
import type { Candidate } from "@/types";

export function ResumeActions({ hasResume }: { hasResume: boolean }) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [reparsing, setReparsing] = useState(false);

  function pickFile() {
    inputRef.current?.click();
  }

  async function onFile(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    // Reset immediately so re-picking the same file still fires a change.
    event.target.value = "";
    if (!file) return;

    if (!file.name.toLowerCase().endsWith(".docx")) {
      toast.error("Only .docx resumes are supported");
      return;
    }

    const form = new FormData();
    form.append("resume", file);

    setUploading(true);
    try {
      await uploadForm<Candidate>("/candidate/resume", form);
      toast.success("Resume uploaded", {
        description: "Your profile was re-parsed from the new document.",
      });
      router.refresh();
    } catch (error) {
      toast.error("Upload failed", {
        description:
          error instanceof Error ? error.message : "Unexpected error.",
      });
    } finally {
      setUploading(false);
    }
  }

  async function reparse() {
    setReparsing(true);
    try {
      await postJson<Candidate>("/candidate/resume/reparse");
      toast.success("Resume re-parsed", {
        description: "Your profile was refreshed from the stored document.",
      });
      router.refresh();
    } catch (error) {
      toast.error("Could not re-parse", {
        description:
          error instanceof Error ? error.message : "Unexpected error.",
      });
    } finally {
      setReparsing(false);
    }
  }

  return (
    <div className="flex flex-wrap gap-2">
      <input
        ref={inputRef}
        type="file"
        accept=".docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
        className="hidden"
        onChange={onFile}
      />

      <Button variant="outline" onClick={pickFile} disabled={uploading}>
        {hasResume ? <Upload /> : <FileUp />}
        {uploading ? "Uploading…" : hasResume ? "Upload new resume" : "Upload resume"}
      </Button>

      {hasResume ? (
        <>
          <Button variant="outline" onClick={reparse} disabled={reparsing}>
            <RefreshCw className={reparsing ? "animate-spin" : undefined} />
            {reparsing ? "Re-parsing…" : "Re-parse"}
          </Button>
          <Button asChild>
            <a href={downloadUrl("/candidate/resume")}>
              <Download />
              Download resume
            </a>
          </Button>
        </>
      ) : null}
    </div>
  );
}
