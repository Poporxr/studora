/* eslint-disable */
/**
 * Generated `api` utility.
 *
 * THIS CODE IS AUTOMATICALLY GENERATED.
 *
 * To regenerate, run `npx convex dev`.
 * @module
 */

import type * as chatMessageReactions from "../chatMessageReactions.js";
import type * as chatMessages from "../chatMessages.js";
import type * as commentReactions from "../commentReactions.js";
import type * as commentViews from "../commentViews.js";
import type * as comments from "../comments.js";
import type * as conversations from "../conversations.js";
import type * as myFunctions from "../myFunctions.js";
import type * as notifications from "../notifications.js";
import type * as resourceReactions from "../resourceReactions.js";
import type * as seed from "../seed.js";

import type {
  ApiFromModules,
  FilterApi,
  FunctionReference,
} from "convex/server";

declare const fullApi: ApiFromModules<{
  chatMessageReactions: typeof chatMessageReactions;
  chatMessages: typeof chatMessages;
  commentReactions: typeof commentReactions;
  commentViews: typeof commentViews;
  comments: typeof comments;
  conversations: typeof conversations;
  myFunctions: typeof myFunctions;
  notifications: typeof notifications;
  resourceReactions: typeof resourceReactions;
  seed: typeof seed;
}>;

/**
 * A utility for referencing Convex functions in your app's public API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = api.myModule.myFunction;
 * ```
 */
export declare const api: FilterApi<
  typeof fullApi,
  FunctionReference<any, "public">
>;

/**
 * A utility for referencing Convex functions in your app's internal API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = internal.myModule.myFunction;
 * ```
 */
export declare const internal: FilterApi<
  typeof fullApi,
  FunctionReference<any, "internal">
>;

export declare const components: {};
