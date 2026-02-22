import Item from "../model/itemModel.js";
import { User } from "../model/userModel.js";
import mongoose from "mongoose";
import cloudinary from "../config/cloudinary.js";
import { getLatLngFromAddress } from "../HelperFun.js";

export const addItem = async (req, res) => {
  try {
    const ownerId = req.user._id;

    const { title, description, price, category, subItem, images, location } =
      req.body;

    // ================= VALIDATION =================
    if (
      !title ||
      !description ||
      !price?.amount ||
      !price?.type ||
      !category ||
      !Array.isArray(images) ||
      images.length === 0 ||
      !location
    ) {
      return res.status(400).json({
        success: false,
        msg: "All required fields must be filled",
      });
    }

    // ================= LAT LNG =================
    let lat = location.lat ? Number(location.lat) : null;
    let lng = location.lng ? Number(location.lng) : null;

    // Auto geocode if missing
    if (!lat || !lng) {
      const geo = await getLatLngFromAddress({
        zipcode: location.zipcode,
        city: location.city,
        state: location.state,
      });

      if (geo?.lat && geo?.lng) {
        lat = geo.lat;
        lng = geo.lng;
      }
    }

    // ================= CREATE ITEM =================
    const newItem = await Item.create({
      title: title.trim(),
      description: description.trim(),

      price: {
        amount: Number(price.amount),
        type: price.type,
      },

      category,
      subItem,
      images,
      ownerId,

      location: {
        state: location.state || "",
        stateCode: location.stateCode || "",
        city: location.city || "",
        zipcode: location.zipcode || "",
        neighbourhood: location.neighbourhood || "",

        ...(lat && lng && {
          geo: {
            type: "Point",
            coordinates: [lng, lat], // Mongo needs [lng, lat]
          },
        }),
      },
    });

    return res.status(201).json({
      success: true,
      msg: "Item Posted Successfully ✅",
      item: newItem,
    });
  } catch (error) {
    console.log("ADD ITEM ERROR:", error);

    return res.status(500).json({
      success: false,
      msg: "Server Error while posting item",
    });
  }
};



export const getAllItems = async (req, res) => {
  try {
    const items = await Item.find().populate('ownerId', 'firstName lastName createdAt ').sort({ createdAt: -1 }).lean();
    
 

    return res.status(200).json({
      success: true,
      total:items.length,
      items
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      msg: "Failed to fetch items",
      error: error.message,
    });
  }
};

export const getItemById = async (req, res) => {
  try {
    const { id } = req.params;

    // 1️⃣ Get item
    const item = await Item.findById(id)
      .populate("ownerId", "firstName lastName createdAt")
      .lean();

    if (!item) {
      return res.status(404).json({
        success: false,
        msg: "Item not found",
      });
    }
    
    // 4️⃣ Response
    return res.status(200).json({
      success: true,
      item
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      msg: "Failed to fetch item",
      error: error.message,
    });
  }
};



export const deleteItem = async (req, res) => {
  try {
    const itemId = req.params.id;   
    const userId = req.user._id;
    // 1. Validate ObjectId
    if (!mongoose.Types.ObjectId.isValid(itemId)) {
      return res.status(400).json({
        success: false,
        msg: "Invalid Item ID",
      });
    }

    const item = await Item.findById(itemId);
    if (!item) {
      return res.status(404).json({
        success: false,
        msg: "Item not found",
      });
    }

  
    if (item.ownerId.toString() !== userId.toString()) {
      return res.status(403).json({
        success: false,
        msg: "Not authorized to delete this item",
      });
    }
      //  Delete image from Cloudinary
      const publicIds = item.images.map(img => img.public_id);

      if (publicIds.length > 0) {
        await cloudinary.api.delete_resources(publicIds);
      }

       await item.deleteOne();

    return res.status(200).json({
      success: true,
      msg: "Item deleted successfully",
    });

  } catch (error) {
    console.error("Delete Item Error:", error);
    return res.status(500).json({
      success: false,
      msg: "Server error",
    });
  }
};


export const editItem=(req,res)=>{
  
}


//my-list
export const getMyListings = async (req, res) => {
  try {
    const userId = req.user._id;

    const items = await Item.find({ ownerId: userId })
      .sort({ createdAt: -1 })
      .lean();

      return res.status(200).json({
        success: true,
        count: items.length,
        items, // ✅ keep array intact
      });
  } catch (error) {
    console.error("MY LIST ERROR:", error.message);
    return res.status(500).json({
      success: false,
      msg: "Failed to fetch your listings",
    });
  }
};



