import mongoose from "mongoose";

const questionSchema = new mongoose.Schema(
  {
    questionText: {
      type: String,
      required: [true, "Question text is required"],
      trim: true,
      minlength: [5, "Question text must be at least 5 characters"],
    },
    options: {
      type: [String],
      required: [true, "Four options are required"],
      validate: {
        validator(arr) {
          return (
            Array.isArray(arr) &&
            arr.length === 4 &&
            arr.every((opt) => typeof opt === "string" && opt.trim().length > 0)
          );
        },
        message: "Exactly 4 non-empty options are required",
      },
    },
    correctOptionIndex: {
      type: Number,
      required: [true, "Correct option index is required"],
      min: [0, "Correct option index must be between 0 and 3"],
      max: [3, "Correct option index must be between 0 and 3"],
    },
    explanation: {
      type: String,
      default: "",
      trim: true,
    },
    category: {
      type: String,
      default: "General",
      trim: true,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },
  },
  { timestamps: true }
);

const Question = mongoose.model("Question", questionSchema);

export default Question;
