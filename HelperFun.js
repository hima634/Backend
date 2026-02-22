import axios from "axios";

 export const getLatLngFromAddress = async ({ zipcode, city, state }) => {
  try {
    const query = `${zipcode || ""} ${city || ""} ${state || ""} India`;

    const res = await axios.get(
      "https://nominatim.openstreetmap.org/search",
      {
        params: {
          q: query,
          format: "json",
          limit: 1,
        },
        headers: {
          "User-Agent": "your-app-name",
        },
      }
    );

    if (res.data.length > 0) {
      return {
        lat: Number(res.data[0].lat),
        lng: Number(res.data[0].lon),
      };
    }

    return null;
  } catch {
    return null;
  }
};
