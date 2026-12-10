import Package from "../../src/models/Package.js";
import Destination from "../../src/models/Destination.js";
import Hotel from "../../src/models/Hotel.js";
import SiteContent from "../../src/models/SiteContent.js";
import User from "../../src/models/User.js";
import * as fx from "./fixtures.js";

/**
 * Replace the Mongoose model methods the assistant uses with in-memory
 * versions backed by fixtures. Supports the small subset of filter syntax the
 * catalogue service uses: equality, `$in`, and array membership.
 */
function matches(doc, filter = {}) {
  return Object.entries(filter).every(([key, cond]) => {
    const val = doc[key];
    if (cond instanceof RegExp) return cond.test(val);
    if (cond && typeof cond === "object" && "$in" in cond) return cond.$in.includes(val);
    if (cond && typeof cond === "object" && "$lte" in cond) return val <= cond.$lte;
    if (Array.isArray(val)) return val.some((v) => (v && v._id ? v._id : v) === cond);
    return val === cond;
  });
}

function query(result) {
  const q = {};
  for (const m of ["select", "populate", "sort", "limit", "skip", "lean"]) q[m] = () => q;
  q.then = (res, rej) => Promise.resolve(structuredClone(result)).then(res, rej);
  return q;
}

export const users = new Map();

export function installMockModels() {
  for (const [Model, data] of [[Package, fx.packages], [Destination, fx.destinations], [Hotel, fx.hotels]]) {
    Model.find = (filter) => query(data.filter((d) => matches(d, filter)));
    Model.findOne = (filter) => query(data.find((d) => matches(d, filter)) ?? null);
    Model.countDocuments = (filter) => query(data.filter((d) => matches(d, filter)).length);
  }
  SiteContent.getSingleton = async () => ({ toObject: () => structuredClone(fx.siteContent) });
  User.findById = (id) => query(users.get(String(id)) ?? null);
}
