"use client";
import {
  Alert,
  FormControlLabel,
  MenuItem,
  Switch,
  TextField,
} from "@mui/material";
import type { Card } from "@/types/content";
import { ImagePicker } from "./MediaLibrary";

export default function TestimonialFields({
  item,
  update,
  csrf,
  busy,
}: {
  item: Card;
  update: (key: keyof Card, value: string | boolean | number) => void;
  csrf: string;
  busy: boolean;
}) {
  return (
    <div className="cms-form">
      <div className="cms-two">
        <TextField
          label="Client name"
          value={item.title}
          onChange={(e) => update("title", e.target.value)}
          required
          disabled={busy}
          slotProps={{ htmlInput: { maxLength: 120 } }}
        />
        <TextField
          label="Job title"
          value={item.role || ""}
          onChange={(e) => update("role", e.target.value)}
          disabled={busy}
          slotProps={{ htmlInput: { maxLength: 160 } }}
        />
      </div>
      <TextField
        label="Company"
        value={item.company || ""}
        onChange={(e) => update("company", e.target.value)}
        disabled={busy}
        slotProps={{ htmlInput: { maxLength: 160 } }}
      />
      <TextField
        label="Client quote"
        value={item.description}
        onChange={(e) => update("description", e.target.value)}
        multiline
        minRows={4}
        required
        disabled={busy}
        helperText="Use feedback you have permission to publish."
        slotProps={{ htmlInput: { maxLength: 2000 } }}
      />
      <TextField
        select
        label="Rating"
        value={item.rating || 0}
        onChange={(e) => update("rating", Number(e.target.value))}
        disabled={busy}
      >
        <MenuItem value={0}>No rating</MenuItem>
        {[1, 2, 3, 4, 5].map((rating) => (
          <MenuItem value={rating} key={rating}>
            {rating} {rating === 1 ? "star" : "stars"}
          </MenuItem>
        ))}
      </TextField>
      <ImagePicker
        value={item.image}
        onChange={(value) => update("image", value)}
        csrf={csrf}
        disabled={busy}
      />
      <TextField
        label="Client website or profile"
        value={item.href}
        onChange={(e) => update("href", e.target.value)}
        placeholder="https://example.com"
        disabled={busy}
        helperText="Optional. Links the client's name to their website."
      />
      <FormControlLabel
        label="Sample testimonial"
        control={
          <Switch
            checked={item.isSample === true}
            onChange={(e) => update("isSample", e.target.checked)}
            disabled={busy}
          />
        }
      />
      {item.isSample && (
        <Alert severity="info">
          This quote is labelled “Sample testimonial” on your website. Turn this
          off when you replace it with approved client feedback.
        </Alert>
      )}
    </div>
  );
}
