import mongoose from "mongoose";
import { User } from "./userModel.js";

const itemSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    description: { type: String, required: true, trim: true },

    price: {
      amount: { type: Number, required: true },
      type: {
        type: String,
        enum: ["hour", "day", "week", "month"],
        default: "day",
      },
    },

    category: { type: String, required: true },
    subItem: { type: String, required: true },

    images: [
      {
        url: { type: String, required: true },
        public_id: { type: String, required: true },
      },
    ],

    // ================= LOCATION =================
    location: {
      state: { type: String, default: "" },
      stateCode: { type: String, default: "" },
      city: { type: String, default: "" },
      zipcode: { type: String, default: "" },
      neighbourhood: { type: String, default: "" },

      geo: {
        type: {
          type: String,
          enum: ["Point"],
        },
        coordinates: {
          type: [Number], // [lng, lat]
        },
      },
    }, 

    ownerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    isAvailable: { type: Boolean, default: true },
  },
  { timestamps: true }
);


// ================= DELETE HOOK =================
// Runs only on doc.deleteOne()
itemSchema.pre("deleteOne", { document: true, query: false }, async function () {
  const itemId = this._id;

  // Remove from all wishlists
  await User.updateMany(
    { wishlist: itemId },
    { $pull: { wishlist: itemId } }
  );

});


// ================= GEO INDEX =================
// GEO (already have)
itemSchema.index({ "location.geo": "2dsphere" });

// Category + SubItem filter
itemSchema.index({ category: 1 });
itemSchema.index({ subItem: 1 });

// Price filter + sorting
itemSchema.index({ "price.amount": 1 });

// Title search (for itemTitle search)
itemSchema.index({ title: "text" });

// Optional but very useful (combined filter)
itemSchema.index({ category: 1, subItem: 1, "price.amount": 1 });


export default mongoose.model("Item", itemSchema);
