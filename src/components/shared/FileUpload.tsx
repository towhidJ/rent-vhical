import { useRef, useState } from "react";
import { Loader2, Upload, X } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/toast";

interface FileUploadProps {
  bucket: "vehicles" | "drivers" | "documents";
  value?: string | null;
  onChange: (url: string | null) => void;
  label?: string;
  accept?: string;
}

export function FileUpload({
  bucket,
  value,
  onChange,
  label = "Upload file",
  accept = "image/*",
}: FileUploadProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const { toast } = useToast();

  async function handleFile(file: File) {
    setUploading(true);
    try {
      const ext = file.name.split(".").pop();
      const path = `${Date.now()}-${Math.round(Math.random() * 1e6)}.${ext}`;
      const { error } = await supabase.storage.from(bucket).upload(path, file, {
        upsert: false,
      });
      if (error) throw error;
      const { data } = supabase.storage.from(bucket).getPublicUrl(path);
      onChange(data.publicUrl);
    } catch (e) {
      toast({
        title: "Upload failed",
        description: e instanceof Error ? e.message : "Could not upload file.",
        variant: "error",
      });
    } finally {
      setUploading(false);
    }
  }

  const isImage = value && /\.(png|jpe?g|webp|gif|svg)$/i.test(value);

  return (
    <div className="flex items-center gap-3">
      {value ? (
        <div className="relative">
          {isImage ? (
            <img
              src={value}
              alt="upload"
              className="h-16 w-16 rounded-md border object-cover"
            />
          ) : (
            <a
              href={value}
              target="_blank"
              rel="noreferrer"
              className="flex h-16 w-16 items-center justify-center rounded-md border bg-muted text-xs text-muted-foreground"
            >
              File
            </a>
          )}
          <button
            type="button"
            onClick={() => onChange(null)}
            className="absolute -right-2 -top-2 rounded-full bg-destructive p-0.5 text-destructive-foreground"
          >
            <X className="h-3 w-3" />
          </button>
        </div>
      ) : null}
      <input
        ref={inputRef}
        type="file"
        accept={accept}
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) handleFile(f);
        }}
      />
      <Button
        type="button"
        variant="outline"
        size="sm"
        disabled={uploading}
        onClick={() => inputRef.current?.click()}
      >
        {uploading ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : (
          <Upload className="h-4 w-4" />
        )}
        {value ? "Replace" : label}
      </Button>
    </div>
  );
}
