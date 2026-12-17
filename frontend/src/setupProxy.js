const { createProxyMiddleware } = require("http-proxy-middleware");

const proxy = createProxyMiddleware({
  target: "http://localhost:5000",
});

function isPageLoad(req) {
  const accept = req.headers.accept || "";
  return (req.method === "GET" || req.method === "HEAD") && accept.includes("text/html");
}

module.exports = function setupProxy(app) {
  // /users and /trackers are also React pages. A refresh sends a document
  // request with no auth header; leave those for the dev server index.html.
  app.use(["/users", "/trackers"], (req, res, next) => {
    if (isPageLoad(req)) {
      return next();
    }
    return proxy(req, res, next);
  });

  app.use("/media", proxy);
};
