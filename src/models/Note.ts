import { Schema, model, models } from "mongoose";

const NoteSchema = new Schema(
  {
    grade: { type: String, required: true },
    subject: { type: String, required: true },
    chapter: { type: String, required: true },
    chapterOrder: { type: Number },
    title: { type: String, required: true },

    type: { type: String, enum: ["pdf", "ai_text"], required: true },

    // PDF fields
    cloudinaryPublicId: { type: String },
    cloudinaryResourceType: { type: String, default: "raw" },

    // AI text fields
    aiContent: { type: String },
    generatedByModel: { type: String },

    status: { type: String, enum: ["draft", "published"], default: "draft" },
    createdBy: { type: String, required: true },

    viewCount: { type: Number, default: 0 },
    downloadCount: { type: Number, default: 0 },
  },
  { timestamps: true }
);

NoteSchema.index({ grade: 1, subject: 1, chapter: 1, type: 1 });

export const Note = models.Note || model("Note", NoteSchema);