//Owner List
export const getOwnerListings = async (req, res) => {
  try {
    const { id } = req.params;

    const items = await Item.find({ ownerId: id })
      .populate("ownerId", "firstName lastName profilePic createdAt")
      .sort({ createdAt: -1 })
      .lean();
 
    return res.status(200).json({
      success: true,
      count: items.length,
      items,
    });
  } catch (error) {
    console.error("SELLER LIST ERROR:", error.message);
    return res.status(500).json({
      success: false,
      msg: "Failed to fetch seller listings",
    });
  }
};


//item/nearyby/
export const getItemNearBy=async(req,res)=>{
  try {
    let {lat,lng,radius}=req.query;
    if(!lat || !lng){
     return res.status(400).json({
        success:false,
        msg:"lat & lng required"
      })
    }
    lat = Number(lat);
    lng = Number(lng);
    radius = Number(radius) || 10;
    const radiusInMeters = radius * 1000;

    
   const items=await Item.find({
      "location.geo": {
        $near: {
          $geometry: {
            type: "Point",
            coordinates: [lng, lat],
          },
          $maxDistance: radiusInMeters,
        },
      },
    }).lean();

  if(items){
    return res.status(200).json({
      success:true,
      total: items.length,
      items
    })
  }
    
  } catch (error) {
    console.log("NEARBY ITEM ERROR:", error);
    return res.status(500).json({
      success:false,
      msg:"Server Error"
    });
  }

}

// @desc    Search items by title (for suggestions)
// @route   GET /api/item/suggest?q=drill
// @access  Public

export const searchItemSuggestions = async (req, res) => {
  try {
    const { q } = req.query;

    if (!q || q.trim().length < 2) {
      return res.status(200).json({
        success: true,
        suggestions: [],
      });
    }

    const regex = new RegExp(q.trim(), "i");

    const items = await Item.find(
      { title: { $regex: regex } },
      {
        title: 1,
        category: 1,
        subItem: 1,       // optional (for routing)
      }
    )
      .limit(8)
      .lean();

    const suggestions = items.map((item) => ({
      name: item.title,
      category: item.category,
      subItem: item.subItem,        // optional
    }));

    return res.status(200).json({
      success: true,
      suggestions,
    });
  } catch (error) {
    console.error("ITEM SEARCH ERROR:", error);
    return res.status(500).json({
      success: false,
      msg: "Server error",
    });
  }
};



export const filterItems = async (req, res) => {
  try {
    let {
      lat,
      lng,
      radius,
      category,
      subItem,
      itemTitle,
      maxPrice,
      sort,
    } = req.query;

    // ---------- Normalize helper ----------
    const normalize = (t) =>
      String(t || "")
        .trim()
        .replace(/[-_]+/g, " ")
        .replace(/\s+/g, " ")
        .toLowerCase();

    // ---------- Build Query ----------
    let query = {};

    if (category) {
      query.category = new RegExp(`^${category}$`, "i");
    }

    if (subItem) {
      query.subItem = new RegExp(`^${subItem}$`, "i");
    }

    // 🔎 Search by title (from URL)
    if (itemTitle && itemTitle !== "view-all") {
      const searchText = normalize(itemTitle);
    
      query.$or = [
        { title: { $regex: searchText, $options: "i" } },
        { subItem: { $regex: searchText, $options: "i" } },
      ];
    }
    

    if (maxPrice) {
      query["price.amount"] = { $lte: Number(maxPrice) };
    }

    // ---------- Radius ----------
    const safeRadius = Number(radius) || 10; // default 10km
    const radiusInMeters = safeRadius * 1000;

    // ---------- Location Filter ----------
    if (lat && lng) {
      query["location.geo"] = {
        $near: {
          $geometry: {
            type: "Point",
            coordinates: [Number(lng), Number(lat)],
          },
          $maxDistance: radiusInMeters,
        },
      };
    }

    // ---------- Sort ----------
    let sortOption = { createdAt: -1 };

    if (sort === "asc") sortOption = { "price.amount": 1 };
    if (sort === "desc") sortOption = { "price.amount": -1 };

    // ---------- Fetch ----------
    const items = await Item.find(query)
      .sort(sortOption)
      .limit(25)
      .lean();

    return res.status(200).json({
      success: true,
      count: items.length,
      items,
    });
  } catch (error) {
    console.error("FILTER ITEMS ERROR:", error);
    return res.status(500).json({
      success: false,
      msg: "Server Error",
    });
  }
};


