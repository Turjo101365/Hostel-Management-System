const CLIENT_ORIGINS = [
  process.env.CLIENT_ORIGIN,
  "http://localhost:5173",
  "http://127.0.0.1:5173",
  "http://localhost:3000",
].filter(Boolean);

const LOCAL_ORIGIN_REGEX =
  /^https?:\/\/((localhost|127\.0\.0\.1)|((10|192\.168)\.\d{1,3}\.\d{1,3})|(172\.(1[6-9]|2\d|3[0-1])\.\d{1,3}))(:\d+)?$/i;

module.exports = {
  CLIENT_ORIGINS,
  LOCAL_ORIGIN_REGEX,
};
