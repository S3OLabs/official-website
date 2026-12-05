"use client";
import { useCallback, useEffect, useState } from "react";
import {
  Alert,
  Button,
  CircularProgress,
  Dialog,
  DialogContent,
  DialogTitle,
  IconButton,
  Pagination,
  TextField,
} from "@mui/material";
import { Check, Copy, ImagePlus, Trash2, Upload, X } from "lucide-react";
import { cmsApi, type MediaAsset, type PageResult } from "@/services/cmsApi";
import { useUi } from "@/contexts/UiProvider";
export function MediaLibrary({
  csrf,
  select,
}: {
  csrf: string;
  select?: (url: string) => void;
}) {
  const { notify, confirm } = useUi();
  const [data, setData] = useState<PageResult<MediaAsset> | null>(null);
  const [page, setPage] = useState(1);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const load = useCallback(async () => {
    setError("");
    try {
      setData(await cmsApi<PageResult<MediaAsset>>("admin/media?page=" + page));
    } catch (e) {
      setError((e as Error).message);
    }
  }, [page]);
  useEffect(() => {
    void load();
  }, [load]);
  async function upload(file?: File) {
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      notify("Choose an image smaller than 5 MB.", "error");
      return;
    }
    setBusy(true);
    try {
      const body = new FormData();
      body.append("file", file);
      const asset = await cmsApi<MediaAsset>(
        "admin/media",
        { method: "POST", body },
        csrf,
      );
      notify("Image uploaded.", "success");
      if (select) select(asset.url);
      if (page !== 1) setPage(1);
      else await load();
    } catch (e) {
      notify((e as Error).message, "error");
    } finally {
      setBusy(false);
    }
  }
  async function remove(asset: MediaAsset) {
    if (
      !(await confirm(
        "Delete this image from the library? Images used by saved content cannot be deleted.",
      ))
    )
      return;
    setBusy(true);
    try {
      await cmsApi("admin/media/" + asset.id, { method: "DELETE" }, csrf);
      notify("Image deleted.", "success");
      if (data?.items.length === 1 && page > 1) setPage(page - 1);
      else await load();
    } catch (e) {
      notify((e as Error).message, "error");
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="cms-media-library">
      <div className="cms-toolbar">
        <p>JPEG, PNG or WebP · Up to 5 MB per image</p>
        <Button
          component="label"
          variant="contained"
          disabled={busy}
          startIcon={
            busy ? <CircularProgress size={16} /> : <Upload size={16} />
          }
        >
          Upload image
          <input
            type="file"
            accept="image/png,image/jpeg,image/webp"
            hidden
            onChange={(e) => {
              void upload(e.target.files?.[0]);
              e.target.value = "";
            }}
          />
        </Button>
      </div>
      {error && (
        <Alert severity="error" action={<Button onClick={load}>Retry</Button>}>
          {error}
        </Alert>
      )}
      {!data && !error && <CircularProgress size={24} />}
      {data && !data.items.length && (
        <div className="cms-empty">
          <ImagePlus size={34} />
          <h3>Your image library starts here</h3>
          <p>Upload images for your homepage, projects and articles.</p>
        </div>
      )}
      <div className="cms-media-grid">
        {data?.items.map((asset) => (
          <article key={asset.id} className="cms-media-item">
            <img src={asset.url} alt="Uploaded media" />
            <div>
              <span>{Math.ceil(asset.size / 1024)} KB · WebP</span>
              <div>
                {select ? (
                  <Button
                    size="small"
                    startIcon={<Check size={14} />}
                    onClick={() => select(asset.url)}
                  >
                    Select
                  </Button>
                ) : (
                  <IconButton
                    aria-label="Copy image URL"
                    onClick={async () => {
                      try {
                        await navigator.clipboard.writeText(asset.url);
                        notify("Image URL copied.", "success");
                      } catch {
                        notify("Could not copy image URL.", "error");
                      }
                    }}
                  >
                    <Copy size={16} />
                  </IconButton>
                )}
                <IconButton
                  aria-label="Delete image"
                  color="error"
                  disabled={busy}
                  onClick={() => remove(asset)}
                >
                  <Trash2 size={16} />
                </IconButton>
              </div>
            </div>
          </article>
        ))}
      </div>
      {data && data.total > 24 && (
        <Pagination
          count={Math.ceil(data.total / 24)}
          page={page}
          onChange={(_, p) => setPage(p)}
        />
      )}
    </div>
  );
}
export function ImagePicker({
  value,
  onChange,
  csrf,
  disabled = false,
}: {
  value: string;
  onChange: (url: string) => void;
  csrf: string;
  disabled?: boolean;
}) {
  const [open, setOpen] = useState(false);
  return (
    <div className="cms-image-picker">
      <TextField
        label="Image URL"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        fullWidth
        size="small"
        disabled={disabled}
        helperText="Choose from uploads or paste an HTTPS image URL."
      />
      {value && (
        <div className="cms-image-preview">
          <img src={value} alt="Selected image preview" />
          <IconButton
            aria-label="Remove selected image"
            disabled={disabled}
            onClick={() => onChange("")}
          >
            <X size={16} />
          </IconButton>
        </div>
      )}
      <Button
        variant="outlined"
        size="small"
        startIcon={<ImagePlus size={16} />}
        disabled={disabled}
        onClick={() => setOpen(true)}
      >
        {value ? "Replace image" : "Choose image"}
      </Button>
      <Dialog
        open={open}
        onClose={() => setOpen(false)}
        fullWidth
        maxWidth="md"
      >
        <DialogTitle>
          Image library
          <IconButton
            aria-label="Close image library"
            onClick={() => setOpen(false)}
            sx={{ float: "right" }}
          >
            <X size={18} />
          </IconButton>
        </DialogTitle>
        <DialogContent>
          <MediaLibrary
            csrf={csrf}
            select={(url) => {
              onChange(url);
              setOpen(false);
            }}
          />
        </DialogContent>
      </Dialog>
    </div>
  );
}
