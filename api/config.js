// Public analytics config: returns GA4 / Clarity IDs from env (empty = disabled).
// Set GA4_MEASUREMENT_ID and CLARITY_PROJECT_ID in Vercel Production env to enable.
module.exports = (req, res) => {
  res.setHeader("Cache-Control", "public, max-age=300");
  res.status(200).json({
    ga4: process.env.GA4_MEASUREMENT_ID || "",
    clarity: process.env.CLARITY_PROJECT_ID || "",
  });
};
