import { api as libApi } from "../lib/api";

/**
 * Wraps libApi responses so both Axios-style callers (`res.data.success`, `res.data.data.*`)
 * and direct callers (`res.success`, `res.data.*`) work reliably without key collisions.
 */
const wrapResponse = (res) => {
  if (!res || typeof res !== "object") {
    return { data: res, success: true };
  }
  const nestedData =
    res.data && typeof res.data === "object" && !Array.isArray(res.data) ? res.data : {};
  return {
    ...res,
    data: {
      ...res,
      ...nestedData,
    },
  };
};

const client = {
  get: async (url, config) => wrapResponse(await libApi.get(url, config)),
  post: async (url, body, config) => wrapResponse(await libApi.post(url, body, config)),
  put: async (url, body, config) => wrapResponse(await libApi.put(url, body, config)),
  patch: async (url, body, config) => wrapResponse(await libApi.patch(url, body, config)),
  delete: async (url, config) => wrapResponse(await libApi.delete(url, config)),
};

export const api = client;
export default client;
