const { EventEmitter } = require("events");

const hits = new EventEmitter();
hits.setMaxListeners(0);

function publish(event) {
  hits.emit("hit", event);
}

function subscribe(listener) {
  hits.on("hit", listener);
  let active = true;
  return function unsubscribe() {
    if (!active) {
      return;
    }
    active = false;
    hits.off("hit", listener);
  };
}

module.exports = { publish, subscribe };
