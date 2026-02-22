import jwt  from "jsonwebtoken";


export const optionalAuth = (req, res, next) => {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    req.user = null;
    return next();
  }
  const token = authHeader.split(" ")[1];
  try {
    const decoded = jwt.verify(token, process.env.ACCESS_SECRET);
    // decoded only contains id/email
    req.user = decoded;
  } catch (err) {
    req.user = null;
  }

  next();
};
