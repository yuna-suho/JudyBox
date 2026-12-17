const { createProxyMiddleware } = require("http-proxy-middleware");

module.exports = function setupProxy(app) {
  app.use(
    ["/users", "/trackers", "/media"],
    createProxyMiddleware({
      target: "http://localhost:5000",
    }),
  );
};
