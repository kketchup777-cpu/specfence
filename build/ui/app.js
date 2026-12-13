var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __defNormalProp = (obj, key, value) => key in obj ? __defProp(obj, key, { enumerable: true, configurable: true, writable: true, value }) : obj[key] = value;
var __esm = (fn, res, err) => function __init() {
  if (err) throw err[0];
  try {
    return fn && (res = (0, fn[__getOwnPropNames(fn)[0]])(fn = 0)), res;
  } catch (e) {
    throw err = [e], e;
  }
};
var __commonJS = (cb, mod) => function __require() {
  try {
    return mod || (0, cb[__getOwnPropNames(cb)[0]])((mod = { exports: {} }).exports, mod), mod.exports;
  } catch (e) {
    throw mod = 0, e;
  }
};
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);
var __publicField = (obj, key, value) => __defNormalProp(obj, typeof key !== "symbol" ? key + "" : key, value);

// node_modules/tslib/tslib.es6.mjs
var tslib_es6_exports = {};
__export(tslib_es6_exports, {
  __addDisposableResource: () => __addDisposableResource,
  __assign: () => __assign,
  __asyncDelegator: () => __asyncDelegator,
  __asyncGenerator: () => __asyncGenerator,
  __asyncValues: () => __asyncValues,
  __await: () => __await,
  __awaiter: () => __awaiter,
  __classPrivateFieldGet: () => __classPrivateFieldGet,
  __classPrivateFieldIn: () => __classPrivateFieldIn,
  __classPrivateFieldSet: () => __classPrivateFieldSet,
  __createBinding: () => __createBinding,
  __decorate: () => __decorate,
  __disposeResources: () => __disposeResources,
  __esDecorate: () => __esDecorate,
  __exportStar: () => __exportStar,
  __extends: () => __extends,
  __generator: () => __generator,
  __importDefault: () => __importDefault,
  __importStar: () => __importStar,
  __makeTemplateObject: () => __makeTemplateObject,
  __metadata: () => __metadata,
  __param: () => __param,
  __propKey: () => __propKey,
  __read: () => __read,
  __rest: () => __rest,
  __rewriteRelativeImportExtension: () => __rewriteRelativeImportExtension,
  __runInitializers: () => __runInitializers,
  __setFunctionName: () => __setFunctionName,
  __spread: () => __spread,
  __spreadArray: () => __spreadArray,
  __spreadArrays: () => __spreadArrays,
  __values: () => __values,
  default: () => tslib_es6_default
});
function __extends(d, b) {
  if (typeof b !== "function" && b !== null)
    throw new TypeError("Class extends value " + String(b) + " is not a constructor or null");
  extendStatics(d, b);
  function __() {
    this.constructor = d;
  }
  d.prototype = b === null ? Object.create(b) : (__.prototype = b.prototype, new __());
}
function __rest(s, e) {
  var t = {};
  for (var p in s) if (Object.prototype.hasOwnProperty.call(s, p) && e.indexOf(p) < 0)
    t[p] = s[p];
  if (s != null && typeof Object.getOwnPropertySymbols === "function")
    for (var i = 0, p = Object.getOwnPropertySymbols(s); i < p.length; i++) {
      if (e.indexOf(p[i]) < 0 && Object.prototype.propertyIsEnumerable.call(s, p[i]))
        t[p[i]] = s[p[i]];
    }
  return t;
}
function __decorate(decorators, target, key, desc) {
  var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
  if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
  else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
  return c > 3 && r && Object.defineProperty(target, key, r), r;
}
function __param(paramIndex, decorator) {
  return function(target, key) {
    decorator(target, key, paramIndex);
  };
}
function __esDecorate(ctor, descriptorIn, decorators, contextIn, initializers, extraInitializers) {
  function accept(f) {
    if (f !== void 0 && typeof f !== "function") throw new TypeError("Function expected");
    return f;
  }
  var kind = contextIn.kind, key = kind === "getter" ? "get" : kind === "setter" ? "set" : "value";
  var target = !descriptorIn && ctor ? contextIn["static"] ? ctor : ctor.prototype : null;
  var descriptor = descriptorIn || (target ? Object.getOwnPropertyDescriptor(target, contextIn.name) : {});
  var _, done = false;
  for (var i = decorators.length - 1; i >= 0; i--) {
    var context = {};
    for (var p in contextIn) context[p] = p === "access" ? {} : contextIn[p];
    for (var p in contextIn.access) context.access[p] = contextIn.access[p];
    context.addInitializer = function(f) {
      if (done) throw new TypeError("Cannot add initializers after decoration has completed");
      extraInitializers.push(accept(f || null));
    };
    var result = (0, decorators[i])(kind === "accessor" ? { get: descriptor.get, set: descriptor.set } : descriptor[key], context);
    if (kind === "accessor") {
      if (result === void 0) continue;
      if (result === null || typeof result !== "object") throw new TypeError("Object expected");
      if (_ = accept(result.get)) descriptor.get = _;
      if (_ = accept(result.set)) descriptor.set = _;
      if (_ = accept(result.init)) initializers.unshift(_);
    } else if (_ = accept(result)) {
      if (kind === "field") initializers.unshift(_);
      else descriptor[key] = _;
    }
  }
  if (target) Object.defineProperty(target, contextIn.name, descriptor);
  done = true;
}
function __runInitializers(thisArg, initializers, value) {
  var useValue = arguments.length > 2;
  for (var i = 0; i < initializers.length; i++) {
    value = useValue ? initializers[i].call(thisArg, value) : initializers[i].call(thisArg);
  }
  return useValue ? value : void 0;
}
function __propKey(x) {
  return typeof x === "symbol" ? x : "".concat(x);
}
function __setFunctionName(f, name, prefix) {
  if (typeof name === "symbol") name = name.description ? "[".concat(name.description, "]") : "";
  return Object.defineProperty(f, "name", { configurable: true, value: prefix ? "".concat(prefix, " ", name) : name });
}
function __metadata(metadataKey, metadataValue) {
  if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(metadataKey, metadataValue);
}
function __awaiter(thisArg, _arguments, P, generator) {
  function adopt(value) {
    return value instanceof P ? value : new P(function(resolve) {
      resolve(value);
    });
  }
  return new (P || (P = Promise))(function(resolve, reject) {
    function fulfilled(value) {
      try {
        step(generator.next(value));
      } catch (e) {
        reject(e);
      }
    }
    function rejected(value) {
      try {
        step(generator["throw"](value));
      } catch (e) {
        reject(e);
      }
    }
    function step(result) {
      result.done ? resolve(result.value) : adopt(result.value).then(fulfilled, rejected);
    }
    step((generator = generator.apply(thisArg, _arguments || [])).next());
  });
}
function __generator(thisArg, body) {
  var _ = { label: 0, sent: function() {
    if (t[0] & 1) throw t[1];
    return t[1];
  }, trys: [], ops: [] }, f, y, t, g = Object.create((typeof Iterator === "function" ? Iterator : Object).prototype);
  return g.next = verb(0), g["throw"] = verb(1), g["return"] = verb(2), typeof Symbol === "function" && (g[Symbol.iterator] = function() {
    return this;
  }), g;
  function verb(n) {
    return function(v) {
      return step([n, v]);
    };
  }
  function step(op) {
    if (f) throw new TypeError("Generator is already executing.");
    while (g && (g = 0, op[0] && (_ = 0)), _) try {
      if (f = 1, y && (t = op[0] & 2 ? y["return"] : op[0] ? y["throw"] || ((t = y["return"]) && t.call(y), 0) : y.next) && !(t = t.call(y, op[1])).done) return t;
      if (y = 0, t) op = [op[0] & 2, t.value];
      switch (op[0]) {
        case 0:
        case 1:
          t = op;
          break;
        case 4:
          _.label++;
          return { value: op[1], done: false };
        case 5:
          _.label++;
          y = op[1];
          op = [0];
          continue;
        case 7:
          op = _.ops.pop();
          _.trys.pop();
          continue;
        default:
          if (!(t = _.trys, t = t.length > 0 && t[t.length - 1]) && (op[0] === 6 || op[0] === 2)) {
            _ = 0;
            continue;
          }
          if (op[0] === 3 && (!t || op[1] > t[0] && op[1] < t[3])) {
            _.label = op[1];
            break;
          }
          if (op[0] === 6 && _.label < t[1]) {
            _.label = t[1];
            t = op;
            break;
          }
          if (t && _.label < t[2]) {
            _.label = t[2];
            _.ops.push(op);
            break;
          }
          if (t[2]) _.ops.pop();
          _.trys.pop();
          continue;
      }
      op = body.call(thisArg, _);
    } catch (e) {
      op = [6, e];
      y = 0;
    } finally {
      f = t = 0;
    }
    if (op[0] & 5) throw op[1];
    return { value: op[0] ? op[1] : void 0, done: true };
  }
}
function __exportStar(m, o) {
  for (var p in m) if (p !== "default" && !Object.prototype.hasOwnProperty.call(o, p)) __createBinding(o, m, p);
}
function __values(o) {
  var s = typeof Symbol === "function" && Symbol.iterator, m = s && o[s], i = 0;
  if (m) return m.call(o);
  if (o && typeof o.length === "number") return {
    next: function() {
      if (o && i >= o.length) o = void 0;
      return { value: o && o[i++], done: !o };
    }
  };
  throw new TypeError(s ? "Object is not iterable." : "Symbol.iterator is not defined.");
}
function __read(o, n) {
  var m = typeof Symbol === "function" && o[Symbol.iterator];
  if (!m) return o;
  var i = m.call(o), r, ar = [], e;
  try {
    while ((n === void 0 || n-- > 0) && !(r = i.next()).done) ar.push(r.value);
  } catch (error) {
    e = { error };
  } finally {
    try {
      if (r && !r.done && (m = i["return"])) m.call(i);
    } finally {
      if (e) throw e.error;
    }
  }
  return ar;
}
function __spread() {
  for (var ar = [], i = 0; i < arguments.length; i++)
    ar = ar.concat(__read(arguments[i]));
  return ar;
}
function __spreadArrays() {
  for (var s = 0, i = 0, il = arguments.length; i < il; i++) s += arguments[i].length;
  for (var r = Array(s), k = 0, i = 0; i < il; i++)
    for (var a = arguments[i], j = 0, jl = a.length; j < jl; j++, k++)
      r[k] = a[j];
  return r;
}
function __spreadArray(to, from, pack) {
  if (pack || arguments.length === 2) for (var i = 0, l = from.length, ar; i < l; i++) {
    if (ar || !(i in from)) {
      if (!ar) ar = Array.prototype.slice.call(from, 0, i);
      ar[i] = from[i];
    }
  }
  return to.concat(ar || Array.prototype.slice.call(from));
}
function __await(v) {
  return this instanceof __await ? (this.v = v, this) : new __await(v);
}
function __asyncGenerator(thisArg, _arguments, generator) {
  if (!Symbol.asyncIterator) throw new TypeError("Symbol.asyncIterator is not defined.");
  var g = generator.apply(thisArg, _arguments || []), i, q = [];
  return i = Object.create((typeof AsyncIterator === "function" ? AsyncIterator : Object).prototype), verb("next"), verb("throw"), verb("return", awaitReturn), i[Symbol.asyncIterator] = function() {
    return this;
  }, i;
  function awaitReturn(f) {
    return function(v) {
      return Promise.resolve(v).then(f, reject);
    };
  }
  function verb(n, f) {
    if (g[n]) {
      i[n] = function(v) {
        return new Promise(function(a, b) {
          q.push([n, v, a, b]) > 1 || resume(n, v);
        });
      };
      if (f) i[n] = f(i[n]);
    }
  }
  function resume(n, v) {
    try {
      step(g[n](v));
    } catch (e) {
      settle(q[0][3], e);
    }
  }
  function step(r) {
    r.value instanceof __await ? Promise.resolve(r.value.v).then(fulfill, reject) : settle(q[0][2], r);
  }
  function fulfill(value) {
    resume("next", value);
  }
  function reject(value) {
    resume("throw", value);
  }
  function settle(f, v) {
    if (f(v), q.shift(), q.length) resume(q[0][0], q[0][1]);
  }
}
function __asyncDelegator(o) {
  var i, p;
  return i = {}, verb("next"), verb("throw", function(e) {
    throw e;
  }), verb("return"), i[Symbol.iterator] = function() {
    return this;
  }, i;
  function verb(n, f) {
    i[n] = o[n] ? function(v) {
      return (p = !p) ? { value: __await(o[n](v)), done: false } : f ? f(v) : v;
    } : f;
  }
}
function __asyncValues(o) {
  if (!Symbol.asyncIterator) throw new TypeError("Symbol.asyncIterator is not defined.");
  var m = o[Symbol.asyncIterator], i;
  return m ? m.call(o) : (o = typeof __values === "function" ? __values(o) : o[Symbol.iterator](), i = {}, verb("next"), verb("throw"), verb("return"), i[Symbol.asyncIterator] = function() {
    return this;
  }, i);
  function verb(n) {
    i[n] = o[n] && function(v) {
      return new Promise(function(resolve, reject) {
        v = o[n](v), settle(resolve, reject, v.done, v.value);
      });
    };
  }
  function settle(resolve, reject, d, v) {
    Promise.resolve(v).then(function(v2) {
      resolve({ value: v2, done: d });
    }, reject);
  }
}
function __makeTemplateObject(cooked, raw) {
  if (Object.defineProperty) {
    Object.defineProperty(cooked, "raw", { value: raw });
  } else {
    cooked.raw = raw;
  }
  return cooked;
}
function __importStar(mod) {
  if (mod && mod.__esModule) return mod;
  var result = {};
  if (mod != null) {
    for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
  }
  __setModuleDefault(result, mod);
  return result;
}
function __importDefault(mod) {
  return mod && mod.__esModule ? mod : { default: mod };
}
function __classPrivateFieldGet(receiver, state2, kind, f) {
  if (kind === "a" && !f) throw new TypeError("Private accessor was defined without a getter");
  if (typeof state2 === "function" ? receiver !== state2 || !f : !state2.has(receiver)) throw new TypeError("Cannot read private member from an object whose class did not declare it");
  return kind === "m" ? f : kind === "a" ? f.call(receiver) : f ? f.value : state2.get(receiver);
}
function __classPrivateFieldSet(receiver, state2, value, kind, f) {
  if (kind === "m") throw new TypeError("Private method is not writable");
  if (kind === "a" && !f) throw new TypeError("Private accessor was defined without a setter");
  if (typeof state2 === "function" ? receiver !== state2 || !f : !state2.has(receiver)) throw new TypeError("Cannot write private member to an object whose class did not declare it");
  return kind === "a" ? f.call(receiver, value) : f ? f.value = value : state2.set(receiver, value), value;
}
function __classPrivateFieldIn(state2, receiver) {
  if (receiver === null || typeof receiver !== "object" && typeof receiver !== "function") throw new TypeError("Cannot use 'in' operator on non-object");
  return typeof state2 === "function" ? receiver === state2 : state2.has(receiver);
}
function __addDisposableResource(env, value, async) {
  if (value !== null && value !== void 0) {
    if (typeof value !== "object" && typeof value !== "function") throw new TypeError("Object expected.");
    var dispose, inner;
    if (async) {
      if (!Symbol.asyncDispose) throw new TypeError("Symbol.asyncDispose is not defined.");
      dispose = value[Symbol.asyncDispose];
    }
    if (dispose === void 0) {
      if (!Symbol.dispose) throw new TypeError("Symbol.dispose is not defined.");
      dispose = value[Symbol.dispose];
      if (async) inner = dispose;
    }
    if (typeof dispose !== "function") throw new TypeError("Object not disposable.");
    if (inner) dispose = function() {
      try {
        inner.call(this);
      } catch (e) {
        return Promise.reject(e);
      }
    };
    env.stack.push({ value, dispose, async });
  } else if (async) {
    env.stack.push({ async: true });
  }
  return value;
}
function __disposeResources(env) {
  function fail(e) {
    env.error = env.hasError ? new _SuppressedError(e, env.error, "An error was suppressed during disposal.") : e;
    env.hasError = true;
  }
  var r, s = 0;
  function next() {
    while (r = env.stack.pop()) {
      try {
        if (!r.async && s === 1) return s = 0, env.stack.push(r), Promise.resolve().then(next);
        if (r.dispose) {
          var result = r.dispose.call(r.value);
          if (r.async) return s |= 2, Promise.resolve(result).then(next, function(e) {
            fail(e);
            return next();
          });
        } else s |= 1;
      } catch (e) {
        fail(e);
      }
    }
    if (s === 1) return env.hasError ? Promise.reject(env.error) : Promise.resolve();
    if (env.hasError) throw env.error;
  }
  return next();
}
function __rewriteRelativeImportExtension(path, preserveJsx, extraExtensions, ignoreCase) {
  if (typeof path === "string" && /^\.\.?\//.test(path)) {
    if (extraExtensions) {
      for (var extension in extraExtensions) {
        var suffix = path.slice(-extension.length);
        if (suffix === extension || ignoreCase && suffix.toLowerCase() === extension.toLowerCase()) {
          var output = extraExtensions[extension];
          return output === extension ? path : path.slice(0, -extension.length) + output;
        }
      }
    }
    return path.replace(/\.(tsx)$|((?:\.d)?)((?:\.[^./]+?)?)\.([cm]?)ts$/i, function(m, tsx, d, ext, cm) {
      return tsx ? preserveJsx ? ".jsx" : ".js" : d && (!ext || !cm) ? m : d + ext + "." + cm.toLowerCase() + "js";
    });
  }
  return path;
}
var extendStatics, __assign, __createBinding, __setModuleDefault, ownKeys, _SuppressedError, tslib_es6_default;
var init_tslib_es6 = __esm({
  "node_modules/tslib/tslib.es6.mjs"() {
    extendStatics = function(d, b) {
      extendStatics = Object.setPrototypeOf || { __proto__: [] } instanceof Array && function(d2, b2) {
        d2.__proto__ = b2;
      } || function(d2, b2) {
        for (var p in b2) if (Object.prototype.hasOwnProperty.call(b2, p)) d2[p] = b2[p];
      };
      return extendStatics(d, b);
    };
    __assign = function() {
      __assign = Object.assign || function __assign2(t) {
        for (var s, i = 1, n = arguments.length; i < n; i++) {
          s = arguments[i];
          for (var p in s) if (Object.prototype.hasOwnProperty.call(s, p)) t[p] = s[p];
        }
        return t;
      };
      return __assign.apply(this, arguments);
    };
    __createBinding = Object.create ? (function(o, m, k, k2) {
      if (k2 === void 0) k2 = k;
      var desc = Object.getOwnPropertyDescriptor(m, k);
      if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
        desc = { enumerable: true, get: function() {
          return m[k];
        } };
      }
      Object.defineProperty(o, k2, desc);
    }) : (function(o, m, k, k2) {
      if (k2 === void 0) k2 = k;
      o[k2] = m[k];
    });
    __setModuleDefault = Object.create ? (function(o, v) {
      Object.defineProperty(o, "default", { enumerable: true, value: v });
    }) : function(o, v) {
      o["default"] = v;
    };
    ownKeys = function(o) {
      ownKeys = Object.getOwnPropertyNames || function(o2) {
        var ar = [];
        for (var k in o2) if (Object.prototype.hasOwnProperty.call(o2, k)) ar[ar.length] = k;
        return ar;
      };
      return ownKeys(o);
    };
    _SuppressedError = typeof SuppressedError === "function" ? SuppressedError : function(error, suppressed, message) {
      var e = new Error(message);
      return e.name = "SuppressedError", e.error = error, e.suppressed = suppressed, e;
    };
    tslib_es6_default = {
      __extends,
      __assign,
      __rest,
      __decorate,
      __param,
      __esDecorate,
      __runInitializers,
      __propKey,
      __setFunctionName,
      __metadata,
      __awaiter,
      __generator,
      __createBinding,
      __exportStar,
      __values,
      __read,
      __spread,
      __spreadArrays,
      __spreadArray,
      __await,
      __asyncGenerator,
      __asyncDelegator,
      __asyncValues,
      __makeTemplateObject,
      __importStar,
      __importDefault,
      __classPrivateFieldGet,
      __classPrivateFieldSet,
      __classPrivateFieldIn,
      __addDisposableResource,
      __disposeResources,
      __rewriteRelativeImportExtension
    };
  }
});

// node_modules/@forge/bridge/out/router/targets.js
var require_targets = __commonJS({
  "node_modules/@forge/bridge/out/router/targets.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.NavigationTarget = void 0;
    exports.NavigationTarget = {
      /**
       * The view page for pages, blogs and custom content. Takes a contentId to identify the content.
       */
      ContentView: "contentView",
      /**
       * The edit page for pages, blogs and custom content. Takes a contentId to identify the content.
       */
      ContentEdit: "contentEdit",
      /**
       * The list/collector page for pages, blogs and custom content contained in a space. Takes a spaceKey and a contentType to identify the content type for pages and blogs. Takes a moduleKey for custom content.
       */
      ContentList: "contentList",
      /**
       * The space view page. Takes a spaceKey to identify the space.
       */
      SpaceView: "spaceView",
      /**
       * The page within a specific module. Takes a moduleKey to identify the correct module.
       */
      Module: "module",
      /**
       * The profile page for a specific user. Takes an accountId to identify the user.
       */
      UserProfile: "userProfile",
      /**
       * A dashboard in Jira. Takes a dashboardId to identify the dashboard.
       */
      Dashboard: "dashboard",
      /**
       * An issue in Jira. Takes an issueKey to identify the issue.
       */
      Issue: "issue",
      /**
       * The project settings details of a Jira project. Takes a projectKey to identify the project. Only accessible to administrators.
       */
      ProjectSettingsDetails: "projectSettingsDetails"
    };
  }
});

// node_modules/@forge/bridge/out/errors.js
var require_errors = __commonJS({
  "node_modules/@forge/bridge/out/errors.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.BridgeAPIError = void 0;
    var BridgeAPIError = class extends Error {
    };
    exports.BridgeAPIError = BridgeAPIError;
  }
});

// node_modules/@forge/bridge/out/bridge.js
var require_bridge = __commonJS({
  "node_modules/@forge/bridge/out/bridge.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.getCallBridge = void 0;
    var errors_1 = require_errors();
    function isBridgeAvailable(bridge) {
      return !!(bridge === null || bridge === void 0 ? void 0 : bridge.callBridge);
    }
    var getCallBridge = () => {
      if (!isBridgeAvailable(globalThis.__bridge)) {
        throw new errors_1.BridgeAPIError(`
      Unable to establish a connection with the Custom UI bridge.
      If you are trying to run your app locally, Forge apps only work in the context of Atlassian products. Refer to https://go.atlassian.com/forge-tunneling-with-custom-ui for how to tunnel when using a local development server.
    `);
      }
      return globalThis.__bridge.callBridge;
    };
    exports.getCallBridge = getCallBridge;
  }
});

// node_modules/@forge/bridge/out/utils/index.js
var require_utils = __commonJS({
  "node_modules/@forge/bridge/out/utils/index.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.withRateLimiter = void 0;
    var errors_1 = require_errors();
    var withRateLimiter = (wrappedFn, maxOps, intervalInMs, exceededErrorMessage) => {
      let start = Date.now();
      let numOps = 0;
      return async (...args) => {
        const now = Date.now();
        const elapsed = now - start;
        if (elapsed > intervalInMs) {
          start = now;
          numOps = 0;
        }
        if (numOps >= maxOps) {
          throw new errors_1.BridgeAPIError(exceededErrorMessage || "Too many invocations.");
        }
        numOps = numOps + 1;
        return wrappedFn(...args);
      };
    };
    exports.withRateLimiter = withRateLimiter;
  }
});

// node_modules/@forge/bridge/out/invoke/invoke.js
var require_invoke = __commonJS({
  "node_modules/@forge/bridge/out/invoke/invoke.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.invoke = invoke2;
    exports.makeInvoke = makeInvoke;
    var bridge_1 = require_bridge();
    var errors_1 = require_errors();
    var utils_1 = require_utils();
    var callBridge = (0, bridge_1.getCallBridge)();
    var validatePayload = (payload) => {
      if (!payload)
        return;
      if (Object.values(payload).some((val) => typeof val === "function")) {
        throw new errors_1.BridgeAPIError("Passing functions as part of the payload is not supported!");
      }
    };
    var _invoke = async (functionKey, payload, metadata) => {
      if (typeof functionKey !== "string") {
        throw new errors_1.BridgeAPIError("functionKey must be a string!");
      }
      validatePayload(payload);
      return await callBridge("invoke", { functionKey, payload, metadata });
    };
    var limitedInvoke = (0, utils_1.withRateLimiter)(_invoke, 500, 1e3 * 25, "Resolver calls are rate limited at 500req/25s");
    function invoke2(functionKey, payload, metadata) {
      return limitedInvoke(functionKey, payload, metadata);
    }
    function makeInvoke() {
      return invoke2;
    }
  }
});

// node_modules/@forge/bridge/out/invoke/index.js
var require_invoke2 = __commonJS({
  "node_modules/@forge/bridge/out/invoke/index.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var tslib_1 = (init_tslib_es6(), __toCommonJS(tslib_es6_exports));
    tslib_1.__exportStar(require_invoke(), exports);
  }
});

// node_modules/@forge/bridge/out/invoke-endpoint/invoke-endpoint.js
var require_invoke_endpoint = __commonJS({
  "node_modules/@forge/bridge/out/invoke-endpoint/invoke-endpoint.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.InvokeType = void 0;
    exports._invokeEndpointFn = _invokeEndpointFn;
    var bridge_1 = require_bridge();
    var errors_1 = require_errors();
    var utils_1 = require_utils();
    var MAX_NUM_OPERATIONS = 500;
    var OPERATION_INTERVAL_SEC = 25;
    var OPERATION_INTERVAL_MS = 1e3 * OPERATION_INTERVAL_SEC;
    var InvokeType;
    (function(InvokeType2) {
      InvokeType2["REMOTE"] = "Remote";
      InvokeType2["SERVICE"] = "Container";
    })(InvokeType || (exports.InvokeType = InvokeType = {}));
    var callBridge = (0, bridge_1.getCallBridge)();
    var validatePayload = (payload) => {
      if (!payload)
        return;
      if (Object.values(payload).some((val) => typeof val === "function")) {
        throw new errors_1.BridgeAPIError("Passing functions as part of the payload is not supported!");
      }
    };
    var _setupInvokeEndpointFn = (invokeType) => async (input) => {
      validatePayload(input);
      const callBridgePayload = {
        ...input,
        invokeType: `ui-${invokeType.toLowerCase()}-fetch`
      };
      const bridgeResponse = await callBridge("invoke", callBridgePayload);
      const { success, payload, error } = bridgeResponse !== null && bridgeResponse !== void 0 ? bridgeResponse : {};
      const response = { ...success ? payload : error };
      if (response && response.headers) {
        for (const header2 in response.headers) {
          if (Array.isArray(response.headers[header2])) {
            response.headers[header2] = response.headers[header2].join(",");
          }
        }
      }
      return response;
    };
    function _invokeEndpointFn(invokeType) {
      const invokeEndpointFn = _setupInvokeEndpointFn(invokeType);
      return (0, utils_1.withRateLimiter)(invokeEndpointFn, MAX_NUM_OPERATIONS, OPERATION_INTERVAL_MS, `${invokeType} invocation calls are rate limited at ${MAX_NUM_OPERATIONS}/${OPERATION_INTERVAL_SEC}s`);
    }
  }
});

// node_modules/@forge/bridge/out/invoke-endpoint/invoke-remote.js
var require_invoke_remote = __commonJS({
  "node_modules/@forge/bridge/out/invoke-endpoint/invoke-remote.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.invokeRemote = void 0;
    var invoke_endpoint_1 = require_invoke_endpoint();
    var invokeRemote = (input) => {
      const invokeEndpoint = (0, invoke_endpoint_1._invokeEndpointFn)(invoke_endpoint_1.InvokeType.REMOTE);
      return invokeEndpoint(input);
    };
    exports.invokeRemote = invokeRemote;
  }
});

// node_modules/@forge/bridge/out/invoke-endpoint/invoke-service.js
var require_invoke_service = __commonJS({
  "node_modules/@forge/bridge/out/invoke-endpoint/invoke-service.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.invokeService = void 0;
    var invoke_endpoint_1 = require_invoke_endpoint();
    var invokeService = (input) => {
      const invokeEndpoint = (0, invoke_endpoint_1._invokeEndpointFn)(invoke_endpoint_1.InvokeType.SERVICE);
      return invokeEndpoint(input);
    };
    exports.invokeService = invokeService;
  }
});

// node_modules/@forge/bridge/out/invoke-endpoint/index.js
var require_invoke_endpoint2 = __commonJS({
  "node_modules/@forge/bridge/out/invoke-endpoint/index.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var tslib_1 = (init_tslib_es6(), __toCommonJS(tslib_es6_exports));
    tslib_1.__exportStar(require_invoke_remote(), exports);
    tslib_1.__exportStar(require_invoke_service(), exports);
  }
});

// node_modules/@forge/bridge/out/view/submit.js
var require_submit = __commonJS({
  "node_modules/@forge/bridge/out/view/submit.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.submit = void 0;
    var bridge_1 = require_bridge();
    var errors_1 = require_errors();
    var callBridge = (0, bridge_1.getCallBridge)();
    var submit = async (payload) => {
      const success = await callBridge("submit", payload);
      if (success === false) {
        throw new errors_1.BridgeAPIError("this resource's view is not submittable.");
      }
    };
    exports.submit = submit;
  }
});

// node_modules/@forge/bridge/out/view/close.js
var require_close = __commonJS({
  "node_modules/@forge/bridge/out/view/close.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.close = void 0;
    var bridge_1 = require_bridge();
    var errors_1 = require_errors();
    var callBridge = (0, bridge_1.getCallBridge)();
    var close = async (payload) => {
      try {
        const success = await callBridge("close", payload);
        if (success === false) {
          throw new errors_1.BridgeAPIError("this resource's view is not closable.");
        }
      } catch (e) {
        throw new errors_1.BridgeAPIError("this resource's view is not closable.");
      }
    };
    exports.close = close;
  }
});

// node_modules/@forge/bridge/out/view/open.js
var require_open = __commonJS({
  "node_modules/@forge/bridge/out/view/open.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.open = void 0;
    var bridge_1 = require_bridge();
    var errors_1 = require_errors();
    var callBridge = (0, bridge_1.getCallBridge)();
    var open = async () => {
      try {
        const success = await callBridge("open");
        if (success === false) {
          throw new errors_1.BridgeAPIError("this resource's view is not openable.");
        }
      } catch (e) {
        throw new errors_1.BridgeAPIError("this resource's view is not openable.");
      }
    };
    exports.open = open;
  }
});

// node_modules/@forge/bridge/out/view/refresh.js
var require_refresh = __commonJS({
  "node_modules/@forge/bridge/out/view/refresh.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.refresh = void 0;
    var bridge_1 = require_bridge();
    var errors_1 = require_errors();
    var callBridge = (0, bridge_1.getCallBridge)();
    var refresh = async (payload) => {
      const success = await callBridge("refresh", payload);
      if (success === false) {
        throw new errors_1.BridgeAPIError("this resource's view is not refreshable.");
      }
    };
    exports.refresh = refresh;
  }
});

// node_modules/@forge/bridge/out/view/createHistory.js
var require_createHistory = __commonJS({
  "node_modules/@forge/bridge/out/view/createHistory.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.createHistory = void 0;
    var bridge_1 = require_bridge();
    var callBridge = (0, bridge_1.getCallBridge)();
    var createHistory = async () => {
      const history = await callBridge("createHistory");
      history.listen((location) => {
        history.location = location;
      });
      return history;
    };
    exports.createHistory = createHistory;
  }
});

// node_modules/@forge/i18n/out/constants.js
var require_constants = __commonJS({
  "node_modules/@forge/i18n/out/constants.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.FORGE_SUPPORTED_LOCALE_CODES = exports.I18N_BUNDLE_FOLDER_NAME = exports.I18N_INFO_FILE_NAME = void 0;
    exports.I18N_INFO_FILE_NAME = "i18n-info.json";
    exports.I18N_BUNDLE_FOLDER_NAME = "__LOCALES__";
    exports.FORGE_SUPPORTED_LOCALE_CODES = [
      "zh-CN",
      "zh-TW",
      "cs-CZ",
      "da-DK",
      "nl-NL",
      "en-US",
      "en-GB",
      "et-EE",
      "fi-FI",
      "fr-FR",
      "de-DE",
      "hu-HU",
      "is-IS",
      "it-IT",
      "ja-JP",
      "ko-KR",
      "no-NO",
      "pl-PL",
      "pt-BR",
      "pt-PT",
      "ro-RO",
      "ru-RU",
      "sk-SK",
      "tr-TR",
      "es-ES",
      "sv-SE"
    ];
  }
});

// node_modules/@forge/i18n/out/translationsGetter.js
var require_translationsGetter = __commonJS({
  "node_modules/@forge/i18n/out/translationsGetter.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.TranslationsGetter = exports.TranslationGetterError = void 0;
    var pushIfNotExists = (array, item) => {
      if (!array.includes(item)) {
        array.push(item);
      }
    };
    var TranslationGetterError = class extends Error {
      constructor(message) {
        super(message);
        this.name = "TranslationGetterError";
      }
    };
    exports.TranslationGetterError = TranslationGetterError;
    var TranslationsGetter = class {
      constructor(resourcesAccessor) {
        __publicField(this, "resourcesAccessor");
        __publicField(this, "i18nInfoConfig", null);
        __publicField(this, "translationResources", /* @__PURE__ */ new Map());
        this.resourcesAccessor = resourcesAccessor;
      }
      async getTranslations(locale, options = { fallback: true }) {
        const i18nInfoConfig = await this.getI18nInfoConfig();
        const { fallback } = options;
        if (!fallback) {
          let translationResource;
          if (i18nInfoConfig.locales.includes(locale)) {
            translationResource = await this.getTranslationResource(locale);
          }
          return {
            translations: translationResource ?? null,
            locale
          };
        }
        for (const targetLocale of this.getLocaleLookupOrder(locale, i18nInfoConfig)) {
          const translationResource = await this.getTranslationResource(targetLocale);
          if (translationResource) {
            return {
              translations: translationResource,
              locale: targetLocale
            };
          }
        }
        return {
          translations: null,
          locale
        };
      }
      async getTranslationsByLocaleLookupOrder(locale) {
        const i18nInfoConfig = await this.getI18nInfoConfig();
        const lookupOrder = this.getLocaleLookupOrder(locale, i18nInfoConfig);
        return await Promise.all(lookupOrder.map(async (targetLocale) => {
          const translationResource = await this.getTranslationResource(targetLocale);
          return {
            locale: targetLocale,
            translations: translationResource
          };
        }));
      }
      reset() {
        this.i18nInfoConfig = null;
        this.translationResources.clear();
      }
      async getTranslationResource(locale) {
        let resource = this.translationResources.get(locale);
        if (!resource) {
          try {
            resource = await this.resourcesAccessor.getTranslationResource(locale);
            this.translationResources.set(locale, resource);
          } catch (error) {
            if (error instanceof TranslationGetterError) {
              throw error;
            }
            throw new TranslationGetterError(`Failed to get translation resource for locale: ${locale}`);
          }
        }
        return resource;
      }
      async getI18nInfoConfig() {
        if (!this.i18nInfoConfig) {
          try {
            this.i18nInfoConfig = await this.resourcesAccessor.getI18nInfoConfig();
          } catch (error) {
            if (error instanceof TranslationGetterError) {
              throw error;
            }
            throw new TranslationGetterError("Failed to get i18n info config");
          }
        }
        return this.i18nInfoConfig;
      }
      getLocaleLookupOrder(locale, config) {
        const { locales, fallback } = config;
        const lookupOrder = [locale];
        const fallbackLocales = fallback[locale];
        if (fallbackLocales && Array.isArray(fallbackLocales) && fallbackLocales.length > 0) {
          lookupOrder.push(...fallbackLocales);
        }
        pushIfNotExists(lookupOrder, config.fallback.default);
        return lookupOrder.filter((locale2) => locales.includes(locale2));
      }
    };
    exports.TranslationsGetter = TranslationsGetter;
  }
});

// node_modules/lodash/isArray.js
var require_isArray = __commonJS({
  "node_modules/lodash/isArray.js"(exports, module) {
    var isArray = Array.isArray;
    module.exports = isArray;
  }
});

// node_modules/lodash/_freeGlobal.js
var require_freeGlobal = __commonJS({
  "node_modules/lodash/_freeGlobal.js"(exports, module) {
    var freeGlobal = typeof global == "object" && global && global.Object === Object && global;
    module.exports = freeGlobal;
  }
});

// node_modules/lodash/_root.js
var require_root = __commonJS({
  "node_modules/lodash/_root.js"(exports, module) {
    var freeGlobal = require_freeGlobal();
    var freeSelf = typeof self == "object" && self && self.Object === Object && self;
    var root = freeGlobal || freeSelf || Function("return this")();
    module.exports = root;
  }
});

// node_modules/lodash/_Symbol.js
var require_Symbol = __commonJS({
  "node_modules/lodash/_Symbol.js"(exports, module) {
    var root = require_root();
    var Symbol2 = root.Symbol;
    module.exports = Symbol2;
  }
});

// node_modules/lodash/_getRawTag.js
var require_getRawTag = __commonJS({
  "node_modules/lodash/_getRawTag.js"(exports, module) {
    var Symbol2 = require_Symbol();
    var objectProto = Object.prototype;
    var hasOwnProperty = objectProto.hasOwnProperty;
    var nativeObjectToString = objectProto.toString;
    var symToStringTag = Symbol2 ? Symbol2.toStringTag : void 0;
    function getRawTag(value) {
      var isOwn = hasOwnProperty.call(value, symToStringTag), tag = value[symToStringTag];
      try {
        value[symToStringTag] = void 0;
        var unmasked = true;
      } catch (e) {
      }
      var result = nativeObjectToString.call(value);
      if (unmasked) {
        if (isOwn) {
          value[symToStringTag] = tag;
        } else {
          delete value[symToStringTag];
        }
      }
      return result;
    }
    module.exports = getRawTag;
  }
});

// node_modules/lodash/_objectToString.js
var require_objectToString = __commonJS({
  "node_modules/lodash/_objectToString.js"(exports, module) {
    var objectProto = Object.prototype;
    var nativeObjectToString = objectProto.toString;
    function objectToString(value) {
      return nativeObjectToString.call(value);
    }
    module.exports = objectToString;
  }
});

// node_modules/lodash/_baseGetTag.js
var require_baseGetTag = __commonJS({
  "node_modules/lodash/_baseGetTag.js"(exports, module) {
    var Symbol2 = require_Symbol();
    var getRawTag = require_getRawTag();
    var objectToString = require_objectToString();
    var nullTag = "[object Null]";
    var undefinedTag = "[object Undefined]";
    var symToStringTag = Symbol2 ? Symbol2.toStringTag : void 0;
    function baseGetTag(value) {
      if (value == null) {
        return value === void 0 ? undefinedTag : nullTag;
      }
      return symToStringTag && symToStringTag in Object(value) ? getRawTag(value) : objectToString(value);
    }
    module.exports = baseGetTag;
  }
});

// node_modules/lodash/isObjectLike.js
var require_isObjectLike = __commonJS({
  "node_modules/lodash/isObjectLike.js"(exports, module) {
    function isObjectLike(value) {
      return value != null && typeof value == "object";
    }
    module.exports = isObjectLike;
  }
});

// node_modules/lodash/isSymbol.js
var require_isSymbol = __commonJS({
  "node_modules/lodash/isSymbol.js"(exports, module) {
    var baseGetTag = require_baseGetTag();
    var isObjectLike = require_isObjectLike();
    var symbolTag = "[object Symbol]";
    function isSymbol(value) {
      return typeof value == "symbol" || isObjectLike(value) && baseGetTag(value) == symbolTag;
    }
    module.exports = isSymbol;
  }
});

// node_modules/lodash/_isKey.js
var require_isKey = __commonJS({
  "node_modules/lodash/_isKey.js"(exports, module) {
    var isArray = require_isArray();
    var isSymbol = require_isSymbol();
    var reIsDeepProp = /\.|\[(?:[^[\]]*|(["'])(?:(?!\1)[^\\]|\\.)*?\1)\]/;
    var reIsPlainProp = /^\w*$/;
    function isKey(value, object) {
      if (isArray(value)) {
        return false;
      }
      var type = typeof value;
      if (type == "number" || type == "symbol" || type == "boolean" || value == null || isSymbol(value)) {
        return true;
      }
      return reIsPlainProp.test(value) || !reIsDeepProp.test(value) || object != null && value in Object(object);
    }
    module.exports = isKey;
  }
});

// node_modules/lodash/isObject.js
var require_isObject = __commonJS({
  "node_modules/lodash/isObject.js"(exports, module) {
    function isObject(value) {
      var type = typeof value;
      return value != null && (type == "object" || type == "function");
    }
    module.exports = isObject;
  }
});

// node_modules/lodash/isFunction.js
var require_isFunction = __commonJS({
  "node_modules/lodash/isFunction.js"(exports, module) {
    var baseGetTag = require_baseGetTag();
    var isObject = require_isObject();
    var asyncTag = "[object AsyncFunction]";
    var funcTag = "[object Function]";
    var genTag = "[object GeneratorFunction]";
    var proxyTag = "[object Proxy]";
    function isFunction(value) {
      if (!isObject(value)) {
        return false;
      }
      var tag = baseGetTag(value);
      return tag == funcTag || tag == genTag || tag == asyncTag || tag == proxyTag;
    }
    module.exports = isFunction;
  }
});

// node_modules/lodash/_coreJsData.js
var require_coreJsData = __commonJS({
  "node_modules/lodash/_coreJsData.js"(exports, module) {
    var root = require_root();
    var coreJsData = root["__core-js_shared__"];
    module.exports = coreJsData;
  }
});

// node_modules/lodash/_isMasked.js
var require_isMasked = __commonJS({
  "node_modules/lodash/_isMasked.js"(exports, module) {
    var coreJsData = require_coreJsData();
    var maskSrcKey = (function() {
      var uid = /[^.]+$/.exec(coreJsData && coreJsData.keys && coreJsData.keys.IE_PROTO || "");
      return uid ? "Symbol(src)_1." + uid : "";
    })();
    function isMasked(func) {
      return !!maskSrcKey && maskSrcKey in func;
    }
    module.exports = isMasked;
  }
});

// node_modules/lodash/_toSource.js
var require_toSource = __commonJS({
  "node_modules/lodash/_toSource.js"(exports, module) {
    var funcProto = Function.prototype;
    var funcToString = funcProto.toString;
    function toSource(func) {
      if (func != null) {
        try {
          return funcToString.call(func);
        } catch (e) {
        }
        try {
          return func + "";
        } catch (e) {
        }
      }
      return "";
    }
    module.exports = toSource;
  }
});

// node_modules/lodash/_baseIsNative.js
var require_baseIsNative = __commonJS({
  "node_modules/lodash/_baseIsNative.js"(exports, module) {
    var isFunction = require_isFunction();
    var isMasked = require_isMasked();
    var isObject = require_isObject();
    var toSource = require_toSource();
    var reRegExpChar = /[\\^$.*+?()[\]{}|]/g;
    var reIsHostCtor = /^\[object .+?Constructor\]$/;
    var funcProto = Function.prototype;
    var objectProto = Object.prototype;
    var funcToString = funcProto.toString;
    var hasOwnProperty = objectProto.hasOwnProperty;
    var reIsNative = RegExp(
      "^" + funcToString.call(hasOwnProperty).replace(reRegExpChar, "\\$&").replace(/hasOwnProperty|(function).*?(?=\\\()| for .+?(?=\\\])/g, "$1.*?") + "$"
    );
    function baseIsNative(value) {
      if (!isObject(value) || isMasked(value)) {
        return false;
      }
      var pattern = isFunction(value) ? reIsNative : reIsHostCtor;
      return pattern.test(toSource(value));
    }
    module.exports = baseIsNative;
  }
});

// node_modules/lodash/_getValue.js
var require_getValue = __commonJS({
  "node_modules/lodash/_getValue.js"(exports, module) {
    function getValue(object, key) {
      return object == null ? void 0 : object[key];
    }
    module.exports = getValue;
  }
});

// node_modules/lodash/_getNative.js
var require_getNative = __commonJS({
  "node_modules/lodash/_getNative.js"(exports, module) {
    var baseIsNative = require_baseIsNative();
    var getValue = require_getValue();
    function getNative(object, key) {
      var value = getValue(object, key);
      return baseIsNative(value) ? value : void 0;
    }
    module.exports = getNative;
  }
});

// node_modules/lodash/_nativeCreate.js
var require_nativeCreate = __commonJS({
  "node_modules/lodash/_nativeCreate.js"(exports, module) {
    var getNative = require_getNative();
    var nativeCreate = getNative(Object, "create");
    module.exports = nativeCreate;
  }
});

// node_modules/lodash/_hashClear.js
var require_hashClear = __commonJS({
  "node_modules/lodash/_hashClear.js"(exports, module) {
    var nativeCreate = require_nativeCreate();
    function hashClear() {
      this.__data__ = nativeCreate ? nativeCreate(null) : {};
      this.size = 0;
    }
    module.exports = hashClear;
  }
});

// node_modules/lodash/_hashDelete.js
var require_hashDelete = __commonJS({
  "node_modules/lodash/_hashDelete.js"(exports, module) {
    function hashDelete(key) {
      var result = this.has(key) && delete this.__data__[key];
      this.size -= result ? 1 : 0;
      return result;
    }
    module.exports = hashDelete;
  }
});

// node_modules/lodash/_hashGet.js
var require_hashGet = __commonJS({
  "node_modules/lodash/_hashGet.js"(exports, module) {
    var nativeCreate = require_nativeCreate();
    var HASH_UNDEFINED = "__lodash_hash_undefined__";
    var objectProto = Object.prototype;
    var hasOwnProperty = objectProto.hasOwnProperty;
    function hashGet(key) {
      var data = this.__data__;
      if (nativeCreate) {
        var result = data[key];
        return result === HASH_UNDEFINED ? void 0 : result;
      }
      return hasOwnProperty.call(data, key) ? data[key] : void 0;
    }
    module.exports = hashGet;
  }
});

// node_modules/lodash/_hashHas.js
var require_hashHas = __commonJS({
  "node_modules/lodash/_hashHas.js"(exports, module) {
    var nativeCreate = require_nativeCreate();
    var objectProto = Object.prototype;
    var hasOwnProperty = objectProto.hasOwnProperty;
    function hashHas(key) {
      var data = this.__data__;
      return nativeCreate ? data[key] !== void 0 : hasOwnProperty.call(data, key);
    }
    module.exports = hashHas;
  }
});

// node_modules/lodash/_hashSet.js
var require_hashSet = __commonJS({
  "node_modules/lodash/_hashSet.js"(exports, module) {
    var nativeCreate = require_nativeCreate();
    var HASH_UNDEFINED = "__lodash_hash_undefined__";
    function hashSet(key, value) {
      var data = this.__data__;
      this.size += this.has(key) ? 0 : 1;
      data[key] = nativeCreate && value === void 0 ? HASH_UNDEFINED : value;
      return this;
    }
    module.exports = hashSet;
  }
});

// node_modules/lodash/_Hash.js
var require_Hash = __commonJS({
  "node_modules/lodash/_Hash.js"(exports, module) {
    var hashClear = require_hashClear();
    var hashDelete = require_hashDelete();
    var hashGet = require_hashGet();
    var hashHas = require_hashHas();
    var hashSet = require_hashSet();
    function Hash(entries) {
      var index = -1, length = entries == null ? 0 : entries.length;
      this.clear();
      while (++index < length) {
        var entry = entries[index];
        this.set(entry[0], entry[1]);
      }
    }
    Hash.prototype.clear = hashClear;
    Hash.prototype["delete"] = hashDelete;
    Hash.prototype.get = hashGet;
    Hash.prototype.has = hashHas;
    Hash.prototype.set = hashSet;
    module.exports = Hash;
  }
});

// node_modules/lodash/_listCacheClear.js
var require_listCacheClear = __commonJS({
  "node_modules/lodash/_listCacheClear.js"(exports, module) {
    function listCacheClear() {
      this.__data__ = [];
      this.size = 0;
    }
    module.exports = listCacheClear;
  }
});

// node_modules/lodash/eq.js
var require_eq = __commonJS({
  "node_modules/lodash/eq.js"(exports, module) {
    function eq(value, other) {
      return value === other || value !== value && other !== other;
    }
    module.exports = eq;
  }
});

// node_modules/lodash/_assocIndexOf.js
var require_assocIndexOf = __commonJS({
  "node_modules/lodash/_assocIndexOf.js"(exports, module) {
    var eq = require_eq();
    function assocIndexOf(array, key) {
      var length = array.length;
      while (length--) {
        if (eq(array[length][0], key)) {
          return length;
        }
      }
      return -1;
    }
    module.exports = assocIndexOf;
  }
});

// node_modules/lodash/_listCacheDelete.js
var require_listCacheDelete = __commonJS({
  "node_modules/lodash/_listCacheDelete.js"(exports, module) {
    var assocIndexOf = require_assocIndexOf();
    var arrayProto = Array.prototype;
    var splice = arrayProto.splice;
    function listCacheDelete(key) {
      var data = this.__data__, index = assocIndexOf(data, key);
      if (index < 0) {
        return false;
      }
      var lastIndex = data.length - 1;
      if (index == lastIndex) {
        data.pop();
      } else {
        splice.call(data, index, 1);
      }
      --this.size;
      return true;
    }
    module.exports = listCacheDelete;
  }
});

// node_modules/lodash/_listCacheGet.js
var require_listCacheGet = __commonJS({
  "node_modules/lodash/_listCacheGet.js"(exports, module) {
    var assocIndexOf = require_assocIndexOf();
    function listCacheGet(key) {
      var data = this.__data__, index = assocIndexOf(data, key);
      return index < 0 ? void 0 : data[index][1];
    }
    module.exports = listCacheGet;
  }
});

// node_modules/lodash/_listCacheHas.js
var require_listCacheHas = __commonJS({
  "node_modules/lodash/_listCacheHas.js"(exports, module) {
    var assocIndexOf = require_assocIndexOf();
    function listCacheHas(key) {
      return assocIndexOf(this.__data__, key) > -1;
    }
    module.exports = listCacheHas;
  }
});

// node_modules/lodash/_listCacheSet.js
var require_listCacheSet = __commonJS({
  "node_modules/lodash/_listCacheSet.js"(exports, module) {
    var assocIndexOf = require_assocIndexOf();
    function listCacheSet(key, value) {
      var data = this.__data__, index = assocIndexOf(data, key);
      if (index < 0) {
        ++this.size;
        data.push([key, value]);
      } else {
        data[index][1] = value;
      }
      return this;
    }
    module.exports = listCacheSet;
  }
});

// node_modules/lodash/_ListCache.js
var require_ListCache = __commonJS({
  "node_modules/lodash/_ListCache.js"(exports, module) {
    var listCacheClear = require_listCacheClear();
    var listCacheDelete = require_listCacheDelete();
    var listCacheGet = require_listCacheGet();
    var listCacheHas = require_listCacheHas();
    var listCacheSet = require_listCacheSet();
    function ListCache(entries) {
      var index = -1, length = entries == null ? 0 : entries.length;
      this.clear();
      while (++index < length) {
        var entry = entries[index];
        this.set(entry[0], entry[1]);
      }
    }
    ListCache.prototype.clear = listCacheClear;
    ListCache.prototype["delete"] = listCacheDelete;
    ListCache.prototype.get = listCacheGet;
    ListCache.prototype.has = listCacheHas;
    ListCache.prototype.set = listCacheSet;
    module.exports = ListCache;
  }
});

// node_modules/lodash/_Map.js
var require_Map = __commonJS({
  "node_modules/lodash/_Map.js"(exports, module) {
    var getNative = require_getNative();
    var root = require_root();
    var Map2 = getNative(root, "Map");
    module.exports = Map2;
  }
});

// node_modules/lodash/_mapCacheClear.js
var require_mapCacheClear = __commonJS({
  "node_modules/lodash/_mapCacheClear.js"(exports, module) {
    var Hash = require_Hash();
    var ListCache = require_ListCache();
    var Map2 = require_Map();
    function mapCacheClear() {
      this.size = 0;
      this.__data__ = {
        "hash": new Hash(),
        "map": new (Map2 || ListCache)(),
        "string": new Hash()
      };
    }
    module.exports = mapCacheClear;
  }
});

// node_modules/lodash/_isKeyable.js
var require_isKeyable = __commonJS({
  "node_modules/lodash/_isKeyable.js"(exports, module) {
    function isKeyable(value) {
      var type = typeof value;
      return type == "string" || type == "number" || type == "symbol" || type == "boolean" ? value !== "__proto__" : value === null;
    }
    module.exports = isKeyable;
  }
});

// node_modules/lodash/_getMapData.js
var require_getMapData = __commonJS({
  "node_modules/lodash/_getMapData.js"(exports, module) {
    var isKeyable = require_isKeyable();
    function getMapData(map, key) {
      var data = map.__data__;
      return isKeyable(key) ? data[typeof key == "string" ? "string" : "hash"] : data.map;
    }
    module.exports = getMapData;
  }
});

// node_modules/lodash/_mapCacheDelete.js
var require_mapCacheDelete = __commonJS({
  "node_modules/lodash/_mapCacheDelete.js"(exports, module) {
    var getMapData = require_getMapData();
    function mapCacheDelete(key) {
      var result = getMapData(this, key)["delete"](key);
      this.size -= result ? 1 : 0;
      return result;
    }
    module.exports = mapCacheDelete;
  }
});

// node_modules/lodash/_mapCacheGet.js
var require_mapCacheGet = __commonJS({
  "node_modules/lodash/_mapCacheGet.js"(exports, module) {
    var getMapData = require_getMapData();
    function mapCacheGet(key) {
      return getMapData(this, key).get(key);
    }
    module.exports = mapCacheGet;
  }
});

// node_modules/lodash/_mapCacheHas.js
var require_mapCacheHas = __commonJS({
  "node_modules/lodash/_mapCacheHas.js"(exports, module) {
    var getMapData = require_getMapData();
    function mapCacheHas(key) {
      return getMapData(this, key).has(key);
    }
    module.exports = mapCacheHas;
  }
});

// node_modules/lodash/_mapCacheSet.js
var require_mapCacheSet = __commonJS({
  "node_modules/lodash/_mapCacheSet.js"(exports, module) {
    var getMapData = require_getMapData();
    function mapCacheSet(key, value) {
      var data = getMapData(this, key), size = data.size;
      data.set(key, value);
      this.size += data.size == size ? 0 : 1;
      return this;
    }
    module.exports = mapCacheSet;
  }
});

// node_modules/lodash/_MapCache.js
var require_MapCache = __commonJS({
  "node_modules/lodash/_MapCache.js"(exports, module) {
    var mapCacheClear = require_mapCacheClear();
    var mapCacheDelete = require_mapCacheDelete();
    var mapCacheGet = require_mapCacheGet();
    var mapCacheHas = require_mapCacheHas();
    var mapCacheSet = require_mapCacheSet();
    function MapCache(entries) {
      var index = -1, length = entries == null ? 0 : entries.length;
      this.clear();
      while (++index < length) {
        var entry = entries[index];
        this.set(entry[0], entry[1]);
      }
    }
    MapCache.prototype.clear = mapCacheClear;
    MapCache.prototype["delete"] = mapCacheDelete;
    MapCache.prototype.get = mapCacheGet;
    MapCache.prototype.has = mapCacheHas;
    MapCache.prototype.set = mapCacheSet;
    module.exports = MapCache;
  }
});

// node_modules/lodash/memoize.js
var require_memoize = __commonJS({
  "node_modules/lodash/memoize.js"(exports, module) {
    var MapCache = require_MapCache();
    var FUNC_ERROR_TEXT = "Expected a function";
    function memoize(func, resolver) {
      if (typeof func != "function" || resolver != null && typeof resolver != "function") {
        throw new TypeError(FUNC_ERROR_TEXT);
      }
      var memoized = function() {
        var args = arguments, key = resolver ? resolver.apply(this, args) : args[0], cache = memoized.cache;
        if (cache.has(key)) {
          return cache.get(key);
        }
        var result = func.apply(this, args);
        memoized.cache = cache.set(key, result) || cache;
        return result;
      };
      memoized.cache = new (memoize.Cache || MapCache)();
      return memoized;
    }
    memoize.Cache = MapCache;
    module.exports = memoize;
  }
});

// node_modules/lodash/_memoizeCapped.js
var require_memoizeCapped = __commonJS({
  "node_modules/lodash/_memoizeCapped.js"(exports, module) {
    var memoize = require_memoize();
    var MAX_MEMOIZE_SIZE = 500;
    function memoizeCapped(func) {
      var result = memoize(func, function(key) {
        if (cache.size === MAX_MEMOIZE_SIZE) {
          cache.clear();
        }
        return key;
      });
      var cache = result.cache;
      return result;
    }
    module.exports = memoizeCapped;
  }
});

// node_modules/lodash/_stringToPath.js
var require_stringToPath = __commonJS({
  "node_modules/lodash/_stringToPath.js"(exports, module) {
    var memoizeCapped = require_memoizeCapped();
    var rePropName = /[^.[\]]+|\[(?:(-?\d+(?:\.\d+)?)|(["'])((?:(?!\2)[^\\]|\\.)*?)\2)\]|(?=(?:\.|\[\])(?:\.|\[\]|$))/g;
    var reEscapeChar = /\\(\\)?/g;
    var stringToPath = memoizeCapped(function(string) {
      var result = [];
      if (string.charCodeAt(0) === 46) {
        result.push("");
      }
      string.replace(rePropName, function(match, number, quote, subString) {
        result.push(quote ? subString.replace(reEscapeChar, "$1") : number || match);
      });
      return result;
    });
    module.exports = stringToPath;
  }
});

// node_modules/lodash/_arrayMap.js
var require_arrayMap = __commonJS({
  "node_modules/lodash/_arrayMap.js"(exports, module) {
    function arrayMap(array, iteratee) {
      var index = -1, length = array == null ? 0 : array.length, result = Array(length);
      while (++index < length) {
        result[index] = iteratee(array[index], index, array);
      }
      return result;
    }
    module.exports = arrayMap;
  }
});

// node_modules/lodash/_baseToString.js
var require_baseToString = __commonJS({
  "node_modules/lodash/_baseToString.js"(exports, module) {
    var Symbol2 = require_Symbol();
    var arrayMap = require_arrayMap();
    var isArray = require_isArray();
    var isSymbol = require_isSymbol();
    var INFINITY = 1 / 0;
    var symbolProto = Symbol2 ? Symbol2.prototype : void 0;
    var symbolToString = symbolProto ? symbolProto.toString : void 0;
    function baseToString(value) {
      if (typeof value == "string") {
        return value;
      }
      if (isArray(value)) {
        return arrayMap(value, baseToString) + "";
      }
      if (isSymbol(value)) {
        return symbolToString ? symbolToString.call(value) : "";
      }
      var result = value + "";
      return result == "0" && 1 / value == -INFINITY ? "-0" : result;
    }
    module.exports = baseToString;
  }
});

// node_modules/lodash/toString.js
var require_toString = __commonJS({
  "node_modules/lodash/toString.js"(exports, module) {
    var baseToString = require_baseToString();
    function toString(value) {
      return value == null ? "" : baseToString(value);
    }
    module.exports = toString;
  }
});

// node_modules/lodash/_castPath.js
var require_castPath = __commonJS({
  "node_modules/lodash/_castPath.js"(exports, module) {
    var isArray = require_isArray();
    var isKey = require_isKey();
    var stringToPath = require_stringToPath();
    var toString = require_toString();
    function castPath(value, object) {
      if (isArray(value)) {
        return value;
      }
      return isKey(value, object) ? [value] : stringToPath(toString(value));
    }
    module.exports = castPath;
  }
});

// node_modules/lodash/_toKey.js
var require_toKey = __commonJS({
  "node_modules/lodash/_toKey.js"(exports, module) {
    var isSymbol = require_isSymbol();
    var INFINITY = 1 / 0;
    function toKey(value) {
      if (typeof value == "string" || isSymbol(value)) {
        return value;
      }
      var result = value + "";
      return result == "0" && 1 / value == -INFINITY ? "-0" : result;
    }
    module.exports = toKey;
  }
});

// node_modules/lodash/_baseGet.js
var require_baseGet = __commonJS({
  "node_modules/lodash/_baseGet.js"(exports, module) {
    var castPath = require_castPath();
    var toKey = require_toKey();
    function baseGet(object, path) {
      path = castPath(path, object);
      var index = 0, length = path.length;
      while (object != null && index < length) {
        object = object[toKey(path[index++])];
      }
      return index && index == length ? object : void 0;
    }
    module.exports = baseGet;
  }
});

// node_modules/lodash/get.js
var require_get = __commonJS({
  "node_modules/lodash/get.js"(exports, module) {
    var baseGet = require_baseGet();
    function get(object, path, defaultValue) {
      var result = object == null ? void 0 : baseGet(object, path);
      return result === void 0 ? defaultValue : result;
    }
    module.exports = get;
  }
});

// node_modules/@forge/i18n/out/translationValueGetter.js
var require_translationValueGetter = __commonJS({
  "node_modules/@forge/i18n/out/translationValueGetter.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.getTranslationValueFromContent = exports.getTranslationValue = void 0;
    var tslib_1 = (init_tslib_es6(), __toCommonJS(tslib_es6_exports));
    var get_1 = tslib_1.__importDefault(require_get());
    var getTranslationValue = (translationLookup, i18nKey, locale) => {
      const translation = translationLookup[locale];
      if (!translation) {
        return null;
      }
      return (0, exports.getTranslationValueFromContent)(translation, i18nKey);
    };
    exports.getTranslationValue = getTranslationValue;
    var getTranslationValueFromContent = (translationContent, i18nKey) => {
      let translationValue = translationContent[i18nKey];
      if (!translationValue) {
        const keyTokens = i18nKey.split(".");
        if (keyTokens.length > 1) {
          translationValue = (0, get_1.default)(translationContent, keyTokens, null);
        }
      }
      return typeof translationValue === "string" ? translationValue : null;
    };
    exports.getTranslationValueFromContent = getTranslationValueFromContent;
  }
});

// node_modules/@forge/i18n/out/translator.js
var require_translator = __commonJS({
  "node_modules/@forge/i18n/out/translator.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.Translator = void 0;
    var translationValueGetter_1 = require_translationValueGetter();
    var Translator = class {
      constructor(locale, translationsGetter) {
        __publicField(this, "locale");
        __publicField(this, "translationsGetter");
        __publicField(this, "localeLookupOrderedTranslations", null);
        __publicField(this, "cache", /* @__PURE__ */ new Map());
        this.locale = locale;
        this.translationsGetter = translationsGetter;
      }
      async init() {
        this.localeLookupOrderedTranslations = await this.translationsGetter.getTranslationsByLocaleLookupOrder(this.locale);
      }
      translate(i18nKey) {
        if (!this.localeLookupOrderedTranslations) {
          throw new Error("TranslationLookup not initialized");
        }
        let result = this.cache.get(i18nKey);
        if (result === void 0) {
          for (const { translations } of this.localeLookupOrderedTranslations) {
            const translationValue = (0, translationValueGetter_1.getTranslationValueFromContent)(translations, i18nKey);
            if (translationValue !== null) {
              result = translationValue;
              break;
            }
          }
          result = result ?? null;
          this.cache.set(i18nKey, result);
        }
        return result;
      }
    };
    exports.Translator = Translator;
  }
});

// node_modules/@forge/i18n/out/ensureLocale.js
var require_ensureLocale = __commonJS({
  "node_modules/@forge/i18n/out/ensureLocale.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.ensureLocale = void 0;
    var constants_1 = require_constants();
    var forgeSupportedLocaleCodesSet = new Set(constants_1.FORGE_SUPPORTED_LOCALE_CODES);
    var localeFallbacks = {
      "en-UK": "en-GB",
      "nb-NO": "no-NO"
    };
    var languageToLocaleCodeMap = constants_1.FORGE_SUPPORTED_LOCALE_CODES.reduce((agg, code) => {
      const [lng] = code.split("-");
      if (!agg[lng]) {
        agg[lng] = code;
      }
      return agg;
    }, {
      nb: "no-NO",
      pt: "pt-PT"
    });
    var ensureLocale = (rawLocale) => {
      const locale = rawLocale.replace("_", "-");
      if (forgeSupportedLocaleCodesSet.has(locale)) {
        return locale;
      }
      return languageToLocaleCodeMap[locale] ?? localeFallbacks[locale] ?? null;
    };
    exports.ensureLocale = ensureLocale;
  }
});

// node_modules/@forge/i18n/out/moduleI18nHelper.js
var require_moduleI18nHelper = __commonJS({
  "node_modules/@forge/i18n/out/moduleI18nHelper.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.extractI18nPropertiesFromModules = exports.extractI18nKeysFromModules = exports.getI18nSupportedModuleEntries = void 0;
    var isObject = (value) => {
      return typeof value === "object" && value !== null && !Array.isArray(value);
    };
    var isI18nValue = (value) => {
      return typeof value?.i18n === "string";
    };
    var isConnectModuleKey = (moduleKey) => moduleKey.startsWith("connect-");
    var isCoreModuleKey = (moduleKey) => moduleKey.startsWith("core:");
    var getI18nKeysFromObject = (obj) => {
      const visited = /* @__PURE__ */ new Set();
      const visit = (value, i18nPath) => {
        if (!isObject(value) || visited.has(value)) {
          return [];
        }
        visited.add(value);
        return Object.entries(value).flatMap(([propKey, propValue]) => {
          const currentPath = [...i18nPath, propKey];
          if (isI18nValue(propValue)) {
            return [{ propertyPath: currentPath, key: propValue.i18n }];
          } else if (Array.isArray(propValue)) {
            return propValue.flatMap((item) => visit(item, currentPath));
          }
          return visit(propValue, currentPath);
        });
      };
      return visit(obj, []);
    };
    var getI18nSupportedModuleEntries = (modules) => {
      return Object.entries(modules).flatMap(([moduleKey, moduleEntries]) => {
        if (!isConnectModuleKey(moduleKey) && !isCoreModuleKey(moduleKey) && moduleEntries && Array.isArray(moduleEntries) && moduleEntries.length > 0) {
          return moduleEntries.map((moduleEntry) => [moduleEntry, moduleKey]);
        }
        return [];
      });
    };
    exports.getI18nSupportedModuleEntries = getI18nSupportedModuleEntries;
    var extractI18nKeysFromModules = (modules) => {
      const i18nKeys = /* @__PURE__ */ new Set();
      for (const moduleEntry of (0, exports.getI18nSupportedModuleEntries)(modules)) {
        const i18nKeysForEntryValue = getI18nKeysFromObject(moduleEntry[0]);
        for (const { key } of i18nKeysForEntryValue) {
          i18nKeys.add(key);
        }
      }
      return i18nKeys.size > 0 ? Array.from(i18nKeys) : [];
    };
    exports.extractI18nKeysFromModules = extractI18nKeysFromModules;
    var extractI18nPropertiesFromModules = (modules) => {
      const moduleI18nProperties = [];
      for (const moduleEntry of (0, exports.getI18nSupportedModuleEntries)(modules)) {
        const i18nKeysForEntryValue = getI18nKeysFromObject(moduleEntry[0]);
        for (const i18nObj of i18nKeysForEntryValue) {
          moduleI18nProperties.push({ moduleName: moduleEntry[1], ...i18nObj });
        }
      }
      return moduleI18nProperties;
    };
    exports.extractI18nPropertiesFromModules = extractI18nPropertiesFromModules;
  }
});

// node_modules/@forge/i18n/out/types.js
var require_types = __commonJS({
  "node_modules/@forge/i18n/out/types.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
  }
});

// node_modules/@forge/i18n/out/index.js
var require_out = __commonJS({
  "node_modules/@forge/i18n/out/index.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.getI18nSupportedModuleEntries = exports.extractI18nPropertiesFromModules = exports.extractI18nKeysFromModules = exports.getTranslationValue = void 0;
    var tslib_1 = (init_tslib_es6(), __toCommonJS(tslib_es6_exports));
    tslib_1.__exportStar(require_constants(), exports);
    tslib_1.__exportStar(require_translationsGetter(), exports);
    tslib_1.__exportStar(require_translator(), exports);
    tslib_1.__exportStar(require_ensureLocale(), exports);
    var translationValueGetter_1 = require_translationValueGetter();
    Object.defineProperty(exports, "getTranslationValue", { enumerable: true, get: function() {
      return translationValueGetter_1.getTranslationValue;
    } });
    var moduleI18nHelper_1 = require_moduleI18nHelper();
    Object.defineProperty(exports, "extractI18nKeysFromModules", { enumerable: true, get: function() {
      return moduleI18nHelper_1.extractI18nKeysFromModules;
    } });
    Object.defineProperty(exports, "extractI18nPropertiesFromModules", { enumerable: true, get: function() {
      return moduleI18nHelper_1.extractI18nPropertiesFromModules;
    } });
    Object.defineProperty(exports, "getI18nSupportedModuleEntries", { enumerable: true, get: function() {
      return moduleI18nHelper_1.getI18nSupportedModuleEntries;
    } });
    tslib_1.__exportStar(require_types(), exports);
  }
});

// node_modules/@forge/bridge/out/view/getContext.js
var require_getContext = __commonJS({
  "node_modules/@forge/bridge/out/view/getContext.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.getContext = void 0;
    var bridge_1 = require_bridge();
    var i18n_1 = require_out();
    var callBridge = (0, bridge_1.getCallBridge)();
    var getContext = async () => {
      var _a;
      const context = await callBridge("getContext");
      const locale = context === null || context === void 0 ? void 0 : context.locale;
      if (locale) {
        context.locale = (_a = (0, i18n_1.ensureLocale)(locale)) !== null && _a !== void 0 ? _a : locale;
      }
      return context;
    };
    exports.getContext = getContext;
  }
});

// node_modules/@forge/bridge/out/view/changeWindowTitle.js
var require_changeWindowTitle = __commonJS({
  "node_modules/@forge/bridge/out/view/changeWindowTitle.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.changeWindowTitle = void 0;
    var bridge_1 = require_bridge();
    var errors_1 = require_errors();
    var callBridge = (0, bridge_1.getCallBridge)();
    var changeWindowTitle = async (title) => {
      try {
        await callBridge("changeWindowTitle", title);
      } catch (e) {
        throw new errors_1.BridgeAPIError("the window title wasn't changed due to error.");
      }
    };
    exports.changeWindowTitle = changeWindowTitle;
  }
});

// node_modules/@forge/bridge/out/view/theme.js
var require_theme = __commonJS({
  "node_modules/@forge/bridge/out/view/theme.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.theme = void 0;
    var bridge_1 = require_bridge();
    var callBridge = (0, bridge_1.getCallBridge)();
    exports.theme = {
      enable: () => callBridge("enableTheming")
    };
  }
});

// node_modules/@forge/bridge/out/utils/blobParser.js
var require_blobParser = __commonJS({
  "node_modules/@forge/bridge/out/utils/blobParser.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.blobToBase64 = exports.base64ToBlob = void 0;
    var base64ToBlob = (b64string, mimeType) => {
      if (!b64string) {
        return null;
      }
      const base64Data = b64string.includes(";base64") ? b64string.split(",")[1] : b64string;
      const byteCharacters = atob(base64Data);
      const byteNumbers = new Array(byteCharacters.length);
      for (let i = 0; i < byteCharacters.length; i++) {
        byteNumbers[i] = byteCharacters.charCodeAt(i);
      }
      const byteArray = new Uint8Array(byteNumbers);
      return new Blob([byteArray], { type: mimeType });
    };
    exports.base64ToBlob = base64ToBlob;
    var blobToBase64 = (blob) => {
      return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onloadend = () => {
          resolve(reader.result);
        };
        reader.onerror = reject;
        reader.readAsDataURL(blob);
      });
    };
    exports.blobToBase64 = blobToBase64;
  }
});

// node_modules/@forge/bridge/out/events/serialiseBlob.js
var require_serialiseBlob = __commonJS({
  "node_modules/@forge/bridge/out/events/serialiseBlob.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.containsSerialisedBlobs = exports.containsBlobs = exports.deserialiseBlobsInPayload = exports.serialiseBlobsInPayload = void 0;
    var blobParser_1 = require_blobParser();
    var isPlainObject = (value) => {
      if (typeof value !== "object" || value === null)
        return false;
      if (Object.prototype.toString.call(value) !== "[object Object]")
        return false;
      const proto = Object.getPrototypeOf(value);
      if (proto === null)
        return true;
      const Ctor = Object.prototype.hasOwnProperty.call(proto, "constructor") && proto.constructor;
      return typeof Ctor === "function" && Ctor instanceof Ctor && Function.prototype.call(Ctor) === Function.prototype.call(value);
    };
    var blobToBase64WithMetadata = async (blob) => {
      const base64Data = await (0, blobParser_1.blobToBase64)(blob);
      return {
        data: base64Data,
        type: blob.type
      };
    };
    var base64WithMetadataToBlob = (metadata) => {
      return (0, blobParser_1.base64ToBlob)(metadata.data, metadata.type);
    };
    var serialiseBlobsInPayload = async (payload) => {
      if (payload instanceof Blob) {
        const blobData = await blobToBase64WithMetadata(payload);
        return {
          ...blobData,
          // Custom property used to identify serialized blob data for deserialization
          __isBlobData: true
        };
      }
      if (Array.isArray(payload)) {
        return Promise.all(payload.map((item) => (0, exports.serialiseBlobsInPayload)(item)));
      }
      if (payload && isPlainObject(payload)) {
        const entries = await Promise.all(Object.entries(payload).map(async ([key, value]) => [key, await (0, exports.serialiseBlobsInPayload)(value)]));
        return Object.fromEntries(entries);
      }
      return payload;
    };
    exports.serialiseBlobsInPayload = serialiseBlobsInPayload;
    var deserialiseBlobsInPayload = (payload) => {
      if (payload && isPlainObject(payload) && "__isBlobData" in payload) {
        const typedData = payload;
        return base64WithMetadataToBlob({
          data: typedData.data,
          type: typedData.type
        });
      }
      if (Array.isArray(payload)) {
        return payload.map((item) => (0, exports.deserialiseBlobsInPayload)(item));
      }
      if (payload && isPlainObject(payload)) {
        const result = {};
        for (const [key, value] of Object.entries(payload)) {
          result[key] = (0, exports.deserialiseBlobsInPayload)(value);
        }
        return result;
      }
      return payload;
    };
    exports.deserialiseBlobsInPayload = deserialiseBlobsInPayload;
    var containsBlobs = (payload) => {
      if (payload instanceof Blob) {
        return true;
      }
      if (Array.isArray(payload)) {
        return payload.some((item) => (0, exports.containsBlobs)(item));
      }
      if (payload && isPlainObject(payload)) {
        return Object.values(payload).some((value) => (0, exports.containsBlobs)(value));
      }
      return false;
    };
    exports.containsBlobs = containsBlobs;
    var containsSerialisedBlobs = (payload) => {
      if (payload && isPlainObject(payload) && "__isBlobData" in payload) {
        return true;
      }
      if (Array.isArray(payload)) {
        return payload.some((item) => (0, exports.containsSerialisedBlobs)(item));
      }
      if (payload && isPlainObject(payload)) {
        return Object.values(payload).some((value) => (0, exports.containsSerialisedBlobs)(value));
      }
      return false;
    };
    exports.containsSerialisedBlobs = containsSerialisedBlobs;
  }
});

// node_modules/@forge/bridge/out/events/events.js
var require_events = __commonJS({
  "node_modules/@forge/bridge/out/events/events.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.events = void 0;
    var bridge_1 = require_bridge();
    var serialiseBlob_1 = require_serialiseBlob();
    var callBridge = (0, bridge_1.getCallBridge)();
    var wrapCallback = (callback) => {
      return (payload) => {
        let newPayload = payload;
        if ((0, serialiseBlob_1.containsSerialisedBlobs)(payload)) {
          newPayload = (0, serialiseBlob_1.deserialiseBlobsInPayload)(payload);
        }
        return callback(newPayload);
      };
    };
    var emit = async (event, payload) => {
      let newPayload = payload;
      if ((0, serialiseBlob_1.containsBlobs)(payload)) {
        newPayload = await (0, serialiseBlob_1.serialiseBlobsInPayload)(payload);
      }
      return callBridge("emit", { event, payload: newPayload });
    };
    var on = (event, callback) => {
      return callBridge("on", { event, callback: wrapCallback(callback) });
    };
    var emitPublic = async (event, payload) => {
      let newPayload = payload;
      if ((0, serialiseBlob_1.containsBlobs)(payload)) {
        newPayload = await (0, serialiseBlob_1.serialiseBlobsInPayload)(payload);
      }
      return callBridge("emitPublic", { event, payload: newPayload });
    };
    var onPublic = (event, callback) => {
      return callBridge("onPublic", { event, callback: wrapCallback(callback) });
    };
    exports.events = {
      emit,
      on,
      emitPublic,
      onPublic
    };
  }
});

// node_modules/@forge/bridge/out/view/emitReadyEvent.js
var require_emitReadyEvent = __commonJS({
  "node_modules/@forge/bridge/out/view/emitReadyEvent.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.emitReadyEvent = void 0;
    var events_1 = require_events();
    var view_1 = require_view();
    var bridge_1 = require_bridge();
    var callBridge = (0, bridge_1.getCallBridge)();
    var EXTENSION_READY = "EXTENSION_READY";
    var emitReadyEvent = async () => {
      const context = await view_1.view.getContext();
      await events_1.events.emit(EXTENSION_READY, {
        localId: context.localId
      });
      try {
        await callBridge("emitReadyEvent");
      } catch {
      }
    };
    exports.emitReadyEvent = emitReadyEvent;
  }
});

// node_modules/iframe-resizer/js/iframeResizer.js
var require_iframeResizer = __commonJS({
  "node_modules/iframe-resizer/js/iframeResizer.js"(exports, module) {
    console.info(`
IFRAME-RESIZER

Iframe-Resizer 5 is now available via the following two packages:

 * @iframe-resizer/parent
 * @iframe-resizer/child

Additionally their are also new versions of iframe-resizer for React, Vue, and jQuery.

Version 5 of iframe-resizer has been extensively rewritten to use modern browser APIs, which has enabled significantly better performance and greater accuracy in the detection of content resizing events.

Please see https://iframe-resizer.com/upgrade for more details.
`);
    (function(undefined2) {
      if (typeof window === "undefined") return;
      var count = 0, destroyObserver, logEnabled = false, hiddenCheckEnabled = false, msgHeader = "message", msgHeaderLen = msgHeader.length, msgId = "[iFrameSizer]", msgIdLen = msgId.length, pagePosition = null, requestAnimationFrame2 = window.requestAnimationFrame, resetRequiredMethods = Object.freeze({
        max: 1,
        scroll: 1,
        bodyScroll: 1,
        documentElementScroll: 1
      }), settings = {}, timer = null, defaults = Object.freeze({
        autoResize: true,
        bodyBackground: null,
        bodyMargin: null,
        bodyMarginV1: 8,
        bodyPadding: null,
        checkOrigin: true,
        inPageLinks: false,
        enablePublicMethods: true,
        heightCalculationMethod: "bodyOffset",
        id: "iFrameResizer",
        interval: 32,
        license: "1jqr0si6pnt",
        log: false,
        maxHeight: Infinity,
        maxWidth: Infinity,
        minHeight: 0,
        minWidth: 0,
        mouseEvents: true,
        resizeFrom: "parent",
        scrolling: false,
        sizeHeight: true,
        sizeWidth: false,
        warningTimeout: 5e3,
        tolerance: 0,
        widthCalculationMethod: "scroll",
        onClose: function() {
          return true;
        },
        onClosed: function() {
        },
        onInit: function() {
        },
        onMessage: function() {
          warn("onMessage function not defined");
        },
        onMouseEnter: function() {
        },
        onMouseLeave: function() {
        },
        onResized: function() {
        },
        onScroll: function() {
          return true;
        }
      });
      function getMutationObserver() {
        return window.MutationObserver || window.WebKitMutationObserver || window.MozMutationObserver;
      }
      function addEventListener(el2, evt, func) {
        el2.addEventListener(evt, func, false);
      }
      function removeEventListener(el2, evt, func) {
        el2.removeEventListener(evt, func, false);
      }
      function setupRequestAnimationFrame() {
        var vendors = ["moz", "webkit", "o", "ms"];
        var x;
        for (x = 0; x < vendors.length && !requestAnimationFrame2; x += 1) {
          requestAnimationFrame2 = window[vendors[x] + "RequestAnimationFrame"];
        }
        if (requestAnimationFrame2) {
          requestAnimationFrame2 = requestAnimationFrame2.bind(window);
        } else {
          log("setup", "RequestAnimationFrame not supported");
        }
      }
      function getMyID(iframeId) {
        var retStr = "Host page: " + iframeId;
        if (window.top !== window.self) {
          retStr = window.parentIFrame && window.parentIFrame.getId ? window.parentIFrame.getId() + ": " + iframeId : "Nested host page: " + iframeId;
        }
        return retStr;
      }
      function formatLogHeader(iframeId) {
        return msgId + "[" + getMyID(iframeId) + "]";
      }
      function isLogEnabled(iframeId) {
        return settings[iframeId] ? settings[iframeId].log : logEnabled;
      }
      function log(iframeId, msg) {
        output("log", iframeId, msg, isLogEnabled(iframeId));
      }
      function info(iframeId, msg) {
        output("info", iframeId, msg, isLogEnabled(iframeId));
      }
      function warn(iframeId, msg) {
        output("warn", iframeId, msg, true);
      }
      function output(type, iframeId, msg, enabled) {
        if (true === enabled && "object" === typeof window.console) {
          console[type](formatLogHeader(iframeId), msg);
        }
      }
      function iFrameListener(event) {
        function resizeIFrame() {
          function resize() {
            setSize(messageData);
            setPagePosition(iframeId);
            on("onResized", messageData);
          }
          ensureInRange("Height");
          ensureInRange("Width");
          syncResize(resize, messageData, "init");
        }
        function processMsg() {
          var data = msg.slice(msgIdLen).split(":");
          var height = data[1] ? parseInt(data[1], 10) : 0;
          var iframe = settings[data[0]] && settings[data[0]].iframe;
          var compStyle = getComputedStyle(iframe);
          return {
            iframe,
            id: data[0],
            height: height + getPaddingEnds(compStyle) + getBorderEnds(compStyle),
            width: data[2],
            type: data[3]
          };
        }
        function getPaddingEnds(compStyle) {
          if (compStyle.boxSizing !== "border-box") {
            return 0;
          }
          var top = compStyle.paddingTop ? parseInt(compStyle.paddingTop, 10) : 0;
          var bot = compStyle.paddingBottom ? parseInt(compStyle.paddingBottom, 10) : 0;
          return top + bot;
        }
        function getBorderEnds(compStyle) {
          if (compStyle.boxSizing !== "border-box") {
            return 0;
          }
          var top = compStyle.borderTopWidth ? parseInt(compStyle.borderTopWidth, 10) : 0;
          var bot = compStyle.borderBottomWidth ? parseInt(compStyle.borderBottomWidth, 10) : 0;
          return top + bot;
        }
        function ensureInRange(Dimension) {
          var max = Number(settings[iframeId]["max" + Dimension]), min = Number(settings[iframeId]["min" + Dimension]), dimension = Dimension.toLowerCase(), size = Number(messageData[dimension]);
          log(iframeId, "Checking " + dimension + " is in range " + min + "-" + max);
          if (size < min) {
            size = min;
            log(iframeId, "Set " + dimension + " to min value");
          }
          if (size > max) {
            size = max;
            log(iframeId, "Set " + dimension + " to max value");
          }
          messageData[dimension] = "" + size;
        }
        function isMessageFromIFrame() {
          function checkAllowedOrigin() {
            function checkList() {
              var i = 0, retCode = false;
              log(
                iframeId,
                "Checking connection is from allowed list of origins: " + checkOrigin
              );
              for (; i < checkOrigin.length; i++) {
                if (checkOrigin[i] === origin) {
                  retCode = true;
                  break;
                }
              }
              return retCode;
            }
            function checkSingle() {
              var remoteHost = settings[iframeId] && settings[iframeId].remoteHost;
              log(iframeId, "Checking connection is from: " + remoteHost);
              return origin === remoteHost;
            }
            return checkOrigin.constructor === Array ? checkList() : checkSingle();
          }
          var origin = event.origin, checkOrigin = settings[iframeId] && settings[iframeId].checkOrigin;
          if (checkOrigin && "" + origin !== "null" && !checkAllowedOrigin()) {
            throw new Error(
              "Unexpected message received from: " + origin + " for " + messageData.iframe.id + ". Message was: " + event.data + ". This error can be disabled by setting the checkOrigin: false option or by providing of array of trusted domains."
            );
          }
          return true;
        }
        function isMessageForUs() {
          return msgId === ("" + msg).slice(0, msgIdLen) && msg.slice(msgIdLen).split(":")[0] in settings;
        }
        function isMessageFromMetaParent() {
          var retCode = messageData.type in { true: 1, false: 1, undefined: 1 };
          if (retCode) {
            log(iframeId, "Ignoring init message from meta parent page");
          }
          return retCode;
        }
        function getMsgBody(offset) {
          return msg.slice(msg.indexOf(":") + msgHeaderLen + offset);
        }
        function forwardMsgFromIFrame(msgBody) {
          log(
            iframeId,
            "onMessage passed: {iframe: " + messageData.iframe.id + ", message: " + msgBody + "}"
          );
          on("onMessage", {
            iframe: messageData.iframe,
            message: JSON.parse(msgBody)
          });
          log(iframeId, "--");
        }
        function getPageInfo() {
          var bodyPosition = document.body.getBoundingClientRect(), iFramePosition = messageData.iframe.getBoundingClientRect();
          return JSON.stringify({
            iframeHeight: iFramePosition.height,
            iframeWidth: iFramePosition.width,
            clientHeight: Math.max(
              document.documentElement.clientHeight,
              window.innerHeight || 0
            ),
            clientWidth: Math.max(
              document.documentElement.clientWidth,
              window.innerWidth || 0
            ),
            offsetTop: parseInt(iFramePosition.top - bodyPosition.top, 10),
            offsetLeft: parseInt(iFramePosition.left - bodyPosition.left, 10),
            scrollTop: window.pageYOffset,
            scrollLeft: window.pageXOffset,
            documentHeight: document.documentElement.clientHeight,
            documentWidth: document.documentElement.clientWidth,
            windowHeight: window.innerHeight,
            windowWidth: window.innerWidth
          });
        }
        function sendPageInfoToIframe(iframe, iframeId2) {
          function debouncedTrigger() {
            trigger("Send Page Info", "pageInfo:" + getPageInfo(), iframe, iframeId2);
          }
          debounceFrameEvents(debouncedTrigger, 32, iframeId2);
        }
        function startPageInfoMonitor() {
          function setListener(type, func) {
            function sendPageInfo() {
              if (settings[id]) {
                sendPageInfoToIframe(settings[id].iframe, id);
              } else {
                stop();
              }
            }
            ;
            ["scroll", "resize"].forEach(function(evt) {
              log(id, type + evt + " listener for sendPageInfo");
              func(window, evt, sendPageInfo);
            });
          }
          function stop() {
            setListener("Remove ", removeEventListener);
          }
          function start() {
            setListener("Add ", addEventListener);
          }
          var id = iframeId;
          start();
          if (settings[id]) {
            settings[id].stopPageInfo = stop;
          }
        }
        function stopPageInfoMonitor() {
          if (settings[iframeId] && settings[iframeId].stopPageInfo) {
            settings[iframeId].stopPageInfo();
            delete settings[iframeId].stopPageInfo;
          }
        }
        function checkIFrameExists() {
          var retBool = true;
          if (null === messageData.iframe) {
            warn(iframeId, "IFrame (" + messageData.id + ") not found");
            retBool = false;
          }
          return retBool;
        }
        function getElementPosition(target) {
          var iFramePosition = target.getBoundingClientRect();
          getPagePosition(iframeId);
          return {
            x: Math.floor(Number(iFramePosition.left) + Number(pagePosition.x)),
            y: Math.floor(Number(iFramePosition.top) + Number(pagePosition.y))
          };
        }
        function scrollRequestFromChild(addOffset) {
          function reposition() {
            pagePosition = newPosition;
            scrollTo();
            log(iframeId, "--");
          }
          function calcOffset() {
            return {
              x: Number(messageData.width) + offset.x,
              y: Number(messageData.height) + offset.y
            };
          }
          function scrollParent() {
            if (window.parentIFrame) {
              window.parentIFrame["scrollTo" + (addOffset ? "Offset" : "")](
                newPosition.x,
                newPosition.y
              );
            } else {
              warn(
                iframeId,
                "Unable to scroll to requested position, window.parentIFrame not found"
              );
            }
          }
          var offset = addOffset ? getElementPosition(messageData.iframe) : { x: 0, y: 0 }, newPosition = calcOffset();
          log(
            iframeId,
            "Reposition requested from iFrame (offset x:" + offset.x + " y:" + offset.y + ")"
          );
          if (window.top === window.self) {
            reposition();
          } else {
            scrollParent();
          }
        }
        function scrollTo() {
          if (false === on("onScroll", pagePosition)) {
            unsetPagePosition();
          } else {
            setPagePosition(iframeId);
          }
        }
        function findTarget(location) {
          function jumpToTarget() {
            var jumpPosition = getElementPosition(target);
            log(
              iframeId,
              "Moving to in page link (#" + hash + ") at x: " + jumpPosition.x + " y: " + jumpPosition.y
            );
            pagePosition = {
              x: jumpPosition.x,
              y: jumpPosition.y
            };
            scrollTo();
            log(iframeId, "--");
          }
          function jumpToParent() {
            if (window.parentIFrame) {
              window.parentIFrame.moveToAnchor(hash);
            } else {
              log(
                iframeId,
                "In page link #" + hash + " not found and window.parentIFrame not found"
              );
            }
          }
          var hash = location.split("#")[1] || "", hashData = decodeURIComponent(hash), target = document.getElementById(hashData) || document.getElementsByName(hashData)[0];
          if (target) {
            jumpToTarget();
          } else if (window.top === window.self) {
            log(iframeId, "In page link #" + hash + " not found");
          } else {
            jumpToParent();
          }
        }
        function onMouse(event2) {
          var mousePos = {};
          if (Number(messageData.width) === 0 && Number(messageData.height) === 0) {
            var data = getMsgBody(9).split(":");
            mousePos = {
              x: data[1],
              y: data[0]
            };
          } else {
            mousePos = {
              x: messageData.width,
              y: messageData.height
            };
          }
          on(event2, {
            iframe: messageData.iframe,
            screenX: Number(mousePos.x),
            screenY: Number(mousePos.y),
            type: messageData.type
          });
        }
        function on(funcName, val) {
          return chkEvent(iframeId, funcName, val);
        }
        function actionMsg() {
          if (settings[iframeId] && settings[iframeId].firstRun) firstRun();
          switch (messageData.type) {
            case "close": {
              closeIFrame(messageData.iframe);
              break;
            }
            case "message": {
              forwardMsgFromIFrame(getMsgBody(6));
              break;
            }
            case "mouseenter": {
              onMouse("onMouseEnter");
              break;
            }
            case "mouseleave": {
              onMouse("onMouseLeave");
              break;
            }
            case "autoResize": {
              settings[iframeId].autoResize = JSON.parse(getMsgBody(9));
              break;
            }
            case "scrollTo": {
              scrollRequestFromChild(false);
              break;
            }
            case "scrollToOffset": {
              scrollRequestFromChild(true);
              break;
            }
            case "pageInfo": {
              sendPageInfoToIframe(
                settings[iframeId] && settings[iframeId].iframe,
                iframeId
              );
              startPageInfoMonitor();
              break;
            }
            case "pageInfoStop": {
              stopPageInfoMonitor();
              break;
            }
            case "inPageLink": {
              findTarget(getMsgBody(9));
              break;
            }
            case "reset": {
              resetIFrame(messageData);
              break;
            }
            case "init": {
              resizeIFrame();
              on("onInit", messageData.iframe);
              break;
            }
            default: {
              if (Number(messageData.width) === 0 && Number(messageData.height) === 0) {
                warn(
                  "Unsupported message received (" + messageData.type + "), this is likely due to the iframe containing a later version of iframe-resizer than the parent page"
                );
              } else {
                resizeIFrame();
              }
            }
          }
        }
        function hasSettings(iframeId2) {
          var retBool = true;
          if (!settings[iframeId2]) {
            retBool = false;
            warn(
              messageData.type + " No settings for " + iframeId2 + ". Message was: " + msg
            );
          }
          return retBool;
        }
        function iFrameReadyMsgReceived() {
          for (var iframeId2 in settings) {
            trigger(
              "iFrame requested init",
              createOutgoingMsg(iframeId2),
              settings[iframeId2].iframe,
              iframeId2
            );
          }
        }
        function firstRun() {
          if (settings[iframeId]) {
            settings[iframeId].firstRun = false;
          }
        }
        var msg = event.data, messageData = {}, iframeId = null;
        if ("[iFrameResizerChild]Ready" === msg) {
          iFrameReadyMsgReceived();
        } else if (isMessageForUs()) {
          messageData = processMsg();
          iframeId = messageData.id;
          if (settings[iframeId]) {
            settings[iframeId].loaded = true;
          }
          if (!isMessageFromMetaParent() && hasSettings(iframeId)) {
            log(iframeId, "Received: " + msg);
            if (checkIFrameExists() && isMessageFromIFrame()) {
              actionMsg();
            }
          }
        } else {
          info(iframeId, "Ignored: " + msg);
        }
      }
      function chkEvent(iframeId, funcName, val) {
        var func = null, retVal = null;
        if (settings[iframeId]) {
          func = settings[iframeId][funcName];
          if ("function" === typeof func) {
            retVal = func(val);
          } else {
            throw new TypeError(
              funcName + " on iFrame[" + iframeId + "] is not a function"
            );
          }
        }
        return retVal;
      }
      function removeIframeListeners(iframe) {
        var iframeId = iframe.id;
        delete settings[iframeId];
      }
      function closeIFrame(iframe) {
        var iframeId = iframe.id;
        if (chkEvent(iframeId, "onClose", iframeId) === false) {
          log(iframeId, "Close iframe cancelled by onClose event");
          return;
        }
        log(iframeId, "Removing iFrame: " + iframeId);
        try {
          if (iframe.parentNode) {
            iframe.parentNode.removeChild(iframe);
          }
        } catch (error) {
          warn(error);
        }
        chkEvent(iframeId, "onClosed", iframeId);
        log(iframeId, "--");
        removeIframeListeners(iframe);
        if (destroyObserver) {
          destroyObserver.disconnect();
          destroyObserver = null;
        }
      }
      function getPagePosition(iframeId) {
        if (null === pagePosition) {
          pagePosition = {
            x: window.pageXOffset === undefined2 ? document.documentElement.scrollLeft : window.pageXOffset,
            y: window.pageYOffset === undefined2 ? document.documentElement.scrollTop : window.pageYOffset
          };
          log(
            iframeId,
            "Get page position: " + pagePosition.x + "," + pagePosition.y
          );
        }
      }
      function setPagePosition(iframeId) {
        if (null !== pagePosition) {
          window.scrollTo(pagePosition.x, pagePosition.y);
          log(
            iframeId,
            "Set page position: " + pagePosition.x + "," + pagePosition.y
          );
          unsetPagePosition();
        }
      }
      function unsetPagePosition() {
        pagePosition = null;
      }
      function resetIFrame(messageData) {
        function reset() {
          setSize(messageData);
          trigger("reset", "reset", messageData.iframe, messageData.id);
        }
        log(
          messageData.id,
          "Size reset requested by " + ("init" === messageData.type ? "host page" : "iFrame")
        );
        getPagePosition(messageData.id);
        syncResize(reset, messageData, "reset");
      }
      function setSize(messageData) {
        function setDimension(dimension) {
          if (!messageData.id) {
            log("undefined", "messageData id not set");
            return;
          }
          messageData.iframe.style[dimension] = messageData[dimension] + "px";
          log(
            messageData.id,
            "IFrame (" + iframeId + ") " + dimension + " set to " + messageData[dimension] + "px"
          );
        }
        function chkZero(dimension) {
          if (!hiddenCheckEnabled && "0" === messageData[dimension]) {
            hiddenCheckEnabled = true;
            log(iframeId, "Hidden iFrame detected, creating visibility listener");
            fixHiddenIFrames();
          }
        }
        function processDimension(dimension) {
          setDimension(dimension);
          chkZero(dimension);
        }
        var iframeId = messageData.iframe.id;
        if (settings[iframeId]) {
          if (settings[iframeId].sizeHeight) {
            processDimension("height");
          }
          if (settings[iframeId].sizeWidth) {
            processDimension("width");
          }
        }
      }
      function syncResize(func, messageData, doNotSync) {
        if (doNotSync !== messageData.type && requestAnimationFrame2 && // including check for jasmine because had trouble getting spy to work in unit test using requestAnimationFrame
        !window.jasmine) {
          log(messageData.id, "Requesting animation frame");
          requestAnimationFrame2(func);
        } else {
          func();
        }
      }
      function trigger(calleeMsg, msg, iframe, id, noResponseWarning) {
        function postMessageToIFrame() {
          var target = settings[id] && settings[id].targetOrigin;
          log(
            id,
            "[" + calleeMsg + "] Sending msg to iframe[" + id + "] (" + msg + ") targetOrigin: " + target
          );
          iframe.contentWindow.postMessage(msgId + msg, target);
        }
        function iFrameNotFound() {
          warn(id, "[" + calleeMsg + "] IFrame(" + id + ") not found");
        }
        function chkAndSend() {
          if (iframe && "contentWindow" in iframe && null !== iframe.contentWindow) {
            postMessageToIFrame();
          } else {
            iFrameNotFound();
          }
        }
        function warnOnNoResponse() {
          function warning() {
            if (settings[id] && !settings[id].loaded && !errorShown) {
              errorShown = true;
              warn(
                id,
                "IFrame has not responded within " + settings[id].warningTimeout / 1e3 + " seconds. Check iFrameResizer.contentWindow.js has been loaded in iFrame. This message can be ignored if everything is working, or you can set the warningTimeout option to a higher value or zero to suppress this warning."
              );
            }
          }
          if (!!noResponseWarning && settings[id] && !!settings[id].warningTimeout) {
            settings[id].msgTimeout = setTimeout(
              warning,
              settings[id].warningTimeout
            );
          }
        }
        var errorShown = false;
        id = id || iframe.id;
        if (settings[id]) {
          chkAndSend();
          warnOnNoResponse();
        }
      }
      function createOutgoingMsg(iframeId) {
        return iframeId + ":" + settings[iframeId].bodyMarginV1 + ":" + settings[iframeId].sizeWidth + ":" + settings[iframeId].log + ":" + settings[iframeId].interval + ":" + settings[iframeId].enablePublicMethods + ":" + settings[iframeId].autoResize + ":" + settings[iframeId].bodyMargin + ":" + settings[iframeId].heightCalculationMethod + ":" + settings[iframeId].bodyBackground + ":" + settings[iframeId].bodyPadding + ":" + settings[iframeId].tolerance + ":" + settings[iframeId].inPageLinks + ":" + settings[iframeId].resizeFrom + ":" + settings[iframeId].widthCalculationMethod + ":" + settings[iframeId].mouseEvents;
      }
      function isNumber(value) {
        return typeof value === "number";
      }
      function setupIFrame(iframe, options) {
        function setLimits() {
          function addStyle(style) {
            var styleValue = settings[iframeId][style];
            if (Infinity !== styleValue && 0 !== styleValue) {
              iframe.style[style] = isNumber(styleValue) ? styleValue + "px" : styleValue;
              log(iframeId, "Set " + style + " = " + iframe.style[style]);
            }
          }
          function chkMinMax(dimension) {
            if (settings[iframeId]["min" + dimension] > settings[iframeId]["max" + dimension]) {
              throw new Error(
                "Value for min" + dimension + " can not be greater than max" + dimension
              );
            }
          }
          chkMinMax("Height");
          chkMinMax("Width");
          addStyle("maxHeight");
          addStyle("minHeight");
          addStyle("maxWidth");
          addStyle("minWidth");
        }
        function newId() {
          var id = options && options.id || defaults.id + count++;
          if (null !== document.getElementById(id)) {
            id += count++;
          }
          return id;
        }
        function ensureHasId(iframeId2) {
          if (typeof iframeId2 !== "string") {
            throw new TypeError("Invaild id for iFrame. Expected String");
          }
          if ("" === iframeId2) {
            iframe.id = iframeId2 = newId();
            logEnabled = (options || {}).log;
            log(
              iframeId2,
              "Added missing iframe ID: " + iframeId2 + " (" + iframe.src + ")"
            );
          }
          return iframeId2;
        }
        function setScrolling() {
          log(
            iframeId,
            "IFrame scrolling " + (settings[iframeId] && settings[iframeId].scrolling ? "enabled" : "disabled") + " for " + iframeId
          );
          iframe.style.overflow = false === (settings[iframeId] && settings[iframeId].scrolling) ? "hidden" : "auto";
          switch (settings[iframeId] && settings[iframeId].scrolling) {
            case "omit": {
              break;
            }
            case true: {
              iframe.scrolling = "yes";
              break;
            }
            case false: {
              iframe.scrolling = "no";
              break;
            }
            default: {
              iframe.scrolling = settings[iframeId] ? settings[iframeId].scrolling : "no";
            }
          }
        }
        function setupBodyMarginValues() {
          if ("number" === typeof (settings[iframeId] && settings[iframeId].bodyMargin) || "0" === (settings[iframeId] && settings[iframeId].bodyMargin)) {
            settings[iframeId].bodyMarginV1 = settings[iframeId].bodyMargin;
            settings[iframeId].bodyMargin = "" + settings[iframeId].bodyMargin + "px";
          }
        }
        function checkReset() {
          var firstRun = settings[iframeId] && settings[iframeId].firstRun, resetRequertMethod = settings[iframeId] && settings[iframeId].heightCalculationMethod in resetRequiredMethods;
          if (!firstRun && resetRequertMethod) {
            resetIFrame({ iframe, height: 0, width: 0, type: "init" });
          }
        }
        function setupIFrameObject() {
          if (settings[iframeId]) {
            settings[iframeId].iframe.iFrameResizer = {
              close: closeIFrame.bind(null, settings[iframeId].iframe),
              removeListeners: removeIframeListeners.bind(
                null,
                settings[iframeId].iframe
              ),
              resize: trigger.bind(
                null,
                "Window resize",
                "resize",
                settings[iframeId].iframe
              ),
              moveToAnchor: function(anchor) {
                trigger(
                  "Move to anchor",
                  "moveToAnchor:" + anchor,
                  settings[iframeId].iframe,
                  iframeId
                );
              },
              sendMessage: function(message) {
                message = JSON.stringify(message);
                trigger(
                  "Send Message",
                  "message:" + message,
                  settings[iframeId].iframe,
                  iframeId
                );
              }
            };
          }
        }
        function init(msg) {
          function iFrameLoaded() {
            trigger("iFrame.onload", msg, iframe, undefined2, true);
            checkReset();
          }
          function createDestroyObserver(MutationObserver2) {
            if (!iframe.parentNode) {
              return null;
            }
            var destroyObserver2 = new MutationObserver2(function(mutations) {
              mutations.forEach(function(mutation) {
                var removedNodes = Array.prototype.slice.call(mutation.removedNodes);
                removedNodes.forEach(function(removedNode) {
                  if (removedNode === iframe) {
                    closeIFrame(iframe);
                  }
                });
              });
            });
            destroyObserver2.observe(iframe.parentNode, {
              childList: true
            });
            return destroyObserver2;
          }
          var MutationObserver = getMutationObserver();
          if (MutationObserver) {
            destroyObserver = createDestroyObserver(MutationObserver);
          }
          addEventListener(iframe, "load", iFrameLoaded);
          trigger("init", msg, iframe, undefined2, true);
        }
        function checkOptions(options2) {
          if ("object" !== typeof options2) {
            throw new TypeError("Options is not an object");
          }
        }
        function copyOptions(options2) {
          for (var option in defaults) {
            if (Object.prototype.hasOwnProperty.call(defaults, option)) {
              settings[iframeId][option] = Object.prototype.hasOwnProperty.call(
                options2,
                option
              ) ? options2[option] : defaults[option];
            }
          }
        }
        function getTargetOrigin(remoteHost) {
          return "" === remoteHost || null !== remoteHost.match(/^(about:blank|javascript:|file:\/\/)/) ? "*" : remoteHost;
        }
        function depricate(key) {
          var splitName = key.split("Callback");
          if (splitName.length === 2) {
            var name = "on" + splitName[0].charAt(0).toUpperCase() + splitName[0].slice(1);
            this[name] = this[key];
            delete this[key];
            warn(
              iframeId,
              "Deprecated: '" + key + "' has been renamed '" + name + "'. The old method will be removed in the next major version."
            );
          }
        }
        function processOptions(options2) {
          options2 = options2 || {};
          settings[iframeId] = /* @__PURE__ */ Object.create(null);
          settings[iframeId].iframe = iframe;
          settings[iframeId].firstRun = true;
          settings[iframeId].remoteHost = iframe.src && iframe.src.split("/").slice(0, 3).join("/");
          checkOptions(options2);
          Object.keys(options2).forEach(depricate, options2);
          copyOptions(options2);
          if (settings[iframeId]) {
            settings[iframeId].targetOrigin = true === settings[iframeId].checkOrigin ? getTargetOrigin(settings[iframeId].remoteHost) : "*";
          }
        }
        function beenHere() {
          return iframeId in settings && "iFrameResizer" in iframe;
        }
        var iframeId = ensureHasId(iframe.id);
        if (beenHere()) {
          warn(iframeId, "Ignored iFrame, already setup.");
        } else {
          processOptions(options);
          setScrolling();
          setLimits();
          setupBodyMarginValues();
          init(createOutgoingMsg(iframeId));
          setupIFrameObject();
        }
      }
      function debouce(fn, time) {
        if (null === timer) {
          timer = setTimeout(function() {
            timer = null;
            fn();
          }, time);
        }
      }
      var frameTimer = {};
      function debounceFrameEvents(fn, time, frameId) {
        if (!frameTimer[frameId]) {
          frameTimer[frameId] = setTimeout(function() {
            frameTimer[frameId] = null;
            fn();
          }, time);
        }
      }
      function fixHiddenIFrames() {
        function checkIFrames() {
          function checkIFrame(settingId) {
            function chkDimension(dimension) {
              return "0px" === (settings[settingId] && settings[settingId].iframe.style[dimension]);
            }
            function isVisible(el2) {
              return null !== el2.offsetParent;
            }
            if (settings[settingId] && isVisible(settings[settingId].iframe) && (chkDimension("height") || chkDimension("width"))) {
              trigger(
                "Visibility change",
                "resize",
                settings[settingId].iframe,
                settingId
              );
            }
          }
          Object.keys(settings).forEach(function(key) {
            checkIFrame(key);
          });
        }
        function mutationObserved(mutations) {
          log(
            "window",
            "Mutation observed: " + mutations[0].target + " " + mutations[0].type
          );
          debouce(checkIFrames, 16);
        }
        function createMutationObserver() {
          var target = document.querySelector("body"), config = {
            attributes: true,
            attributeOldValue: false,
            characterData: true,
            characterDataOldValue: false,
            childList: true,
            subtree: true
          }, observer = new MutationObserver(mutationObserved);
          observer.observe(target, config);
        }
        var MutationObserver = getMutationObserver();
        if (MutationObserver) {
          createMutationObserver();
        }
      }
      function resizeIFrames(event) {
        function resize() {
          sendTriggerMsg("Window " + event, "resize");
        }
        log("window", "Trigger event: " + event);
        debouce(resize, 16);
      }
      function tabVisible() {
        function resize() {
          sendTriggerMsg("Tab Visible", "resize");
        }
        if ("hidden" !== document.visibilityState) {
          log("document", "Trigger event: Visibility change");
          debouce(resize, 16);
        }
      }
      function sendTriggerMsg(eventName, event) {
        function isIFrameResizeEnabled(iframeId) {
          return settings[iframeId] && "parent" === settings[iframeId].resizeFrom && settings[iframeId].autoResize && !settings[iframeId].firstRun;
        }
        Object.keys(settings).forEach(function(iframeId) {
          if (isIFrameResizeEnabled(iframeId)) {
            trigger(eventName, event, settings[iframeId].iframe, iframeId);
          }
        });
      }
      function setupEventListeners() {
        addEventListener(window, "message", iFrameListener);
        addEventListener(window, "resize", function() {
          resizeIFrames("resize");
        });
        addEventListener(document, "visibilitychange", tabVisible);
        addEventListener(document, "-webkit-visibilitychange", tabVisible);
      }
      function factory() {
        function init(options, element) {
          function chkType() {
            if (!element.tagName) {
              throw new TypeError("Object is not a valid DOM element");
            } else if ("IFRAME" !== element.tagName.toUpperCase()) {
              throw new TypeError(
                "Expected <IFRAME> tag, found <" + element.tagName + ">"
              );
            }
          }
          if (element) {
            chkType();
            setupIFrame(element, options);
            iFrames.push(element);
          }
        }
        function warnDeprecatedOptions(options) {
          if (options && options.enablePublicMethods) {
            warn(
              "enablePublicMethods option has been removed, public methods are now always available in the iFrame"
            );
          }
        }
        var iFrames;
        setupRequestAnimationFrame();
        setupEventListeners();
        return function iFrameResizeF(options, target) {
          iFrames = [];
          warnDeprecatedOptions(options);
          switch (typeof target) {
            case "undefined":
            case "string": {
              Array.prototype.forEach.call(
                document.querySelectorAll(target || "iframe"),
                init.bind(undefined2, options)
              );
              break;
            }
            case "object": {
              init(options, target);
              break;
            }
            default: {
              throw new TypeError("Unexpected data type (" + typeof target + ")");
            }
          }
          return iFrames;
        };
      }
      function createJQueryPublicMethod($) {
        if (!$.fn) {
          info("", "Unable to bind to jQuery, it is not fully loaded.");
        } else if (!$.fn.iFrameResize) {
          $.fn.iFrameResize = function $iFrameResizeF(options) {
            function init(index, element) {
              setupIFrame(element, options);
            }
            return this.filter("iframe").each(init).end();
          };
        }
      }
      if (window.jQuery !== undefined2) {
        createJQueryPublicMethod(window.jQuery);
      }
      if (typeof define === "function" && define.amd) {
        define([], factory);
      } else if (typeof module === "object" && typeof module.exports === "object") {
        module.exports = factory();
      }
      window.iFrameResize = window.iFrameResize || factory();
    })();
  }
});

// node_modules/iframe-resizer/js/iframeResizer.contentWindow.js
var require_iframeResizer_contentWindow = __commonJS({
  "node_modules/iframe-resizer/js/iframeResizer.contentWindow.js"(exports, module) {
    (function(undefined2) {
      if (typeof window === "undefined") return;
      var autoResize = true, base = 10, bodyBackground = "", bodyMargin = 0, bodyMarginStr = "", bodyObserver = null, bodyPadding = "", calculateWidth = false, doubleEventList = { resize: 1, click: 1 }, eventCancelTimer = 128, firstRun = true, height = 1, heightCalcModeDefault = "bodyOffset", heightCalcMode = heightCalcModeDefault, initLock = true, initMsg = "", inPageLinks = {}, interval = 32, intervalTimer = null, logging = false, mouseEvents = false, msgID = "[iFrameSizer]", msgIdLen = msgID.length, myID = "", resetRequiredMethods = {
        max: 1,
        min: 1,
        bodyScroll: 1,
        documentElementScroll: 1
      }, resizeFrom = "child", sendPermit = true, target = window.parent, targetOriginDefault = "*", tolerance = 0, triggerLocked = false, triggerLockedTimer = null, throttledTimer = 16, width = 1, widthCalcModeDefault = "scroll", widthCalcMode = widthCalcModeDefault, win = window, onMessage = function() {
        warn("onMessage function not defined");
      }, onReady = function() {
      }, onPageInfo = function() {
      }, customCalcMethods = {
        height: function() {
          warn("Custom height calculation function not defined");
          return document.documentElement.offsetHeight;
        },
        width: function() {
          warn("Custom width calculation function not defined");
          return document.body.scrollWidth;
        }
      }, eventHandlersByName = {}, passiveSupported = false;
      function noop() {
      }
      try {
        var options = Object.create(
          {},
          {
            passive: {
              // eslint-disable-next-line getter-return
              get: function() {
                passiveSupported = true;
              }
            }
          }
        );
        window.addEventListener("test", noop, options);
        window.removeEventListener("test", noop, options);
      } catch (error) {
      }
      function addEventListener(el2, evt, func, options2) {
        el2.addEventListener(evt, func, passiveSupported ? options2 || {} : false);
      }
      function removeEventListener(el2, evt, func) {
        el2.removeEventListener(evt, func, false);
      }
      function capitalizeFirstLetter(string) {
        return string.charAt(0).toUpperCase() + string.slice(1);
      }
      function throttle(func) {
        var context, args, result, timeout = null, previous = 0, later = function() {
          previous = Date.now();
          timeout = null;
          result = func.apply(context, args);
          if (!timeout) {
            context = args = null;
          }
        };
        return function() {
          var now = Date.now();
          if (!previous) {
            previous = now;
          }
          var remaining = throttledTimer - (now - previous);
          context = this;
          args = arguments;
          if (remaining <= 0 || remaining > throttledTimer) {
            if (timeout) {
              clearTimeout(timeout);
              timeout = null;
            }
            previous = now;
            result = func.apply(context, args);
            if (!timeout) {
              context = args = null;
            }
          } else if (!timeout) {
            timeout = setTimeout(later, remaining);
          }
          return result;
        };
      }
      function formatLogMsg(msg) {
        return msgID + "[" + myID + "] " + msg;
      }
      function log(msg) {
        if (logging && "object" === typeof window.console) {
          console.log(formatLogMsg(msg));
        }
      }
      function warn(msg) {
        if ("object" === typeof window.console) {
          console.warn(formatLogMsg(msg));
        }
      }
      function init() {
        readDataFromParent();
        log("Initialising iFrame (" + window.location.href + ")");
        readDataFromPage();
        setMargin();
        setBodyStyle("background", bodyBackground);
        setBodyStyle("padding", bodyPadding);
        injectClearFixIntoBodyElement();
        checkHeightMode();
        checkWidthMode();
        stopInfiniteResizingOfIFrame();
        setupPublicMethods();
        setupMouseEvents();
        startEventListeners();
        inPageLinks = setupInPageLinks();
        sendSize("init", "Init message from host page");
        onReady();
      }
      function readDataFromParent() {
        function strBool(str) {
          return "true" === str;
        }
        var data = initMsg.slice(msgIdLen).split(":");
        myID = data[0];
        bodyMargin = undefined2 === data[1] ? bodyMargin : Number(data[1]);
        calculateWidth = undefined2 === data[2] ? calculateWidth : strBool(data[2]);
        logging = undefined2 === data[3] ? logging : strBool(data[3]);
        interval = undefined2 === data[4] ? interval : Number(data[4]);
        autoResize = undefined2 === data[6] ? autoResize : strBool(data[6]);
        bodyMarginStr = data[7];
        heightCalcMode = undefined2 === data[8] ? heightCalcMode : data[8];
        bodyBackground = data[9];
        bodyPadding = data[10];
        tolerance = undefined2 === data[11] ? tolerance : Number(data[11]);
        inPageLinks.enable = undefined2 === data[12] ? false : strBool(data[12]);
        resizeFrom = undefined2 === data[13] ? resizeFrom : data[13];
        widthCalcMode = undefined2 === data[14] ? widthCalcMode : data[14];
        mouseEvents = undefined2 === data[15] ? mouseEvents : strBool(data[15]);
      }
      function depricate(key) {
        var splitName = key.split("Callback");
        if (splitName.length === 2) {
          var name = "on" + splitName[0].charAt(0).toUpperCase() + splitName[0].slice(1);
          this[name] = this[key];
          delete this[key];
          warn(
            "Deprecated: '" + key + "' has been renamed '" + name + "'. The old method will be removed in the next major version."
          );
        }
      }
      function readDataFromPage() {
        function readData() {
          var data = window.iFrameResizer;
          log("Reading data from page: " + JSON.stringify(data));
          Object.keys(data).forEach(depricate, data);
          onMessage = "onMessage" in data ? data.onMessage : onMessage;
          onReady = "onReady" in data ? data.onReady : onReady;
          targetOriginDefault = "targetOrigin" in data ? data.targetOrigin : targetOriginDefault;
          heightCalcMode = "heightCalculationMethod" in data ? data.heightCalculationMethod : heightCalcMode;
          widthCalcMode = "widthCalculationMethod" in data ? data.widthCalculationMethod : widthCalcMode;
        }
        function setupCustomCalcMethods(calcMode, calcFunc) {
          if ("function" === typeof calcMode) {
            log("Setup custom " + calcFunc + "CalcMethod");
            customCalcMethods[calcFunc] = calcMode;
            calcMode = "custom";
          }
          return calcMode;
        }
        if ("iFrameResizer" in window && Object === window.iFrameResizer.constructor) {
          readData();
          heightCalcMode = setupCustomCalcMethods(heightCalcMode, "height");
          widthCalcMode = setupCustomCalcMethods(widthCalcMode, "width");
        }
        log("TargetOrigin for parent set to: " + targetOriginDefault);
      }
      function chkCSS(attr, value) {
        if (-1 !== value.indexOf("-")) {
          warn("Negative CSS value ignored for " + attr);
          value = "";
        }
        return value;
      }
      function setBodyStyle(attr, value) {
        if (undefined2 !== value && "" !== value && "null" !== value) {
          document.body.style[attr] = value;
          log("Body " + attr + ' set to "' + value + '"');
        }
      }
      function setMargin() {
        if (undefined2 === bodyMarginStr) {
          bodyMarginStr = bodyMargin + "px";
        }
        setBodyStyle("margin", chkCSS("margin", bodyMarginStr));
      }
      function stopInfiniteResizingOfIFrame() {
        document.documentElement.style.height = "";
        document.body.style.height = "";
        log('HTML & body height set to "auto"');
      }
      function manageTriggerEvent(options2) {
        var listener = {
          add: function(eventName) {
            function handleEvent() {
              sendSize(options2.eventName, options2.eventType);
            }
            eventHandlersByName[eventName] = handleEvent;
            addEventListener(window, eventName, handleEvent, { passive: true });
          },
          remove: function(eventName) {
            var handleEvent = eventHandlersByName[eventName];
            delete eventHandlersByName[eventName];
            removeEventListener(window, eventName, handleEvent);
          }
        };
        if (options2.eventNames && Array.prototype.map) {
          options2.eventName = options2.eventNames[0];
          options2.eventNames.map(listener[options2.method]);
        } else {
          listener[options2.method](options2.eventName);
        }
        log(
          capitalizeFirstLetter(options2.method) + " event listener: " + options2.eventType
        );
      }
      function manageEventListeners(method) {
        manageTriggerEvent({
          method,
          eventType: "Animation Start",
          eventNames: ["animationstart", "webkitAnimationStart"]
        });
        manageTriggerEvent({
          method,
          eventType: "Animation Iteration",
          eventNames: ["animationiteration", "webkitAnimationIteration"]
        });
        manageTriggerEvent({
          method,
          eventType: "Animation End",
          eventNames: ["animationend", "webkitAnimationEnd"]
        });
        manageTriggerEvent({
          method,
          eventType: "Input",
          eventName: "input"
        });
        manageTriggerEvent({
          method,
          eventType: "Mouse Up",
          eventName: "mouseup"
        });
        manageTriggerEvent({
          method,
          eventType: "Mouse Down",
          eventName: "mousedown"
        });
        manageTriggerEvent({
          method,
          eventType: "Orientation Change",
          eventName: "orientationchange"
        });
        manageTriggerEvent({
          method,
          eventType: "Print",
          eventNames: ["afterprint", "beforeprint"]
        });
        manageTriggerEvent({
          method,
          eventType: "Ready State Change",
          eventName: "readystatechange"
        });
        manageTriggerEvent({
          method,
          eventType: "Touch Start",
          eventName: "touchstart"
        });
        manageTriggerEvent({
          method,
          eventType: "Touch End",
          eventName: "touchend"
        });
        manageTriggerEvent({
          method,
          eventType: "Touch Cancel",
          eventName: "touchcancel"
        });
        manageTriggerEvent({
          method,
          eventType: "Transition Start",
          eventNames: [
            "transitionstart",
            "webkitTransitionStart",
            "MSTransitionStart",
            "oTransitionStart",
            "otransitionstart"
          ]
        });
        manageTriggerEvent({
          method,
          eventType: "Transition Iteration",
          eventNames: [
            "transitioniteration",
            "webkitTransitionIteration",
            "MSTransitionIteration",
            "oTransitionIteration",
            "otransitioniteration"
          ]
        });
        manageTriggerEvent({
          method,
          eventType: "Transition End",
          eventNames: [
            "transitionend",
            "webkitTransitionEnd",
            "MSTransitionEnd",
            "oTransitionEnd",
            "otransitionend"
          ]
        });
        if ("child" === resizeFrom) {
          manageTriggerEvent({
            method,
            eventType: "IFrame Resized",
            eventName: "resize"
          });
        }
      }
      function checkCalcMode(calcMode, calcModeDefault, modes, type) {
        if (calcModeDefault !== calcMode) {
          if (!(calcMode in modes)) {
            warn(
              calcMode + " is not a valid option for " + type + "CalculationMethod."
            );
            calcMode = calcModeDefault;
          }
          log(type + ' calculation method set to "' + calcMode + '"');
        }
        return calcMode;
      }
      function checkHeightMode() {
        heightCalcMode = checkCalcMode(
          heightCalcMode,
          heightCalcModeDefault,
          getHeight,
          "height"
        );
      }
      function checkWidthMode() {
        widthCalcMode = checkCalcMode(
          widthCalcMode,
          widthCalcModeDefault,
          getWidth,
          "width"
        );
      }
      function startEventListeners() {
        if (true === autoResize) {
          manageEventListeners("add");
          setupMutationObserver();
        } else {
          log("Auto Resize disabled");
        }
      }
      function disconnectMutationObserver() {
        if (null !== bodyObserver) {
          bodyObserver.disconnect();
        }
      }
      function stopEventListeners() {
        manageEventListeners("remove");
        disconnectMutationObserver();
        clearInterval(intervalTimer);
      }
      function injectClearFixIntoBodyElement() {
        var clearFix = document.createElement("div");
        clearFix.style.clear = "both";
        clearFix.style.display = "block";
        clearFix.style.height = "0";
        document.body.appendChild(clearFix);
      }
      function setupInPageLinks() {
        function getPagePosition() {
          return {
            x: window.pageXOffset === undefined2 ? document.documentElement.scrollLeft : window.pageXOffset,
            y: window.pageYOffset === undefined2 ? document.documentElement.scrollTop : window.pageYOffset
          };
        }
        function getElementPosition(el2) {
          var elPosition = el2.getBoundingClientRect(), pagePosition = getPagePosition();
          return {
            x: parseInt(elPosition.left, 10) + parseInt(pagePosition.x, 10),
            y: parseInt(elPosition.top, 10) + parseInt(pagePosition.y, 10)
          };
        }
        function findTarget(location) {
          function jumpToTarget(target3) {
            var jumpPosition = getElementPosition(target3);
            log(
              "Moving to in page link (#" + hash + ") at x: " + jumpPosition.x + " y: " + jumpPosition.y
            );
            sendMsg(jumpPosition.y, jumpPosition.x, "scrollToOffset");
          }
          var hash = location.split("#")[1] || location, hashData = decodeURIComponent(hash), target2 = document.getElementById(hashData) || document.getElementsByName(hashData)[0];
          if (undefined2 === target2) {
            log(
              "In page link (#" + hash + ") not found in iFrame, so sending to parent"
            );
            sendMsg(0, 0, "inPageLink", "#" + hash);
          } else {
            jumpToTarget(target2);
          }
        }
        function checkLocationHash() {
          var hash = window.location.hash;
          var href = window.location.href;
          if ("" !== hash && "#" !== hash) {
            findTarget(href);
          }
        }
        function bindAnchors() {
          function setupLink(el2) {
            function linkClicked(e) {
              e.preventDefault();
              findTarget(this.getAttribute("href"));
            }
            if ("#" !== el2.getAttribute("href")) {
              addEventListener(el2, "click", linkClicked);
            }
          }
          Array.prototype.forEach.call(
            document.querySelectorAll('a[href^="#"]'),
            setupLink
          );
        }
        function bindLocationHash() {
          addEventListener(window, "hashchange", checkLocationHash);
        }
        function initCheck() {
          setTimeout(checkLocationHash, eventCancelTimer);
        }
        function enableInPageLinks() {
          if (Array.prototype.forEach && document.querySelectorAll) {
            log("Setting up location.hash handlers");
            bindAnchors();
            bindLocationHash();
            initCheck();
          } else {
            warn(
              "In page linking not fully supported in this browser! (See README.md for IE8 workaround)"
            );
          }
        }
        if (inPageLinks.enable) {
          enableInPageLinks();
        } else {
          log("In page linking not enabled");
        }
        return {
          findTarget
        };
      }
      function setupMouseEvents() {
        if (mouseEvents !== true) return;
        function sendMouse(e) {
          sendMsg(0, 0, e.type, e.screenY + ":" + e.screenX);
        }
        function addMouseListener(evt, name) {
          log("Add event listener: " + name);
          addEventListener(window.document, evt, sendMouse);
        }
        addMouseListener("mouseenter", "Mouse Enter");
        addMouseListener("mouseleave", "Mouse Leave");
      }
      function setupPublicMethods() {
        log("Enable public methods");
        win.parentIFrame = {
          autoResize: function autoResizeF(resize) {
            if (true === resize && false === autoResize) {
              autoResize = true;
              startEventListeners();
            } else if (false === resize && true === autoResize) {
              autoResize = false;
              stopEventListeners();
            }
            sendMsg(0, 0, "autoResize", JSON.stringify(autoResize));
            return autoResize;
          },
          close: function closeF() {
            sendMsg(0, 0, "close");
          },
          getId: function getIdF() {
            return myID;
          },
          getPageInfo: function getPageInfoF(callback) {
            if ("function" === typeof callback) {
              onPageInfo = callback;
              sendMsg(0, 0, "pageInfo");
            } else {
              onPageInfo = function() {
              };
              sendMsg(0, 0, "pageInfoStop");
            }
          },
          moveToAnchor: function moveToAnchorF(hash) {
            inPageLinks.findTarget(hash);
          },
          reset: function resetF() {
            resetIFrame("parentIFrame.reset");
          },
          scrollTo: function scrollToF(x, y) {
            sendMsg(y, x, "scrollTo");
          },
          scrollToOffset: function scrollToF(x, y) {
            sendMsg(y, x, "scrollToOffset");
          },
          sendMessage: function sendMessageF(msg, targetOrigin) {
            sendMsg(0, 0, "message", JSON.stringify(msg), targetOrigin);
          },
          setHeightCalculationMethod: function setHeightCalculationMethodF(heightCalculationMethod) {
            heightCalcMode = heightCalculationMethod;
            checkHeightMode();
          },
          setWidthCalculationMethod: function setWidthCalculationMethodF(widthCalculationMethod) {
            widthCalcMode = widthCalculationMethod;
            checkWidthMode();
          },
          setTargetOrigin: function setTargetOriginF(targetOrigin) {
            log("Set targetOrigin: " + targetOrigin);
            targetOriginDefault = targetOrigin;
          },
          size: function sizeF(customHeight, customWidth) {
            var valString = "" + (customHeight || "") + (customWidth ? "," + customWidth : "");
            sendSize(
              "size",
              "parentIFrame.size(" + valString + ")",
              customHeight,
              customWidth
            );
          }
        };
      }
      function initInterval() {
        if (0 !== interval) {
          log("setInterval: " + interval + "ms");
          intervalTimer = setInterval(function() {
            sendSize("interval", "setInterval: " + interval);
          }, Math.abs(interval));
        }
      }
      function setupBodyMutationObserver() {
        function addImageLoadListners(mutation) {
          function addImageLoadListener(element) {
            if (false === element.complete) {
              log("Attach listeners to " + element.src);
              element.addEventListener("load", imageLoaded, false);
              element.addEventListener("error", imageError, false);
              elements.push(element);
            }
          }
          if (mutation.type === "attributes" && mutation.attributeName === "src") {
            addImageLoadListener(mutation.target);
          } else if (mutation.type === "childList") {
            Array.prototype.forEach.call(
              mutation.target.querySelectorAll("img"),
              addImageLoadListener
            );
          }
        }
        function removeFromArray(element) {
          elements.splice(elements.indexOf(element), 1);
        }
        function removeImageLoadListener(element) {
          log("Remove listeners from " + element.src);
          element.removeEventListener("load", imageLoaded, false);
          element.removeEventListener("error", imageError, false);
          removeFromArray(element);
        }
        function imageEventTriggered(event, type, typeDesc) {
          removeImageLoadListener(event.target);
          sendSize(type, typeDesc + ": " + event.target.src);
        }
        function imageLoaded(event) {
          imageEventTriggered(event, "imageLoad", "Image loaded");
        }
        function imageError(event) {
          imageEventTriggered(event, "imageLoadFailed", "Image load failed");
        }
        function mutationObserved(mutations) {
          sendSize(
            "mutationObserver",
            "mutationObserver: " + mutations[0].target + " " + mutations[0].type
          );
          mutations.forEach(addImageLoadListners);
        }
        function createMutationObserver() {
          var target2 = document.querySelector("body"), config = {
            attributes: true,
            attributeOldValue: false,
            characterData: true,
            characterDataOldValue: false,
            childList: true,
            subtree: true
          };
          observer = new MutationObserver(mutationObserved);
          log("Create body MutationObserver");
          observer.observe(target2, config);
          return observer;
        }
        var elements = [], MutationObserver = window.MutationObserver || window.WebKitMutationObserver, observer = createMutationObserver();
        return {
          disconnect: function() {
            if ("disconnect" in observer) {
              log("Disconnect body MutationObserver");
              observer.disconnect();
              elements.forEach(removeImageLoadListener);
            }
          }
        };
      }
      function setupMutationObserver() {
        var forceIntervalTimer = 0 > interval;
        if (window.MutationObserver || window.WebKitMutationObserver) {
          if (forceIntervalTimer) {
            initInterval();
          } else {
            bodyObserver = setupBodyMutationObserver();
          }
        } else {
          log("MutationObserver not supported in this browser!");
          initInterval();
        }
      }
      function getComputedStyle2(prop, el2) {
        var retVal = 0;
        el2 = el2 || document.body;
        retVal = document.defaultView.getComputedStyle(el2, null);
        retVal = null === retVal ? 0 : retVal[prop];
        return parseInt(retVal, base);
      }
      function chkEventThottle(timer) {
        if (timer > throttledTimer / 2) {
          throttledTimer = 2 * timer;
          log("Event throttle increased to " + throttledTimer + "ms");
        }
      }
      function getMaxElement(side, elements) {
        var elementsLength = elements.length, elVal = 0, maxVal = 0, Side = capitalizeFirstLetter(side), timer = Date.now();
        for (var i = 0; i < elementsLength; i++) {
          elVal = elements[i].getBoundingClientRect()[side] + getComputedStyle2("margin" + Side, elements[i]);
          if (elVal > maxVal) {
            maxVal = elVal;
          }
        }
        timer = Date.now() - timer;
        log("Parsed " + elementsLength + " HTML elements");
        log("Element position calculated in " + timer + "ms");
        chkEventThottle(timer);
        return maxVal;
      }
      function getAllMeasurements(dimensions) {
        return [
          dimensions.bodyOffset(),
          dimensions.bodyScroll(),
          dimensions.documentElementOffset(),
          dimensions.documentElementScroll()
        ];
      }
      function getTaggedElements(side, tag) {
        function noTaggedElementsFound() {
          warn("No tagged elements (" + tag + ") found on page");
          return document.querySelectorAll("body *");
        }
        var elements = document.querySelectorAll("[" + tag + "]");
        if (elements.length === 0) noTaggedElementsFound();
        return getMaxElement(side, elements);
      }
      function getAllElements() {
        return document.querySelectorAll("body *");
      }
      var getHeight = {
        bodyOffset: function getBodyOffsetHeight() {
          return document.body.offsetHeight + getComputedStyle2("marginTop") + getComputedStyle2("marginBottom");
        },
        offset: function() {
          return getHeight.bodyOffset();
        },
        bodyScroll: function getBodyScrollHeight() {
          return document.body.scrollHeight;
        },
        custom: function getCustomWidth() {
          return customCalcMethods.height();
        },
        documentElementOffset: function getDEOffsetHeight() {
          return document.documentElement.offsetHeight;
        },
        documentElementScroll: function getDEScrollHeight() {
          return document.documentElement.scrollHeight;
        },
        max: function getMaxHeight() {
          return Math.max.apply(null, getAllMeasurements(getHeight));
        },
        min: function getMinHeight() {
          return Math.min.apply(null, getAllMeasurements(getHeight));
        },
        grow: function growHeight() {
          return getHeight.max();
        },
        lowestElement: function getBestHeight() {
          return Math.max(
            getHeight.bodyOffset() || getHeight.documentElementOffset(),
            getMaxElement("bottom", getAllElements())
          );
        },
        taggedElement: function getTaggedElementsHeight() {
          return getTaggedElements("bottom", "data-iframe-height");
        }
      }, getWidth = {
        bodyScroll: function getBodyScrollWidth() {
          return document.body.scrollWidth;
        },
        bodyOffset: function getBodyOffsetWidth() {
          return document.body.offsetWidth;
        },
        custom: function getCustomWidth() {
          return customCalcMethods.width();
        },
        documentElementScroll: function getDEScrollWidth() {
          return document.documentElement.scrollWidth;
        },
        documentElementOffset: function getDEOffsetWidth() {
          return document.documentElement.offsetWidth;
        },
        scroll: function getMaxWidth() {
          return Math.max(getWidth.bodyScroll(), getWidth.documentElementScroll());
        },
        max: function getMaxWidth() {
          return Math.max.apply(null, getAllMeasurements(getWidth));
        },
        min: function getMinWidth() {
          return Math.min.apply(null, getAllMeasurements(getWidth));
        },
        rightMostElement: function rightMostElement() {
          return getMaxElement("right", getAllElements());
        },
        taggedElement: function getTaggedElementsWidth() {
          return getTaggedElements("right", "data-iframe-width");
        }
      };
      function sizeIFrame(triggerEvent, triggerEventDesc, customHeight, customWidth) {
        function resizeIFrame() {
          height = currentHeight;
          width = currentWidth;
          sendMsg(height, width, triggerEvent);
        }
        function isSizeChangeDetected() {
          function checkTolarance(a, b) {
            var retVal = Math.abs(a - b) <= tolerance;
            return !retVal;
          }
          currentHeight = undefined2 === customHeight ? getHeight[heightCalcMode]() : customHeight;
          currentWidth = undefined2 === customWidth ? getWidth[widthCalcMode]() : customWidth;
          return checkTolarance(height, currentHeight) || calculateWidth && checkTolarance(width, currentWidth);
        }
        function isForceResizableEvent() {
          return !(triggerEvent in { init: 1, interval: 1, size: 1 });
        }
        function isForceResizableCalcMode() {
          return heightCalcMode in resetRequiredMethods || calculateWidth && widthCalcMode in resetRequiredMethods;
        }
        function logIgnored() {
          log("No change in size detected");
        }
        function checkDownSizing() {
          if (isForceResizableEvent() && isForceResizableCalcMode()) {
            resetIFrame(triggerEventDesc);
          } else if (!(triggerEvent in { interval: 1 })) {
            logIgnored();
          }
        }
        var currentHeight, currentWidth;
        if (isSizeChangeDetected() || "init" === triggerEvent) {
          lockTrigger();
          resizeIFrame();
        } else {
          checkDownSizing();
        }
      }
      var sizeIFrameThrottled = throttle(sizeIFrame);
      function sendSize(triggerEvent, triggerEventDesc, customHeight, customWidth) {
        function recordTrigger() {
          if (!(triggerEvent in { reset: 1, resetPage: 1, init: 1 })) {
            log("Trigger event: " + triggerEventDesc);
          }
        }
        function isDoubleFiredEvent() {
          return triggerLocked && triggerEvent in doubleEventList;
        }
        if (isDoubleFiredEvent()) {
          log("Trigger event cancelled: " + triggerEvent);
        } else {
          recordTrigger();
          if (triggerEvent === "init") {
            sizeIFrame(triggerEvent, triggerEventDesc, customHeight, customWidth);
          } else {
            sizeIFrameThrottled(
              triggerEvent,
              triggerEventDesc,
              customHeight,
              customWidth
            );
          }
        }
      }
      function lockTrigger() {
        if (!triggerLocked) {
          triggerLocked = true;
          log("Trigger event lock on");
        }
        clearTimeout(triggerLockedTimer);
        triggerLockedTimer = setTimeout(function() {
          triggerLocked = false;
          log("Trigger event lock off");
          log("--");
        }, eventCancelTimer);
      }
      function triggerReset(triggerEvent) {
        height = getHeight[heightCalcMode]();
        width = getWidth[widthCalcMode]();
        sendMsg(height, width, triggerEvent);
      }
      function resetIFrame(triggerEventDesc) {
        var hcm = heightCalcMode;
        heightCalcMode = heightCalcModeDefault;
        log("Reset trigger event: " + triggerEventDesc);
        lockTrigger();
        triggerReset("reset");
        heightCalcMode = hcm;
      }
      function sendMsg(height2, width2, triggerEvent, msg, targetOrigin) {
        function setTargetOrigin() {
          if (undefined2 === targetOrigin) {
            targetOrigin = targetOriginDefault;
          } else {
            log("Message targetOrigin: " + targetOrigin);
          }
        }
        function sendToParent() {
          var size = height2 + ":" + width2, message = myID + ":" + size + ":" + triggerEvent + (undefined2 === msg ? "" : ":" + msg);
          log("Sending message to host page (" + message + ")");
          target.postMessage(msgID + message, targetOrigin);
        }
        if (true === sendPermit) {
          setTargetOrigin();
          sendToParent();
        }
      }
      function receiver(event) {
        var processRequestFromParent = {
          init: function initFromParent() {
            initMsg = event.data;
            target = event.source;
            init();
            firstRun = false;
            setTimeout(function() {
              initLock = false;
            }, eventCancelTimer);
          },
          reset: function resetFromParent() {
            if (initLock) {
              log("Page reset ignored by init");
            } else {
              log("Page size reset by host page");
              triggerReset("resetPage");
            }
          },
          resize: function resizeFromParent() {
            sendSize("resizeParent", "Parent window requested size check");
          },
          moveToAnchor: function moveToAnchorF() {
            inPageLinks.findTarget(getData());
          },
          inPageLink: function inPageLinkF() {
            this.moveToAnchor();
          },
          // Backward compatibility
          pageInfo: function pageInfoFromParent() {
            var msgBody = getData();
            log("PageInfoFromParent called from parent: " + msgBody);
            onPageInfo(JSON.parse(msgBody));
            log(" --");
          },
          message: function messageFromParent() {
            var msgBody = getData();
            log("onMessage called from parent: " + msgBody);
            onMessage(JSON.parse(msgBody));
            log(" --");
          }
        };
        function isMessageForUs() {
          return msgID === ("" + event.data).slice(0, msgIdLen);
        }
        function getMessageType() {
          return event.data.split("]")[1].split(":")[0];
        }
        function getData() {
          return event.data.slice(event.data.indexOf(":") + 1);
        }
        function isMiddleTier() {
          return !(typeof module !== "undefined" && module.exports) && "iFrameResize" in window || window.jQuery !== undefined2 && "iFrameResize" in window.jQuery.prototype;
        }
        function isInitMsg() {
          return event.data.split(":")[2] in { true: 1, false: 1 };
        }
        function callFromParent() {
          var messageType = getMessageType();
          if (messageType in processRequestFromParent) {
            processRequestFromParent[messageType]();
          } else if (!isMiddleTier() && !isInitMsg()) {
            warn("Unexpected message (" + event.data + ")");
          }
        }
        function processMessage() {
          if (false === firstRun) {
            callFromParent();
          } else if (isInitMsg()) {
            processRequestFromParent.init();
          } else {
            log(
              'Ignored message of type "' + getMessageType() + '". Received before initialization.'
            );
          }
        }
        if (isMessageForUs()) {
          processMessage();
        }
      }
      function chkLateLoaded() {
        if ("loading" !== document.readyState) {
          window.parent.postMessage("[iFrameResizerChild]Ready", "*");
        }
      }
      if (!("iframeResizer" in window)) {
        window.iframeChildListener = function(data) {
          receiver({ data, sameDomian: true });
        };
        addEventListener(window, "message", receiver);
        addEventListener(window, "readystatechange", chkLateLoaded);
        chkLateLoaded();
      }
    })();
  }
});

// node_modules/iframe-resizer/index.js
var require_iframe_resizer = __commonJS({
  "node_modules/iframe-resizer/index.js"(exports, module) {
    var iframeResize = require_iframeResizer();
    module.exports = {
      iframeResize,
      iframeResizer: iframeResize,
      // Backwards compatibility
      contentWindow: require_iframeResizer_contentWindow()
    };
  }
});

// node_modules/@forge/bridge/out/view/adf-renderer.js
var require_adf_renderer = __commonJS({
  "node_modules/@forge/bridge/out/view/adf-renderer.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.sendMessageWhenReady = void 0;
    exports.createAdfRendererIframeProps = createAdfRendererIframeProps;
    var READY_SIGNAL_FALLBACK_DELAY_MS = 1e4;
    var sendMessageWhenReady = (iframe, message, origin) => {
      const sendMessage = () => {
        var _a;
        return (_a = iframe === null || iframe === void 0 ? void 0 : iframe.contentWindow) === null || _a === void 0 ? void 0 : _a.postMessage(message, origin);
      };
      const timeoutId = setTimeout(() => {
        window.removeEventListener("message", handleReady);
        sendMessage();
      }, READY_SIGNAL_FALLBACK_DELAY_MS);
      const handleReady = (event) => {
        var _a;
        if (event.source === (iframe === null || iframe === void 0 ? void 0 : iframe.contentWindow) && ((_a = event.data) === null || _a === void 0 ? void 0 : _a.source) === "forge-adf-renderer-ready") {
          clearTimeout(timeoutId);
          window.removeEventListener("message", handleReady);
          sendMessage();
        }
      };
      window.addEventListener("message", handleReady);
    };
    exports.sendMessageWhenReady = sendMessageWhenReady;
    async function createAdfRendererIframeProps(context, options = {}) {
      const { iframeId, background } = typeof options === "string" ? { iframeId: options } : options;
      const IframeResizer = await Promise.resolve().then(() => __toESM(require_iframe_resizer()));
      const IframeResizerModule = IframeResizer.default || IframeResizer;
      const origin = new URL(document.referrer).origin;
      let src = `${origin}/forge-apps/adf-renderer`;
      if (background) {
        const url = new URL(src);
        url.searchParams.set("background", background);
        src = url.toString();
      }
      const id = iframeId || `forge-adf-renderer-iframe-${crypto.randomUUID()}`;
      const onLoad = () => {
        var _a, _b, _c, _d, _e;
        const iframe = document.getElementById(id);
        const message = {
          type: "adf-document",
          document: (_a = context.extension.macro) === null || _a === void 0 ? void 0 : _a.body,
          timestamp: Date.now(),
          source: "forge-adf-renderer",
          localId: context.localId,
          isEditing: (_c = (_b = context.extension) === null || _b === void 0 ? void 0 : _b.isEditing) !== null && _c !== void 0 ? _c : false,
          contentId: (_e = (_d = context.extension) === null || _d === void 0 ? void 0 : _d.content) === null || _e === void 0 ? void 0 : _e.id
        };
        IframeResizerModule.iframeResizer({
          heightCalculationMethod: "taggedElement",
          widthCalculationMethod: "bodyScroll",
          initCallback: (iframe2) => {
            var _a2;
            (_a2 = iframe2 === null || iframe2 === void 0 ? void 0 : iframe2.iFrameResizer) === null || _a2 === void 0 ? void 0 : _a2.resize();
          }
        }, iframe || "");
        (0, exports.sendMessageWhenReady)(iframe, message, origin);
      };
      setTimeout(() => {
        document.documentElement.style.height = "auto";
        document.body.style.height = "auto";
      }, 200);
      return {
        id,
        src,
        onLoad
      };
    }
  }
});

// node_modules/@forge/bridge/out/view/onClose.js
var require_onClose = __commonJS({
  "node_modules/@forge/bridge/out/view/onClose.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.onClose = void 0;
    var bridge_1 = require_bridge();
    var errors_1 = require_errors();
    var callBridge = (0, bridge_1.getCallBridge)();
    var onClose = async (payload) => {
      try {
        const success = await callBridge("onClose", payload);
        if (success === false) {
          throw new errors_1.BridgeAPIError("`onClose` call has failed.");
        }
      } catch (e) {
        throw new errors_1.BridgeAPIError("`onClose` failed because this resource's view is not closable.");
      }
    };
    exports.onClose = onClose;
  }
});

// node_modules/@forge/bridge/out/view/getFrameDispatch.js
var require_getFrameDispatch = __commonJS({
  "node_modules/@forge/bridge/out/view/getFrameDispatch.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.getFrameDispatch = void 0;
    var bridge_1 = require_bridge();
    var callBridge = (0, bridge_1.getCallBridge)();
    var getFrameDispatch = async () => {
      return await callBridge("getFrameDispatch");
    };
    exports.getFrameDispatch = getFrameDispatch;
  }
});

// node_modules/@forge/bridge/out/view/view.js
var require_view = __commonJS({
  "node_modules/@forge/bridge/out/view/view.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.view = void 0;
    var submit_1 = require_submit();
    var close_1 = require_close();
    var open_1 = require_open();
    var refresh_1 = require_refresh();
    var createHistory_1 = require_createHistory();
    var getContext_1 = require_getContext();
    var changeWindowTitle_1 = require_changeWindowTitle();
    var theme_1 = require_theme();
    var emitReadyEvent_1 = require_emitReadyEvent();
    var adf_renderer_1 = require_adf_renderer();
    var onClose_1 = require_onClose();
    var getFrameDispatch_1 = require_getFrameDispatch();
    exports.view = {
      submit: submit_1.submit,
      close: close_1.close,
      onClose: onClose_1.onClose,
      open: open_1.open,
      refresh: refresh_1.refresh,
      createHistory: createHistory_1.createHistory,
      getContext: getContext_1.getContext,
      getFrameDispatch: getFrameDispatch_1.getFrameDispatch,
      theme: theme_1.theme,
      changeWindowTitle: changeWindowTitle_1.changeWindowTitle,
      emitReadyEvent: emitReadyEvent_1.emitReadyEvent,
      createAdfRendererIframeProps: adf_renderer_1.createAdfRendererIframeProps
    };
  }
});

// node_modules/@forge/bridge/out/view/index.js
var require_view2 = __commonJS({
  "node_modules/@forge/bridge/out/view/index.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var tslib_1 = (init_tslib_es6(), __toCommonJS(tslib_es6_exports));
    tslib_1.__exportStar(require_view(), exports);
  }
});

// node_modules/@forge/bridge/out/router/router.js
var require_router = __commonJS({
  "node_modules/@forge/bridge/out/router/router.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.router = void 0;
    var bridge_1 = require_bridge();
    var callBridge = (0, bridge_1.getCallBridge)();
    var getUrl = async (location) => {
      if (!(location === null || location === void 0 ? void 0 : location.target)) {
        throw new Error("target is required for getUrl");
      }
      const url = await callBridge("getUrl", location);
      if (!url) {
        throw new Error("Failed to get URL");
      }
      try {
        return new URL(url);
      } catch (error) {
        throw new Error(`Failed to parse URL: ${url} (${error})`);
      }
    };
    var navigate = (location) => {
      if (typeof location === "string") {
        return callBridge("navigate", { url: location, type: "same-tab" });
      } else {
        if (!(location === null || location === void 0 ? void 0 : location.target)) {
          throw new Error("target is required for navigation");
        }
        return callBridge("navigate", { ...location, type: "same-tab" });
      }
    };
    var open = (location) => {
      if (typeof location === "string") {
        return callBridge("navigate", { url: location, type: "new-tab" });
      } else {
        if (!(location === null || location === void 0 ? void 0 : location.target)) {
          throw new Error("target is required for navigation");
        }
        return callBridge("navigate", { ...location, type: "new-tab" });
      }
    };
    var reload = async () => callBridge("reload");
    exports.router = {
      getUrl,
      navigate,
      open,
      reload
    };
  }
});

// node_modules/@forge/bridge/out/router/index.js
var require_router2 = __commonJS({
  "node_modules/@forge/bridge/out/router/index.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var tslib_1 = (init_tslib_es6(), __toCommonJS(tslib_es6_exports));
    tslib_1.__exportStar(require_router(), exports);
  }
});

// node_modules/@forge/bridge/out/modal/modal.js
var require_modal = __commonJS({
  "node_modules/@forge/bridge/out/modal/modal.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.Modal = void 0;
    var bridge_1 = require_bridge();
    var errors_1 = require_errors();
    var callBridge = (0, bridge_1.getCallBridge)();
    var NAMED_MODAL_SIZES = ["small", "medium", "large", "xlarge", "max", "fullscreen", "resizable"];
    var noop = () => {
    };
    function isNamedModalSize(size) {
      return typeof size === "string" && NAMED_MODAL_SIZES.includes(size);
    }
    function isCustomModalSize(size) {
      if (typeof size !== "object" || size === null)
        return false;
      const s = size;
      return typeof s.width === "string" && (s.height === void 0 || typeof s.height === "string");
    }
    function isValidModalSize(size) {
      return isNamedModalSize(size) || isCustomModalSize(size);
    }
    var Modal = class {
      constructor(opts) {
        var _a, _b;
        this.resource = (opts === null || opts === void 0 ? void 0 : opts.resource) || null;
        this.onClose = (opts === null || opts === void 0 ? void 0 : opts.onClose) || noop;
        this.size = (opts === null || opts === void 0 ? void 0 : opts.size) || "medium";
        this.context = (opts === null || opts === void 0 ? void 0 : opts.context) || {};
        this.closeOnEscape = (_a = opts === null || opts === void 0 ? void 0 : opts.closeOnEscape) !== null && _a !== void 0 ? _a : true;
        this.closeOnOverlayClick = (_b = opts === null || opts === void 0 ? void 0 : opts.closeOnOverlayClick) !== null && _b !== void 0 ? _b : true;
        this.title = (opts === null || opts === void 0 ? void 0 : opts.title) || "";
        this.icon = (opts === null || opts === void 0 ? void 0 : opts.icon) || "";
      }
      async open() {
        if (!isValidModalSize(this.size)) {
          throw new errors_1.BridgeAPIError(`Invalid modal size: ${JSON.stringify(this.size)}. Must be one of the named sizes (${NAMED_MODAL_SIZES.join(", ")}) or a custom dimensions object with a "width" string property and an optional "height" string property.`);
        }
        try {
          const success = await callBridge("openModal", {
            resource: this.resource,
            onClose: this.onClose,
            size: this.size,
            context: this.context,
            closeOnEscape: this.closeOnEscape,
            closeOnOverlayClick: this.closeOnOverlayClick,
            title: this.title,
            icon: this.icon
          });
          if (success === false) {
            throw new errors_1.BridgeAPIError("Unable to open modal.");
          }
        } catch (err) {
          throw new errors_1.BridgeAPIError("Unable to open modal.");
        }
      }
    };
    exports.Modal = Modal;
  }
});

// node_modules/@forge/bridge/out/modal/index.js
var require_modal2 = __commonJS({
  "node_modules/@forge/bridge/out/modal/index.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var tslib_1 = (init_tslib_es6(), __toCommonJS(tslib_es6_exports));
    tslib_1.__exportStar(require_modal(), exports);
  }
});

// node_modules/@forge/bridge/out/panel/panel.js
var require_panel = __commonJS({
  "node_modules/@forge/bridge/out/panel/panel.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.panel = void 0;
    var bridge_1 = require_bridge();
    var errors_1 = require_errors();
    var callBridge = (0, bridge_1.getCallBridge)();
    var open = async ({ resource, render: render2, onClose, title, icon: icon2 }) => {
      if (render2 !== void 0 && render2 !== "native") {
        throw new errors_1.BridgeAPIError(`Invalid render value '${String(render2)}'. Only 'native' is supported.`);
      }
      let result;
      try {
        result = await callBridge("openPanel", { resource, render: render2, onClose, title, icon: icon2 });
      } catch {
        throw new errors_1.BridgeAPIError("Unable to open panel.");
      }
      if (result === false)
        throw new errors_1.BridgeAPIError("Unable to open panel.");
    };
    var close = async () => {
      let result;
      try {
        result = await callBridge("closePanel");
      } catch {
        throw new errors_1.BridgeAPIError("Unable to close panel.");
      }
      if (result === false)
        throw new errors_1.BridgeAPIError("Unable to close panel.");
    };
    exports.panel = {
      open,
      close
    };
  }
});

// node_modules/@forge/bridge/out/panel/index.js
var require_panel2 = __commonJS({
  "node_modules/@forge/bridge/out/panel/index.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var tslib_1 = (init_tslib_es6(), __toCommonJS(tslib_es6_exports));
    tslib_1.__exportStar(require_panel(), exports);
  }
});

// node_modules/@forge/bridge/out/fetch/fetch.js
var require_fetch = __commonJS({
  "node_modules/@forge/bridge/out/fetch/fetch.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.productFetchApi = exports.remoteFetchApi = void 0;
    var blobParser_1 = require_blobParser();
    var parseFormData = async (form, matchFilePrefix = false) => {
      const parsed = {};
      for (const [key, value] of form.entries()) {
        const isFileKey = matchFilePrefix ? key.startsWith("file") : key === "file";
        if (isFileKey) {
          const fileName = value.name;
          const fileType = value.type;
          parsed[key] = await (0, blobParser_1.blobToBase64)(value);
          parsed[`__${key}Name`] = fileName;
          parsed[`__${key}Type`] = fileType;
        } else {
          parsed[key] = value;
        }
      }
      return JSON.stringify(parsed);
    };
    var validateFetchOptions = (init) => {
      if (!init) {
        return init;
      }
      if ("signal" in init) {
        const { signal: _signal, ...rest } = init;
        console.error("Signal is not supported in @forge/bridge and was removed from fetch options. Please use the fetch method from @forge/api for signal support.");
        return rest;
      }
      return init;
    };
    var parseRequest = async (fetchType, init) => {
      const isFormData = (init === null || init === void 0 ? void 0 : init.body) instanceof FormData ? true : false;
      const requestBody = isFormData ? await parseFormData(init === null || init === void 0 ? void 0 : init.body, fetchType === "remote") : init === null || init === void 0 ? void 0 : init.body;
      const req = new Request("", { body: requestBody, method: init === null || init === void 0 ? void 0 : init.method, headers: init === null || init === void 0 ? void 0 : init.headers });
      const headers = Object.fromEntries(req.headers.entries());
      const body = req.method !== "GET" ? await req.text() : null;
      return {
        body,
        headers: new Headers(headers),
        isMultipartFormData: isFormData
      };
    };
    var remoteFetchApi = (callBridge) => {
      const fetch2 = async (remoteKey, init) => {
        const validatedInit = validateFetchOptions(init);
        const { body: requestBody, headers: requestHeaders, isMultipartFormData } = await parseRequest("remote", validatedInit);
        const fetchPayload = {
          remoteKey,
          fetchRequestInit: { ...validatedInit, body: requestBody, headers: [...requestHeaders.entries()] },
          isMultipartFormData
        };
        const { body, headers, statusText, status, isAttachment } = await callBridge("fetchRemote", fetchPayload);
        const responseBody = isAttachment ? (0, blobParser_1.base64ToBlob)(body, headers["content-type"]) : body;
        return new Response(responseBody || null, { headers, status, statusText });
      };
      return {
        requestRemote: (remoteKey, fetchOptions) => fetch2(remoteKey, fetchOptions)
      };
    };
    exports.remoteFetchApi = remoteFetchApi;
    var validateRequestTarget = (target) => {
      const restPath = typeof target === "string" ? target : target === null || target === void 0 ? void 0 : target.path;
      const contextAri = typeof target === "string" ? void 0 : target === null || target === void 0 ? void 0 : target.contextAri;
      if (!restPath || typeof restPath !== "string") {
        throw new Error("Request target must be a path string or an object with a non-empty `path` string.");
      }
      if (contextAri !== void 0 && (typeof contextAri !== "string" || !contextAri.startsWith("ari:"))) {
        throw new Error(`Invalid contextAri '${String(contextAri)}'. Expected an ARI such as 'ari:cloud:jira::site/<cloudId>' or 'ari:cloud:jira:<cloudId>:workspace/<activationId>'.`);
      }
      return { restPath, contextAri };
    };
    var productFetchApi = (callBridge) => {
      const fetch2 = async (product, target, init) => {
        const { restPath, contextAri } = validateRequestTarget(target);
        const validatedInit = validateFetchOptions(init);
        const { body: requestBody, headers: requestHeaders, isMultipartFormData } = await parseRequest("product", validatedInit);
        if (!requestHeaders.has("X-Atlassian-Token")) {
          requestHeaders.set("X-Atlassian-Token", "no-check");
        }
        const fetchPayload = {
          product,
          restPath,
          fetchRequestInit: {
            ...validatedInit,
            body: requestBody,
            headers: [...requestHeaders.entries()]
          },
          isMultipartFormData,
          ...contextAri !== void 0 ? { contextAri } : {}
        };
        const { body, headers, statusText, status, isAttachment } = await callBridge("fetchProduct", fetchPayload);
        const responseBody = isAttachment ? (0, blobParser_1.base64ToBlob)(body, headers["content-type"]) : body;
        return new Response(responseBody || null, { headers, status, statusText });
      };
      return {
        requestConfluence: (target, fetchOptions) => fetch2("confluence", target, fetchOptions),
        requestJira: (target, fetchOptions) => fetch2("jira", target, fetchOptions),
        requestBitbucket: (restPath, fetchOptions) => fetch2("bitbucket", restPath, fetchOptions)
      };
    };
    exports.productFetchApi = productFetchApi;
  }
});

// node_modules/@forge/bridge/out/fetch/index.js
var require_fetch2 = __commonJS({
  "node_modules/@forge/bridge/out/fetch/index.js"(exports) {
    "use strict";
    var _a;
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.fetchUserRecommendations = exports.requestRemote = exports.requestBitbucket = exports.requestJira = exports.requestConfluence = void 0;
    var bridge_1 = require_bridge();
    var fetch_1 = require_fetch();
    _a = (0, fetch_1.productFetchApi)((0, bridge_1.getCallBridge)()), exports.requestConfluence = _a.requestConfluence, exports.requestJira = _a.requestJira, exports.requestBitbucket = _a.requestBitbucket;
    exports.requestRemote = (0, fetch_1.remoteFetchApi)((0, bridge_1.getCallBridge)()).requestRemote;
    var fetchUserRecommendations = async (input) => {
      const callBridge = (0, bridge_1.getCallBridge)();
      return await callBridge("fetchUserRecommendations", input);
    };
    exports.fetchUserRecommendations = fetchUserRecommendations;
  }
});

// node_modules/@forge/bridge/out/requestTeamworkGraph/index.js
var require_requestTeamworkGraph = __commonJS({
  "node_modules/@forge/bridge/out/requestTeamworkGraph/index.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.requestTeamworkGraph = void 0;
    var bridge_1 = require_bridge();
    var callBridge = (0, bridge_1.getCallBridge)();
    var requestTeamworkGraph = async (query, variables) => {
      const response = await callBridge("requestTeamworkGraph", { query, variables });
      return response;
    };
    exports.requestTeamworkGraph = requestTeamworkGraph;
  }
});

// node_modules/@forge/bridge/out/flag/flag.js
var require_flag = __commonJS({
  "node_modules/@forge/bridge/out/flag/flag.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.showFlag = void 0;
    var bridge_1 = require_bridge();
    var errors_1 = require_errors();
    var callBridge = (0, bridge_1.getCallBridge)();
    var showFlag = (options) => {
      var _a;
      if (!options.id) {
        throw new errors_1.BridgeAPIError('"id" must be defined in flag options');
      }
      const result = callBridge("showFlag", {
        ...options,
        type: (_a = options.type) !== null && _a !== void 0 ? _a : "info"
      });
      return {
        close: async () => {
          await result;
          return callBridge("closeFlag", { id: options.id });
        }
      };
    };
    exports.showFlag = showFlag;
  }
});

// node_modules/@forge/bridge/out/flag/index.js
var require_flag2 = __commonJS({
  "node_modules/@forge/bridge/out/flag/index.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.showFlag = void 0;
    var flag_1 = require_flag();
    Object.defineProperty(exports, "showFlag", { enumerable: true, get: function() {
      return flag_1.showFlag;
    } });
  }
});

// node_modules/@forge/bridge/out/events/index.js
var require_events2 = __commonJS({
  "node_modules/@forge/bridge/out/events/index.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var tslib_1 = (init_tslib_es6(), __toCommonJS(tslib_es6_exports));
    tslib_1.__exportStar(require_events(), exports);
  }
});

// node_modules/@forge/bridge/out/realtime/realtime.js
var require_realtime = __commonJS({
  "node_modules/@forge/bridge/out/realtime/realtime.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.realtime = void 0;
    var bridge_1 = require_bridge();
    var callBridge = (0, bridge_1.getCallBridge)();
    var publish = (channel, payload, options) => {
      return callBridge("publishRealtimeChannel", { channelName: channel, eventPayload: payload, options });
    };
    var subscribe = (channel, callback, options) => {
      return callBridge("subscribeRealtimeChannel", {
        channelName: channel,
        onEvent: callback,
        options
      });
    };
    var publishGlobal = (channel, payload, options) => {
      return callBridge("publishRealtimeChannel", { channelName: channel, eventPayload: payload, options, isGlobal: true });
    };
    var subscribeGlobal = (channel, callback, options) => {
      return callBridge("subscribeRealtimeChannel", {
        channelName: channel,
        onEvent: callback,
        options,
        isGlobal: true
      });
    };
    exports.realtime = {
      publish,
      subscribe,
      publishGlobal,
      subscribeGlobal
    };
  }
});

// node_modules/@forge/bridge/out/realtime/productContext.js
var require_productContext = __commonJS({
  "node_modules/@forge/bridge/out/realtime/productContext.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.Bitbucket = exports.Confluence = exports.Jira = void 0;
    var Jira;
    (function(Jira2) {
      Jira2["Board"] = "board";
      Jira2["Issue"] = "issue";
      Jira2["Project"] = "project";
    })(Jira || (exports.Jira = Jira = {}));
    var Confluence;
    (function(Confluence2) {
      Confluence2["Content"] = "content";
      Confluence2["Space"] = "space";
    })(Confluence || (exports.Confluence = Confluence = {}));
    var Bitbucket;
    (function(Bitbucket2) {
      Bitbucket2["Repository"] = "repository";
      Bitbucket2["PullRequest"] = "pullRequest";
    })(Bitbucket || (exports.Bitbucket = Bitbucket = {}));
  }
});

// node_modules/@forge/bridge/out/realtime/index.js
var require_realtime2 = __commonJS({
  "node_modules/@forge/bridge/out/realtime/index.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.Bitbucket = exports.Confluence = exports.Jira = exports.realtime = void 0;
    var realtime_1 = require_realtime();
    Object.defineProperty(exports, "realtime", { enumerable: true, get: function() {
      return realtime_1.realtime;
    } });
    var productContext_1 = require_productContext();
    Object.defineProperty(exports, "Jira", { enumerable: true, get: function() {
      return productContext_1.Jira;
    } });
    Object.defineProperty(exports, "Confluence", { enumerable: true, get: function() {
      return productContext_1.Confluence;
    } });
    Object.defineProperty(exports, "Bitbucket", { enumerable: true, get: function() {
      return productContext_1.Bitbucket;
    } });
  }
});

// node_modules/@forge/bridge/out/rovo/open.js
var require_open2 = __commonJS({
  "node_modules/@forge/bridge/out/rovo/open.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.open = exports.OPEN_ROVO_BRIDGE_ERROR_MESSAGE = void 0;
    var bridge_1 = require_bridge();
    var errors_1 = require_errors();
    var MAX_AGENT_LENGTH = 30;
    var callBridge = (0, bridge_1.getCallBridge)();
    exports.OPEN_ROVO_BRIDGE_ERROR_MESSAGE = "Unable to open Rovo Chat due to usage in an unsupported product. Only Confluence, Jira and some Jira Service Management modules are supported at this point. See https://developer.atlassian.com/platform/forge/apis-reference/ui-api-bridge/rovo/";
    var transformRovoPayload = (openRovoPayload) => {
      switch (openRovoPayload.type) {
        case "forge":
          return {
            agentName: openRovoPayload.agentName,
            agentKey: openRovoPayload.agentKey,
            prompt: openRovoPayload.prompt
          };
        case "atlassian":
          return {
            agentName: openRovoPayload.agentName,
            prompt: openRovoPayload.prompt
          };
        default:
          return { prompt: openRovoPayload.prompt };
      }
    };
    var open = async (openRovoPayload) => {
      if (openRovoPayload.type === "forge") {
        if (openRovoPayload.agentName.length > MAX_AGENT_LENGTH) {
          throw new Error("rovo agent name too long");
        }
        if (openRovoPayload.agentKey.length > MAX_AGENT_LENGTH) {
          throw new Error("rovo agent key too long");
        }
      }
      const rovoArgs = transformRovoPayload(openRovoPayload);
      const success = await callBridge("openRovo", rovoArgs);
      if (success === false) {
        throw new errors_1.BridgeAPIError(exports.OPEN_ROVO_BRIDGE_ERROR_MESSAGE);
      }
    };
    exports.open = open;
  }
});

// node_modules/@forge/bridge/out/rovo/isEnabled.js
var require_isEnabled = __commonJS({
  "node_modules/@forge/bridge/out/rovo/isEnabled.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.isEnabled = void 0;
    var bridge_1 = require_bridge();
    var callBridge = (0, bridge_1.getCallBridge)();
    var isEnabled = () => {
      return callBridge("isRovoEnabled");
    };
    exports.isEnabled = isEnabled;
  }
});

// node_modules/@forge/bridge/out/rovo/rovo.js
var require_rovo = __commonJS({
  "node_modules/@forge/bridge/out/rovo/rovo.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.rovo = void 0;
    var open_1 = require_open2();
    var isEnabled_1 = require_isEnabled();
    exports.rovo = {
      open: open_1.open,
      isEnabled: isEnabled_1.isEnabled
    };
  }
});

// node_modules/@forge/bridge/out/rovo/index.js
var require_rovo2 = __commonJS({
  "node_modules/@forge/bridge/out/rovo/index.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var tslib_1 = (init_tslib_es6(), __toCommonJS(tslib_es6_exports));
    tslib_1.__exportStar(require_rovo(), exports);
  }
});

// node_modules/@forge/bridge/out/cookieConsent/getCookieConsentPreferences.js
var require_getCookieConsentPreferences = __commonJS({
  "node_modules/@forge/bridge/out/cookieConsent/getCookieConsentPreferences.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.getCookieConsentPreferences = void 0;
    var bridge_1 = require_bridge();
    var callBridge = (0, bridge_1.getCallBridge)();
    var getCookieConsentPreferences = async () => {
      var _a;
      try {
        return (_a = await callBridge("getCookieConsentPreferences")) !== null && _a !== void 0 ? _a : null;
      } catch {
        return null;
      }
    };
    exports.getCookieConsentPreferences = getCookieConsentPreferences;
  }
});

// node_modules/@forge/bridge/out/cookieConsent/index.js
var require_cookieConsent = __commonJS({
  "node_modules/@forge/bridge/out/cookieConsent/index.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var tslib_1 = (init_tslib_es6(), __toCommonJS(tslib_es6_exports));
    tslib_1.__exportStar(require_getCookieConsentPreferences(), exports);
  }
});

// node_modules/@forge/bridge/out/i18n/index.js
var require_i18n = __commonJS({
  "node_modules/@forge/bridge/out/i18n/index.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.createTranslationFunction = exports.getTranslations = exports.resetTranslationsCache = void 0;
    var i18n_1 = require_out();
    var view_1 = require_view2();
    var frontendResourcesAccessor = {
      getI18nInfoConfig: async () => {
        const resp = await fetch(`./${i18n_1.I18N_BUNDLE_FOLDER_NAME}/${i18n_1.I18N_INFO_FILE_NAME}`);
        if (!resp.ok) {
          throw new Error("Failed to get i18n info config: " + resp.statusText);
        }
        const info = await resp.json();
        return info.config;
      },
      getTranslationResource: async (locale) => {
        const resp = await fetch(`./${i18n_1.I18N_BUNDLE_FOLDER_NAME}/${locale}.json`);
        if (!resp.ok) {
          throw new Error(`Failed to get translation resource for locale: ${locale}`);
        }
        return resp.json();
      }
    };
    var translationsGetter = new i18n_1.TranslationsGetter(frontendResourcesAccessor);
    var resetTranslationsCache = () => {
      translationsGetter.reset();
    };
    exports.resetTranslationsCache = resetTranslationsCache;
    var getTranslations = async (locale = null, options = {
      fallback: true
    }) => {
      let targetLocale = locale;
      if (!targetLocale) {
        const context = await view_1.view.getContext();
        targetLocale = context.locale;
      }
      return await translationsGetter.getTranslations(targetLocale, options);
    };
    exports.getTranslations = getTranslations;
    var createTranslationFunction = async (locale = null) => {
      let targetLocale = locale;
      if (!targetLocale) {
        const context = await view_1.view.getContext();
        targetLocale = context.locale;
      }
      const translator = new i18n_1.Translator(targetLocale, translationsGetter);
      await translator.init();
      return (i18nKey, defaultValue) => {
        var _a, _b;
        return (_b = (_a = translator.translate(i18nKey)) !== null && _a !== void 0 ? _a : defaultValue) !== null && _b !== void 0 ? _b : i18nKey;
      };
    };
    exports.createTranslationFunction = createTranslationFunction;
  }
});

// node_modules/@forge/bridge/out/permissions/permissions.js
var require_permissions = __commonJS({
  "node_modules/@forge/bridge/out/permissions/permissions.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.permissions = void 0;
    var bridge_1 = require_bridge();
    var callBridge = (0, bridge_1.getCallBridge)();
    var egressGet = async (payload) => {
      return callBridge("__permission__egressGet", payload);
    };
    var egressSet = async (payload) => {
      return callBridge("__permission__egressSet", payload);
    };
    var egressDeleteDomain = async (payload) => {
      return callBridge("__permission__egressDeleteDomain", payload);
    };
    var egressDeleteGroup = async (payload) => {
      return callBridge("__permission__egressDeleteGroup", payload);
    };
    var remoteGet = async (payload) => {
      return callBridge("__permission__remoteGet", payload);
    };
    var remoteSet = async (payload) => {
      return callBridge("__permission__remoteSet", payload);
    };
    exports.permissions = {
      egress: {
        get: egressGet,
        set: egressSet,
        deleteDomain: egressDeleteDomain,
        deleteGroup: egressDeleteGroup
      },
      remote: {
        get: remoteGet,
        set: remoteSet
      }
    };
  }
});

// node_modules/@forge/egress/out/egress/url-parser.js
var require_url_parser = __commonJS({
  "node_modules/@forge/egress/out/egress/url-parser.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.parseUrl = parseUrl;
    function parseUrl(url) {
      var _a, _b;
      const protocol = (_b = (_a = url.match(/^(.*?:)/)) === null || _a === void 0 ? void 0 : _a[0]) !== null && _b !== void 0 ? _b : "https:";
      const hostAndPath = url.replace(protocol, "").replace(/^\/*/, "").replace(/^\\*/, "").split("?")[0].split("#")[0];
      const hostname = hostAndPath.split("/")[0];
      const pathname = hostAndPath.slice(hostname.length) || "/";
      return { protocol, hostname, pathname };
    }
  }
});

// node_modules/@forge/egress/out/egress/utils.js
var require_utils2 = __commonJS({
  "node_modules/@forge/egress/out/egress/utils.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.getEgressesBasedOnToggles = exports.sortAndGroupEgressPermissionsByDomain = exports.EgressCategory = exports.EgressType = void 0;
    exports.globToRegex = globToRegex;
    var url_parser_1 = require_url_parser();
    function globToRegex(pattern) {
      const escaped = pattern.replace(/[.+?^${}()|[\]\\]/g, "\\$&");
      const regexPattern = escaped.replace(/\*/g, ".*");
      return new RegExp(`^${regexPattern}$`);
    }
    var sortAndGroupEgressPermissionsByDomain = (egressAddresses) => {
      if ((egressAddresses === null || egressAddresses === void 0 ? void 0 : egressAddresses.length) === 0) {
        return [];
      }
      const protocolRegex = /^(.*?:\/\/)/;
      const domains = /* @__PURE__ */ new Set();
      const wildcardDomains = [];
      egressAddresses.forEach((item) => {
        const itemWithProtocol = protocolRegex.test(item) ? item : `https://${item}`;
        const url = (0, url_parser_1.parseUrl)(itemWithProtocol);
        if (url.hostname.startsWith("*")) {
          domains.add(url.hostname.substring(2));
          wildcardDomains.push(globToRegex(url.hostname));
        } else {
          domains.add(url.hostname);
        }
      });
      return [...domains].sort().reduce((grouped, domain) => {
        if (!wildcardDomains.some((pattern) => pattern.test(domain))) {
          grouped.push(domain);
        }
        return grouped;
      }, []);
    };
    exports.sortAndGroupEgressPermissionsByDomain = sortAndGroupEgressPermissionsByDomain;
    var EgressType;
    (function(EgressType2) {
      EgressType2["FetchBackendSide"] = "FETCH_BACKEND_SIDE";
      EgressType2["FetchClientSide"] = "FETCH_CLIENT_SIDE";
      EgressType2["Fonts"] = "FONTS";
      EgressType2["Frames"] = "FRAMES";
      EgressType2["Images"] = "IMAGES";
      EgressType2["Media"] = "MEDIA";
      EgressType2["Scripts"] = "SCRIPTS";
      EgressType2["Styles"] = "STYLES";
    })(EgressType || (exports.EgressType = EgressType = {}));
    var EgressCategory;
    (function(EgressCategory2) {
      EgressCategory2["ANALYTICS"] = "ANALYTICS";
    })(EgressCategory || (exports.EgressCategory = EgressCategory = {}));
    var getEgressesBasedOnToggles = (input) => {
      const filteredEgresses = input.egress.filter((egress) => {
        var _a;
        if (((_a = egress.category) === null || _a === void 0 ? void 0 : _a.toUpperCase()) === EgressCategory.ANALYTICS) {
          if (input.installationConfig) {
            const analyticsConfig = input.installationConfig.find((config) => config.key.toUpperCase() === "ALLOW_EGRESS_ANALYTICS");
            return (analyticsConfig === null || analyticsConfig === void 0 ? void 0 : analyticsConfig.value) !== false;
          } else {
            return input.overrides.ALLOW_EGRESS_ANALYTICS !== false;
          }
        }
        return true;
      });
      const egressByType = /* @__PURE__ */ new Map();
      for (const egress of filteredEgresses) {
        if (!egressByType.has(egress.type)) {
          egressByType.set(egress.type, egress.addresses);
        }
        egressByType.set(egress.type, [...egressByType.get(egress.type), ...egress.addresses]);
      }
      return [...egressByType.entries()].map(([type, egresses]) => ({
        type,
        addresses: [...new Set(egresses)]
      }));
    };
    exports.getEgressesBasedOnToggles = getEgressesBasedOnToggles;
  }
});

// node_modules/@forge/egress/out/egress/egress-filtering-service.js
var require_egress_filtering_service = __commonJS({
  "node_modules/@forge/egress/out/egress/egress-filtering-service.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.EgressFilteringService = void 0;
    var url_parser_1 = require_url_parser();
    var utils_1 = require_utils2();
    var EgressFilteringService = class {
      constructor(allowList) {
        this.URLs = allowList.filter((domainOrURL) => !domainOrURL.startsWith("*")).map((url) => this.parseUrl(url));
        this.wildcardDomains = allowList.filter((domainOrURL) => domainOrURL !== "*").map((url) => this.parseUrl(url)).filter((url) => url.hostname.startsWith("*")).map((url) => ({
          ...url,
          regex: (0, utils_1.globToRegex)(url.hostname)
        }));
        this.allowsEverything = allowList.includes("*");
      }
      parseUrl(url) {
        return (0, url_parser_1.parseUrl)(url);
      }
      containsWildCardEgress() {
        return this.allowsEverything;
      }
      isValidUrl(url) {
        if (this.allowsEverything) {
          return true;
        }
        const parsedUrl = this.parseUrl(url);
        return this.allowedDomainExact(parsedUrl, this.URLs) || this.allowedDomainPattern(parsedUrl, this.wildcardDomains);
      }
      isValidUrlCSP(url) {
        if (this.allowsEverything) {
          return true;
        }
        const parsedUrl = this.parseUrl(url);
        return this.allowedDomainExactAndPath(parsedUrl, this.URLs) || this.allowedDomainPatternAndPath(parsedUrl, this.wildcardDomains);
      }
      allowedDomainExact(domain, allowList) {
        return allowList.filter((allowed) => allowed.protocol === domain.protocol).some((url) => url.hostname === domain.hostname);
      }
      allowedDomainExactAndPath(domain, allowList) {
        return allowList.filter((allowed) => this.protocolMatchesCSP(allowed.protocol, domain.protocol)).filter((allowed) => allowed.hostname === domain.hostname).some((allowed) => this.pathMatches(allowed.pathname, domain.pathname));
      }
      allowedDomainPattern(domain, allowList) {
        return allowList.filter((allowed) => allowed.protocol === domain.protocol).some((pattern) => pattern.regex.test(domain.hostname));
      }
      allowedDomainPatternAndPath(domain, allowList) {
        return allowList.filter((pattern) => this.protocolMatchesCSP(pattern.protocol, domain.protocol)).filter((pattern) => pattern.regex.test(domain.hostname)).some((allowed) => this.pathMatches(allowed.pathname, domain.pathname));
      }
      protocolMatchesCSP(allowedProtocol, requestProtocol) {
        if (allowedProtocol === requestProtocol) {
          return true;
        }
        if (allowedProtocol === "http:" && requestProtocol === "https:") {
          return true;
        }
        if (allowedProtocol === "ws:" && requestProtocol === "wss:") {
          return true;
        }
        return false;
      }
      pathMatches(allowedPath, requestPath) {
        if (allowedPath === "/") {
          return true;
        }
        if (allowedPath.endsWith("/")) {
          return requestPath.startsWith(allowedPath);
        }
        return requestPath === allowedPath;
      }
    };
    exports.EgressFilteringService = EgressFilteringService;
  }
});

// node_modules/@forge/egress/out/egress/index.js
var require_egress = __commonJS({
  "node_modules/@forge/egress/out/egress/index.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var tslib_1 = (init_tslib_es6(), __toCommonJS(tslib_es6_exports));
    tslib_1.__exportStar(require_egress_filtering_service(), exports);
    tslib_1.__exportStar(require_url_parser(), exports);
    tslib_1.__exportStar(require_utils2(), exports);
  }
});

// node_modules/@forge/egress/out/index.js
var require_out2 = __commonJS({
  "node_modules/@forge/egress/out/index.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var tslib_1 = (init_tslib_es6(), __toCommonJS(tslib_es6_exports));
    tslib_1.__exportStar(require_egress(), exports);
  }
});

// node_modules/@forge/bridge/out/permissions/permissionsUtil.js
var require_permissionsUtil = __commonJS({
  "node_modules/@forge/bridge/out/permissions/permissionsUtil.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.createPermissionUtils = createPermissionUtils;
    exports.checkPermissions = checkPermissions;
    var egress_1 = require_out2();
    var view_1 = require_view2();
    function extractUrlString(url) {
      if (typeof url === "string") {
        return url;
      }
      if ("address" in url && url.address) {
        return url.address;
      }
      return url.remote || "";
    }
    var RESOURCE_TYPES = ["fonts", "styles", "frames", "images", "media", "scripts"];
    var FETCH_TYPES = ["backend", "client"];
    function createPermissionUtils(runtimePermissions) {
      if (!runtimePermissions) {
        return null;
      }
      const { scopes, external = {} } = runtimePermissions;
      const scopeArray = Array.isArray(scopes) ? scopes : Object.keys(scopes || {});
      return {
        hasScope: (scope) => scopeArray.includes(scope),
        canFetchFrom: (type, url) => {
          var _a;
          const fetchUrls = (_a = external.fetch) === null || _a === void 0 ? void 0 : _a[type];
          if (!(fetchUrls === null || fetchUrls === void 0 ? void 0 : fetchUrls.length))
            return false;
          const allowList = fetchUrls.map(extractUrlString).filter((u) => u.length > 0);
          if (allowList.length === 0)
            return false;
          const egressFilter = new egress_1.EgressFilteringService(allowList);
          const egressFilterWithCSP = egressFilter;
          return type === "client" ? egressFilterWithCSP.isValidUrlCSP(url) : egressFilter.isValidUrl(url);
        },
        canLoadResource: (type, url) => {
          const resourceUrls = external[type];
          if (!(resourceUrls === null || resourceUrls === void 0 ? void 0 : resourceUrls.length))
            return false;
          const allowList = resourceUrls.map(extractUrlString).filter((u) => u.length > 0);
          if (allowList.length === 0)
            return false;
          const egressFilter = new egress_1.EgressFilteringService(allowList);
          const egressFilterWithCSP = egressFilter;
          return egressFilterWithCSP.isValidUrlCSP(url);
        },
        getScopes: () => scopeArray,
        getExternalPermissions: () => external,
        hasAnyPermissions: () => scopeArray.length > 0 || Object.keys(external).length > 0
      };
    }
    function checkScopes(requiredScopes, permissionUtils) {
      if (!(requiredScopes === null || requiredScopes === void 0 ? void 0 : requiredScopes.length)) {
        return void 0;
      }
      const missingScopes = requiredScopes.filter((scope) => !permissionUtils.hasScope(scope));
      return missingScopes.length > 0 ? missingScopes : void 0;
    }
    function checkFetchPermissions(requiredFetch, permissionUtils) {
      if (!(requiredFetch === null || requiredFetch === void 0 ? void 0 : requiredFetch.fetch)) {
        return void 0;
      }
      const missingFetch = {};
      FETCH_TYPES.forEach((type) => {
        var _a;
        const requiredUrls = (_a = requiredFetch.fetch) === null || _a === void 0 ? void 0 : _a[type];
        if (requiredUrls === null || requiredUrls === void 0 ? void 0 : requiredUrls.length) {
          const missingUrls = requiredUrls.filter((url) => !permissionUtils.canFetchFrom(type, url));
          if (missingUrls.length > 0) {
            missingFetch[type] = missingUrls;
          }
        }
      });
      return Object.keys(missingFetch).length > 0 ? missingFetch : void 0;
    }
    function checkResourcePermissions(requiredExternal, permissionUtils) {
      const missingResources = {};
      RESOURCE_TYPES.forEach((type) => {
        const requiredUrls = requiredExternal === null || requiredExternal === void 0 ? void 0 : requiredExternal[type];
        if (requiredUrls === null || requiredUrls === void 0 ? void 0 : requiredUrls.length) {
          const missingUrls = requiredUrls.filter((url) => !permissionUtils.canLoadResource(type, url));
          if (missingUrls.length > 0) {
            missingResources[type] = missingUrls;
          }
        }
      });
      return Object.keys(missingResources).length > 0 ? missingResources : void 0;
    }
    function checkExternalPermissions(requiredExternal, permissionUtils) {
      if (!requiredExternal) {
        return void 0;
      }
      const missingFetch = checkFetchPermissions(requiredExternal, permissionUtils);
      const missingResources = checkResourcePermissions(requiredExternal, permissionUtils);
      if (!missingFetch && !missingResources) {
        return void 0;
      }
      const missingExternal = {};
      if (missingFetch) {
        missingExternal.fetch = missingFetch;
      }
      if (missingResources) {
        Object.assign(missingExternal, missingResources);
      }
      return missingExternal;
    }
    function validateObjectField(value, fieldPath) {
      if (value !== void 0) {
        if (typeof value !== "object" || value === null || Array.isArray(value)) {
          throw new TypeError(`${fieldPath} should be an object, not ${Array.isArray(value) ? "an array" : `a ${typeof value}`}`);
        }
      }
    }
    function validateArrayField(value, fieldPath) {
      if (value !== void 0 && !Array.isArray(value)) {
        throw new TypeError(`${fieldPath} should be an array, not a ${typeof value}`);
      }
    }
    function validatePermissionShape(requiredPermissions) {
      validateArrayField(requiredPermissions.scopes, "scopes");
      const external = requiredPermissions.external;
      if (external === void 0)
        return;
      validateObjectField(external, "external");
      if (external.fetch !== void 0) {
        validateObjectField(external.fetch, "external.fetch");
        for (const type of FETCH_TYPES) {
          validateArrayField(external.fetch[type], `external.fetch.${type}`);
        }
      }
      for (const type of RESOURCE_TYPES) {
        validateArrayField(external[type], `external.${type}`);
      }
    }
    async function checkPermissions(requiredPermissions, runtimePermissions) {
      var _a;
      if (!requiredPermissions) {
        return { granted: false, missing: null };
      }
      validatePermissionShape(requiredPermissions);
      if (!((_a = requiredPermissions.scopes) === null || _a === void 0 ? void 0 : _a.length) && !requiredPermissions.external) {
        return { granted: true, missing: null };
      }
      let permissionsToCheck = runtimePermissions;
      if (!permissionsToCheck) {
        const context = await view_1.view.getContext();
        permissionsToCheck = context.permissions;
      }
      const permissionUtils = createPermissionUtils(permissionsToCheck);
      if (!permissionUtils) {
        return { granted: false, missing: null };
      }
      const missing = {};
      let hasAllRequiredPermissions = true;
      const missingScopes = checkScopes(requiredPermissions.scopes, permissionUtils);
      if (missingScopes) {
        missing.scopes = missingScopes;
        hasAllRequiredPermissions = false;
      }
      const missingExternal = checkExternalPermissions(requiredPermissions.external, permissionUtils);
      if (missingExternal) {
        missing.external = missingExternal;
        hasAllRequiredPermissions = false;
      }
      return {
        granted: hasAllRequiredPermissions,
        missing: hasAllRequiredPermissions ? null : missing
      };
    }
  }
});

// node_modules/@forge/bridge/out/permissions/index.js
var require_permissions2 = __commonJS({
  "node_modules/@forge/bridge/out/permissions/index.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var tslib_1 = (init_tslib_es6(), __toCommonJS(tslib_es6_exports));
    tslib_1.__exportStar(require_permissions(), exports);
    tslib_1.__exportStar(require_permissionsUtil(), exports);
  }
});

// node_modules/@forge/bridge/out/object-store/upload.js
var require_upload = __commonJS({
  "node_modules/@forge/bridge/out/object-store/upload.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.upload = exports.createUploadPromises = void 0;
    var invoke_1 = require_invoke2();
    var errors_1 = require_errors();
    var bridge_1 = require_bridge();
    var callBridge = (0, bridge_1.getCallBridge)();
    var base64ToBlob = (base64, mimeType) => {
      const byteCharacters = atob(base64);
      const byteNumbers = new Array(byteCharacters.length);
      for (let i = 0; i < byteCharacters.length; i++) {
        byteNumbers[i] = byteCharacters.charCodeAt(i);
      }
      const byteArray = new Uint8Array(byteNumbers);
      return new Blob([byteArray], { type: mimeType || "application/octet-stream" });
    };
    var getObjectMetadata = async (blob) => {
      const length = blob.size;
      const arrayBuffer = await blob.arrayBuffer();
      const hashBuffer = await crypto.subtle.digest("SHA-256", arrayBuffer);
      const hashArray = new Uint8Array(hashBuffer);
      const checksum = btoa(String.fromCharCode(...hashArray));
      const checksumType = "SHA256";
      return {
        length,
        checksum,
        checksumType
      };
    };
    var createUploadPromises = async ({ functionKey, objects, cdn }) => {
      if (!functionKey || functionKey.length === 0) {
        throw new errors_1.BridgeAPIError("functionKey is required to filter and generate presigned URLs");
      }
      if (!Array.isArray(objects) || objects.length === 0) {
        throw new errors_1.BridgeAPIError("objects array is required and must not be empty");
      }
      const blobs = objects.map((obj, index) => {
        if (obj instanceof Blob) {
          return obj;
        }
        const isBase64Object = obj && typeof obj === "object" && "data" in obj && typeof obj.data === "string";
        if (!isBase64Object) {
          throw new errors_1.BridgeAPIError(`Invalid object type at index ${index}. Only Blob or Base64Object (with data string and optional mimeType) are accepted.`);
        }
        try {
          return base64ToBlob(obj.data, obj.mimeType);
        } catch (e) {
          throw new errors_1.BridgeAPIError(`Invalid base64 data at index ${index}. The data string must be valid base64 encoded.`);
        }
      });
      const allObjectMetadata = await Promise.all(blobs.map((blob) => getObjectMetadata(blob)));
      const presignedURLsToObjectMetadata = await (0, invoke_1.invoke)(functionKey, {
        allObjectMetadata,
        cdn
      });
      if (!presignedURLsToObjectMetadata || typeof presignedURLsToObjectMetadata !== "object") {
        throw new errors_1.BridgeAPIError("Invalid response from functionKey");
      }
      const checksumToBlobMap = /* @__PURE__ */ new Map();
      const checksumToIndexMap = /* @__PURE__ */ new Map();
      blobs.forEach((blob, index) => {
        const metadata = allObjectMetadata[index];
        checksumToBlobMap.set(metadata.checksum, blob);
        checksumToIndexMap.set(metadata.checksum, index);
      });
      const uploadPromises = Object.entries(presignedURLsToObjectMetadata).map(([presignedUrl, metadata], entryIndex) => {
        const { key, checksum } = metadata;
        const hasChecksum = typeof checksum === "string" && checksum.length > 0;
        let object = hasChecksum ? checksumToBlobMap.get(checksum) : void 0;
        let index = hasChecksum ? checksumToIndexMap.get(checksum) : void 0;
        if (index === void 0 || !object) {
          object = blobs[entryIndex];
          index = object ? entryIndex : void 0;
        }
        if (index === void 0) {
          return {
            promise: Promise.resolve({
              success: false,
              key,
              error: `Index not found for upload target ${key}`
            }),
            index: -1
          };
        }
        if (!object) {
          return {
            promise: Promise.resolve({
              success: false,
              key,
              error: `Blob not found for upload target ${key}`
            }),
            index
          };
        }
        const uploadPromise = (async () => {
          try {
            const response = await fetch(presignedUrl, {
              method: "PUT",
              body: object,
              headers: {
                "Content-Type": object.type || "application/octet-stream",
                "Content-Length": object.size.toString()
              }
            });
            return {
              success: response.ok,
              key,
              status: response.status,
              error: response.ok ? void 0 : `Upload failed with status ${response.status}`
            };
          } catch (error) {
            return {
              success: false,
              key,
              status: 503,
              error: error instanceof Error ? error.message : "Upload failed"
            };
          }
        })();
        return { promise: uploadPromise, index, objectType: object.type, objectSize: object.size };
      });
      return uploadPromises;
    };
    exports.createUploadPromises = createUploadPromises;
    var upload = async ({ functionKey, objects, cdn }) => {
      void callBridge("trackObjectStoreAction", { action: "upload" });
      const uploadPromises = await (0, exports.createUploadPromises)({ functionKey, objects, cdn });
      const results = await Promise.all(uploadPromises.map((item) => item.promise));
      return results;
    };
    exports.upload = upload;
  }
});

// node_modules/@forge/bridge/out/object-store/deleteObjects.js
var require_deleteObjects = __commonJS({
  "node_modules/@forge/bridge/out/object-store/deleteObjects.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.deleteObjects = void 0;
    var invoke_1 = require_invoke2();
    var errors_1 = require_errors();
    var bridge_1 = require_bridge();
    var callBridge = (0, bridge_1.getCallBridge)();
    var deleteObjects = async ({ functionKey, keys, cdn }) => {
      void callBridge("trackObjectStoreAction", { action: "delete" });
      if (!functionKey || functionKey.length === 0) {
        throw new errors_1.BridgeAPIError("functionKey is required to delete objects");
      }
      if (!Array.isArray(keys) || keys.length === 0) {
        throw new errors_1.BridgeAPIError("keys array is required and must not be empty");
      }
      await Promise.all(keys.map(async (key) => {
        await (0, invoke_1.invoke)(functionKey, { key, cdn });
      }));
    };
    exports.deleteObjects = deleteObjects;
  }
});

// node_modules/@forge/bridge/out/object-store/download.js
var require_download = __commonJS({
  "node_modules/@forge/bridge/out/object-store/download.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.download = void 0;
    var invoke_1 = require_invoke2();
    var errors_1 = require_errors();
    var bridge_1 = require_bridge();
    var callBridge = (0, bridge_1.getCallBridge)();
    var download = async ({ functionKey, keys, cdn }) => {
      void callBridge("trackObjectStoreAction", { action: "download" });
      if (!functionKey || functionKey.length === 0) {
        throw new errors_1.BridgeAPIError("functionKey is required to filter and generate download URLs");
      }
      if (!Array.isArray(keys) || keys.length === 0) {
        throw new errors_1.BridgeAPIError("keys array is required and must not be empty");
      }
      const downloadUrlsTokeys = await (0, invoke_1.invoke)(functionKey, {
        keys,
        cdn
      });
      if (!downloadUrlsTokeys || typeof downloadUrlsTokeys !== "object") {
        throw new errors_1.BridgeAPIError("Invalid response from functionKey");
      }
      const downloadPromises = Object.entries(downloadUrlsTokeys).map(async ([downloadUrl, key]) => {
        try {
          const response = await fetch(downloadUrl, {
            method: "GET"
          });
          if (!response.ok) {
            return {
              success: false,
              key,
              status: response.status,
              error: `Download failed with status ${response.status}`
            };
          }
          const blob = await response.blob();
          return {
            success: true,
            key,
            blob,
            status: response.status
          };
        } catch (error) {
          return {
            success: false,
            key,
            status: 503,
            error: error instanceof Error ? error.message : "Download failed"
          };
        }
      });
      const results = await Promise.all(downloadPromises);
      return results;
    };
    exports.download = download;
  }
});

// node_modules/@forge/bridge/out/object-store/getMetadata.js
var require_getMetadata = __commonJS({
  "node_modules/@forge/bridge/out/object-store/getMetadata.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.getMetadata = void 0;
    var index_1 = require_invoke2();
    var errors_1 = require_errors();
    var bridge_1 = require_bridge();
    var callBridge = (0, bridge_1.getCallBridge)();
    var getMetadata = async ({ functionKey, keys, cdn }) => {
      void callBridge("trackObjectStoreAction", { action: "getMetadata" });
      if (!functionKey || functionKey.length === 0) {
        throw new errors_1.BridgeAPIError("functionKey is required to filter and generate object metadata");
      }
      if (!Array.isArray(keys) || keys.length === 0) {
        throw new errors_1.BridgeAPIError("keys array is required and must not be empty");
      }
      const results = await Promise.all(keys.map(async (key) => {
        const result = await (0, index_1.invoke)(functionKey, { key, cdn });
        if (!result || typeof result !== "object") {
          return {
            key,
            error: "Invalid response from functionKey"
          };
        }
        return result;
      }));
      return results;
    };
    exports.getMetadata = getMetadata;
  }
});

// node_modules/@forge/bridge/out/object-store/objectStore.js
var require_objectStore = __commonJS({
  "node_modules/@forge/bridge/out/object-store/objectStore.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.createUploadPromises = exports.objectStore = void 0;
    var upload_1 = require_upload();
    Object.defineProperty(exports, "createUploadPromises", { enumerable: true, get: function() {
      return upload_1.createUploadPromises;
    } });
    var deleteObjects_1 = require_deleteObjects();
    var download_1 = require_download();
    var getMetadata_1 = require_getMetadata();
    exports.objectStore = {
      upload: upload_1.upload,
      download: download_1.download,
      getMetadata: getMetadata_1.getMetadata,
      delete: deleteObjects_1.deleteObjects
    };
  }
});

// node_modules/@forge/bridge/out/object-store/types.js
var require_types2 = __commonJS({
  "node_modules/@forge/bridge/out/object-store/types.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
  }
});

// node_modules/@forge/bridge/out/object-store/index.js
var require_object_store = __commonJS({
  "node_modules/@forge/bridge/out/object-store/index.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var tslib_1 = (init_tslib_es6(), __toCommonJS(tslib_es6_exports));
    tslib_1.__exportStar(require_objectStore(), exports);
    tslib_1.__exportStar(require_types2(), exports);
  }
});

// node_modules/@forge/bridge/out/featureFlags/evaluator.js
var require_evaluator = __commonJS({
  "node_modules/@forge/bridge/out/featureFlags/evaluator.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.Evaluator = void 0;
    var Evaluator = class {
      constructor(results) {
        this.results = results;
      }
      checkFlag(flagName, defaultValue) {
        if (!this.results || !this.results.feature_flags) {
          return defaultValue;
        }
        const featureFlags = this.results.feature_flags;
        let hashedValue = "";
        try {
          hashedValue = this.getHashedValue(flagName);
        } catch (err) {
          console.error("Unexpected error occurred while evaluating flag ", err);
          return defaultValue;
        }
        if (!hashedValue) {
          return defaultValue;
        }
        const evaluatedFlag = featureFlags[hashedValue];
        if (evaluatedFlag) {
          if (evaluatedFlag.disabled) {
            return false;
          }
          return evaluatedFlag.value;
        }
        return defaultValue;
      }
      shutDown() {
        this.results = void 0;
      }
      // To be Updated with proper hashing function
      getHashedValue(flagName) {
        if (typeof flagName !== "string") {
          return "";
        }
        const input = flagName.trim();
        if (input.length === 0) {
          return "";
        }
        let hash = 5381;
        for (let i = 0; i < input.length; i += 1) {
          const charCode = input.charCodeAt(i);
          hash = (hash << 5) + hash + charCode;
          hash |= 0;
        }
        return (hash >>> 0).toString();
      }
    };
    exports.Evaluator = Evaluator;
  }
});

// node_modules/@forge/bridge/out/featureFlags/initFeatureFlags.js
var require_initFeatureFlags = __commonJS({
  "node_modules/@forge/bridge/out/featureFlags/initFeatureFlags.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.initFeatureFlags = void 0;
    var bridge_1 = require_bridge();
    var errors_1 = require_errors();
    var utils_1 = require_utils();
    var maxOps = 500;
    var intervalInMs = 1e3 * 25;
    var callBridge = (0, bridge_1.getCallBridge)();
    var validatePayload = (payload) => {
      if (!payload || !payload.user || !payload.config) {
        throw new errors_1.BridgeAPIError("Missing required parameters. Parameter user is required in the payload.");
      }
      if (!payload.config.environment || !["development", "staging", "production"].includes(payload.config.environment)) {
        throw new errors_1.BridgeAPIError("Invalid environment. Valid environments are: development, staging, production");
      }
      if (Object.values(payload).some((val) => typeof val === "function")) {
        throw new errors_1.BridgeAPIError("Passing functions as part of the payload is not supported!");
      }
    };
    var _initFeatureFlags = (payload) => {
      validatePayload(payload);
      return callBridge("initFeatureFlags", { user: payload.user, config: payload.config });
    };
    exports.initFeatureFlags = (0, utils_1.withRateLimiter)(_initFeatureFlags, maxOps, intervalInMs, `Feature flags initialisation calls are rate limited at ${maxOps}req/${intervalInMs / 1e3}s`);
  }
});

// node_modules/@forge/bridge/out/featureFlags/featureFlags.js
var require_featureFlags = __commonJS({
  "node_modules/@forge/bridge/out/featureFlags/featureFlags.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.FeatureFlags = void 0;
    var errors_1 = require_errors();
    var evaluator_1 = require_evaluator();
    var initFeatureFlags_1 = require_initFeatureFlags();
    var isInvalidResponse = (result) => !result || typeof result !== "object" || !result.feature_flags || typeof result.feature_flags !== "object";
    var FeatureFlags = class {
      constructor() {
        this.initialized = false;
      }
      /**
       * Initialize the feature flags client
       */
      async initialize(user, config = { environment: "development" }) {
        if (this.isInitialized()) {
          return;
        }
        if (!(config === null || config === void 0 ? void 0 : config.environment)) {
          config.environment = "development";
        }
        const result = await (0, initFeatureFlags_1.initFeatureFlags)({ user, config });
        if (isInvalidResponse(result)) {
          throw new errors_1.BridgeAPIError("Failed to load feature flags");
        }
        this.initialized = true;
        this.evaluator = new evaluator_1.Evaluator(result);
      }
      /**
       * Check if a feature flag is enabled for the user
       */
      checkFlag(flagName, defaultValue = false) {
        if (!this.isInitialized() || !this.evaluator) {
          throw new Error("FeatureFlags not initialized. Call initialize() first.");
        }
        return this.evaluator.checkFlag(flagName, defaultValue);
      }
      /**
       * Shutdown the feature flags client
       */
      shutdown() {
        if (!this.isInitialized()) {
          return;
        }
        this.initialized = false;
        this.evaluator.shutDown();
      }
      isInitialized() {
        return this.initialized;
      }
    };
    exports.FeatureFlags = FeatureFlags;
  }
});

// node_modules/@forge/bridge/out/featureFlags/index.js
var require_featureFlags2 = __commonJS({
  "node_modules/@forge/bridge/out/featureFlags/index.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.FeatureFlags = void 0;
    var featureFlags_1 = require_featureFlags();
    Object.defineProperty(exports, "FeatureFlags", { enumerable: true, get: function() {
      return featureFlags_1.FeatureFlags;
    } });
  }
});

// node_modules/@forge/bridge/out/frontendCustomMetrics/frontendCustomMetrics.js
var require_frontendCustomMetrics = __commonJS({
  "node_modules/@forge/bridge/out/frontendCustomMetrics/frontendCustomMetrics.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.frontendCustomMetrics = void 0;
    var bridge_1 = require_bridge();
    var errors_1 = require_errors();
    var callBridge = (0, bridge_1.getCallBridge)();
    var emit = async (customMetricName, value) => {
      await callBridge("emitFrontendCustomMetric", {
        customMetricName,
        value
      });
    };
    var MAX_METRIC_NAME_LENGTH = 50;
    var METRIC_NAME_REGEX = /^[a-zA-Z0-9]([a-zA-Z0-9.-]*[a-zA-Z0-9])?$/;
    var validateMetricName = (name) => {
      if (name.trim().length === 0) {
        throw new errors_1.BridgeAPIError("Custom metric name cannot be empty");
      }
      if (name.length > MAX_METRIC_NAME_LENGTH) {
        throw new errors_1.BridgeAPIError(`Custom metric name cannot exceed ${MAX_METRIC_NAME_LENGTH} characters`);
      }
      if (!METRIC_NAME_REGEX.test(name)) {
        throw new errors_1.BridgeAPIError("Custom metric name must start and end with alphanumeric characters and can only contain letters, numbers, dots (.), and hyphens (-)");
      }
      if (name.includes("..") || name.includes("--")) {
        throw new errors_1.BridgeAPIError("Custom metric name cannot contain consecutive dots or hyphens");
      }
    };
    var counter = (name) => {
      validateMetricName(name);
      return {
        incr: () => emit(name, 1),
        incrBy: (value) => {
          if (value <= 0) {
            throw new errors_1.BridgeAPIError("Counter value must be a positive number");
          }
          return emit(name, value);
        }
      };
    };
    exports.frontendCustomMetrics = { counter };
  }
});

// node_modules/@forge/bridge/out/frontendCustomMetrics/index.js
var require_frontendCustomMetrics2 = __commonJS({
  "node_modules/@forge/bridge/out/frontendCustomMetrics/index.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var tslib_1 = (init_tslib_es6(), __toCommonJS(tslib_es6_exports));
    tslib_1.__exportStar(require_frontendCustomMetrics(), exports);
  }
});

// node_modules/@forge/bridge/out/index.js
var require_out3 = __commonJS({
  "node_modules/@forge/bridge/out/index.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.i18n = exports.NavigationTarget = void 0;
    var tslib_1 = (init_tslib_es6(), __toCommonJS(tslib_es6_exports));
    var targets_1 = require_targets();
    Object.defineProperty(exports, "NavigationTarget", { enumerable: true, get: function() {
      return targets_1.NavigationTarget;
    } });
    tslib_1.__exportStar(require_invoke2(), exports);
    tslib_1.__exportStar(require_invoke_endpoint2(), exports);
    tslib_1.__exportStar(require_view2(), exports);
    tslib_1.__exportStar(require_router2(), exports);
    tslib_1.__exportStar(require_modal2(), exports);
    tslib_1.__exportStar(require_panel2(), exports);
    tslib_1.__exportStar(require_fetch2(), exports);
    tslib_1.__exportStar(require_requestTeamworkGraph(), exports);
    tslib_1.__exportStar(require_flag2(), exports);
    tslib_1.__exportStar(require_events2(), exports);
    tslib_1.__exportStar(require_realtime2(), exports);
    tslib_1.__exportStar(require_rovo2(), exports);
    tslib_1.__exportStar(require_cookieConsent(), exports);
    exports.i18n = tslib_1.__importStar(require_i18n());
    tslib_1.__exportStar(require_permissions2(), exports);
    tslib_1.__exportStar(require_object_store(), exports);
    tslib_1.__exportStar(require_featureFlags2(), exports);
    tslib_1.__exportStar(require_frontendCustomMetrics2(), exports);
  }
});

// src/ui/app.js
var import_bridge = __toESM(require_out3(), 1);

// src/ui/fence.js
var POST_HEIGHT = { blocker: 44, major: 36, minor: 28 };
var POST_WIDTH = 8;
var POST_GAP = 14;
var BAY_GAP = 28;
var RAIL_BREAK = 5;
var LABEL_CHAR_PX = 7.3;
var LABEL_ROW_STEP = 16;
var BAY_LABEL_CHAR_PX = 6.9;
var BAY_LABEL_ROW_STEP = 16;
var BAY_LABEL_GAP = 8;
var LABEL_PAD_PX = 8;
var bayLabelWidth = (text) => Math.ceil(String(text).length * BAY_LABEL_CHAR_PX);
var BAY_ORDER = { "confluence-page": 0, "twg-goal": 1, "twg-team": 2, "jira-issue": 3, policy: 4 };
function bayLabel(citation) {
  const short2 = String(citation.title ?? citation.id ?? "").split(":")[0].trim();
  const version = /v(\d+)/.exec(String(citation.detail ?? ""));
  return version ? `${short2} \xB7 v${version[1]}` : short2;
}
function shortBayLabel(citation, label) {
  if (citation?.type === "jira-issue" && citation.id) return String(citation.id);
  if (citation?.type === "confluence-page") return String(label).split(" \xB7 ")[0].replace(/^ADR-/, "");
  return label;
}
function packBayLabels(bays, groundY, maxRight, narrow) {
  const rowRight = [];
  return bays.map((bay) => {
    let text = narrow ? bay.shortLabel : bay.label;
    let width = bayLabelWidth(text);
    if (width > maxRight) {
      const chars = Math.max(4, Math.floor(maxRight / BAY_LABEL_CHAR_PX) - 1);
      text = `${text.slice(0, chars).trimEnd()}\u2026`;
      width = bayLabelWidth(text);
    }
    const x = bay.x0 + width > maxRight ? Math.max(0, maxRight - width) : bay.x0;
    let row = 0;
    while (row < rowRight.length && x < rowRight[row] + BAY_LABEL_GAP) row += 1;
    rowRight[row] = x + width;
    return {
      key: bay.key,
      text,
      full: bay.fullLabel || bay.label,
      x,
      y: groundY + 16 + row * BAY_LABEL_ROW_STEP,
      row,
      width
    };
  });
}
function bayKeyOf(check) {
  const type = check.citation?.type ?? "policy";
  if (type === "twg-goal") return "bay:goals";
  if (type === "twg-team") return "bay:teams";
  if (type === "policy") return "bay:policy";
  return `bay:${type}:${check.citation?.id ?? "unknown"}`;
}
function layoutFence(checks, options = {}) {
  const width = options.width ?? 640;
  const withBreachLabels = options.breachLabels !== false;
  const bays = /* @__PURE__ */ new Map();
  for (const check of checks ?? []) {
    const key = bayKeyOf(check);
    if (!bays.has(key)) {
      bays.set(key, {
        key,
        type: check.citation?.type ?? "policy",
        citation: check.citation,
        label: check.citation?.type === "twg-goal" ? "Goals" : check.citation?.type === "twg-team" ? "Teams" : check.citation?.type === "policy" ? "Policy" : bayLabel(check.citation ?? {}),
        fullLabel: check.citation?.title ?? "",
        posts: []
      });
    }
    bays.get(key).posts.push(check);
  }
  const ordered = [...bays.values()].sort((a, b) => {
    const ao = BAY_ORDER[a.type] ?? 9;
    const bo = BAY_ORDER[b.type] ?? 9;
    if (ao !== bo) return ao - bo;
    return a.label < b.label ? -1 : a.label > b.label ? 1 : 0;
  });
  const narrow = width < 480;
  const mid = width >= 480 && width < 720;
  const postWidth = narrow ? 6 : POST_WIDTH;
  const postGap = narrow ? 7 : mid ? 12 : POST_GAP;
  const bayGap = narrow ? 14 : BAY_GAP;
  const labelled = [...bays.values()].flatMap((bay) => bay.posts).filter((check) => check.verdict === "fail").map((check) => narrow ? String(check.invariantId).replace(/^INV-/, "") : check.invariantId);
  const widestLabel = withBreachLabels ? labelled.reduce((max, label) => Math.max(max, label.length), 0) : 0;
  const padLeft = withBreachLabels ? Math.ceil(widestLabel * LABEL_CHAR_PX / 2) + postWidth + 4 : 2;
  const placeBays = (spread) => {
    let cursor2 = padLeft;
    const placed = ordered.map((bay, bayIndex) => {
      const x0 = cursor2;
      const shortLabel = shortBayLabel(bay.citation, bay.label);
      const posts = bay.posts.map((check, i) => {
        const height = POST_HEIGHT[check.severity] ?? POST_HEIGHT.major;
        const x = x0 + i * (postWidth + postGap);
        return {
          check,
          x,
          width: postWidth,
          height,
          verdict: check.verdict,
          snapped: check.verdict === "fail",
          severity: check.severity,
          invariantId: check.invariantId,
          label: narrow ? String(check.invariantId).replace(/^INV-/, "") : check.invariantId,
          ariaLabel: `${check.invariantId}, ${check.severity}, ${check.verdict}s. ${check.title}. Source: ${String(check.citation?.title ?? "").split(":")[0]}.`
        };
      });
      const first = posts[0];
      const last = posts[posts.length - 1];
      const railStart = first.x;
      const railEnd = last.x + postWidth;
      const segments = [];
      let segmentStart = railStart;
      for (const post of posts) {
        if (!post.snapped) continue;
        if (post.x - RAIL_BREAK > segmentStart) {
          segments.push([segmentStart, post.x - RAIL_BREAK]);
        }
        segmentStart = Math.max(segmentStart, post.x + postWidth + RAIL_BREAK);
      }
      if (railEnd > segmentStart) segments.push([segmentStart, railEnd]);
      const bayRight = railEnd;
      const labelRight = x0 + bayLabelWidth(narrow ? shortLabel : bay.label);
      cursor2 = spread ? Math.max(bayRight + bayGap, labelRight + BAY_LABEL_GAP) : bayRight + bayGap;
      return {
        bayIndex,
        key: bay.key,
        type: bay.type,
        label: bay.label,
        shortLabel,
        fullLabel: bay.fullLabel,
        x0,
        x1: bayRight,
        labelRight,
        posts,
        rails: segments,
        breachCount: posts.filter((p) => p.snapped).length
      };
    });
    const right = Math.max(
      0,
      ...placed.map((bay) => Math.max(bay.x1, bay.labelRight)),
      ...placed.flatMap(
        (bay) => bay.posts.filter((post) => post.snapped && withBreachLabels).map((post) => post.x + post.width / 2 + (post.label.length * LABEL_CHAR_PX + LABEL_PAD_PX) / 2 + 6)
      )
    );
    return { placed, cursor: cursor2, right };
  };
  const compact = placeBays(false);
  const spreadOut = placeBays(true);
  const chosen = spreadOut.right + 2 <= width ? spreadOut : compact;
  const prelimBays = chosen.placed;
  const cursor = chosen.cursor;
  const rowRightEdges = [];
  const packedLabels = [];
  let maxLabelRight = 0;
  for (const bay of prelimBays) {
    for (const post of bay.posts) {
      if (!post.snapped || !withBreachLabels) continue;
      const cx = post.x + post.width / 2;
      const boxW = Math.ceil(post.label.length * LABEL_CHAR_PX) + LABEL_PAD_PX;
      const left = cx - boxW / 2;
      const right = cx + boxW / 2;
      let row = 0;
      while (row < rowRightEdges.length && left < rowRightEdges[row] + 6) {
        row += 1;
      }
      rowRightEdges[row] = right;
      if (right > maxLabelRight) maxLabelRight = right;
      packedLabels.push({
        invariantId: post.invariantId,
        label: post.label,
        x: cx,
        row,
        left,
        right,
        post
      });
    }
  }
  const labelRows = rowRightEdges.length;
  const labelHeight = !withBreachLabels ? 10 : labelRows === 0 ? 18 : Math.max(18, labelRows * LABEL_ROW_STEP + 12);
  const groundY = labelHeight + POST_HEIGHT.blocker + 8;
  const laidOutBays = prelimBays.map((bay) => ({
    ...bay,
    posts: bay.posts.map((post) => ({
      ...post,
      // Posts stand on the ground: a shorter post is shorter, not raised.
      top: groundY - post.height,
      bottom: groundY
    }))
  }));
  const breachLabels = packedLabels.map((item) => ({
    invariantId: item.invariantId,
    label: item.label,
    x: item.x,
    y: groundY - POST_HEIGHT.blocker - 7 - item.row * LABEL_ROW_STEP,
    row: item.row,
    postTop: groundY - item.post.height,
    left: item.left,
    right: item.right
  }));
  const totalWidth = Math.max(0, cursor - bayGap, Math.ceil(maxLabelRight) + 6);
  const broken = laidOutBays.flatMap((bay) => bay.posts.filter((p) => p.snapped));
  const bayLabels = packBayLabels(laidOutBays, groundY, Math.max(totalWidth, width), narrow);
  const bayLabelRows = bayLabels.reduce((max, label) => Math.max(max, label.row + 1), 0);
  return {
    width: totalWidth,
    narrow,
    bayLabels,
    bayLabelRows,
    // Bottom of the last bay-label row, so the drill can stack its dots below it.
    labelsBottom: groundY + 16 + Math.max(0, bayLabelRows - 1) * BAY_LABEL_ROW_STEP + 4,
    padLeft,
    availableWidth: width,
    overflow: totalWidth > width,
    groundY,
    labelHeight,
    bays: laidOutBays,
    posts: laidOutBays.flatMap((bay) => bay.posts),
    broken,
    breachLabels,
    counts: {
      total: (checks ?? []).length,
      broken: broken.length,
      sources: new Set(broken.map((p) => bayKeyOf(p.check))).size
    }
  };
}
function fenceCaption(report, layout) {
  const total = layout.counts.total;
  const broken = layout.counts.broken;
  const sources = layout.counts.sources;
  const warns = (report?.checks ?? []).filter((c) => c.verdict === "warn").length;
  const hold = (report?.checks ?? []).filter((c) => c.verdict === "pass").length;
  if (!report) {
    return { headline: "No change submitted", detail: `${total} rule${total === 1 ? "" : "s"} govern this issue`, tone: "muted" };
  }
  if (report.verdict === "FAIL") {
    return {
      headline: `${broken} breach${broken === 1 ? "" : "es"}`,
      detail: `from ${sources} source${sources === 1 ? "" : "s"} \xB7 ${total} rules`,
      tone: "breach"
    };
  }
  if (report.verdict === "WARN") {
    return {
      headline: `${warns} rule${warns === 1 ? "" : "s"} unverified`,
      detail: `${hold} hold \xB7 ${total} rules`,
      tone: "warn"
    };
  }
  return { headline: "Fence intact", detail: `${total} of ${total} rules hold`, tone: "pass" };
}
function layoutDrill(report, layout) {
  if (!report || !Array.isArray(report.cases)) {
    return { dots: [], controls: [], ghosts: [], labels: { controls: null, retired: null }, lane: false, caption: null };
  }
  const postByInvariant = new Map(layout.posts.map((post) => [post.check.invariantId, post]));
  const dotTop = (layout.labelsBottom ?? layout.groundY + 20) + 6;
  const stacks = /* @__PURE__ */ new Map();
  const dots = [];
  const controls = [];
  const ghosts = [];
  for (const testCase of report.cases) {
    if (testCase.kind === "violation") {
      const post = postByInvariant.get(testCase.targetInvariantId);
      if (!post) continue;
      const depth = stacks.get(post.check.invariantId) ?? 0;
      stacks.set(post.check.invariantId, depth + 1);
      dots.push({
        caseId: testCase.id,
        invariantId: testCase.targetInvariantId,
        x: post.x + post.width / 2,
        // Clear of the bay-label rows so the two never overlap.
        y: dotTop + depth * 11,
        caught: Boolean(testCase.detected),
        missed: !testCase.detected,
        description: testCase.description
      });
      continue;
    }
    if (testCase.kind === "superseded-trap") {
      const rightEdge = Math.max(0, ...layout.bays.map((bay) => bay.x1));
      const x = rightEdge + 34 + ghosts.length * 14;
      ghosts.push({
        caseId: testCase.id,
        invariantId: testCase.targetInvariantId,
        x,
        y: layout.groundY,
        height: POST_HEIGHT.major,
        width: POST_WIDTH,
        fired: testCase.actualVerdict === "FAIL",
        description: testCase.description
      });
      continue;
    }
    const lastBay = layout.bays[layout.bays.length - 1];
    const baseX = (lastBay ? lastBay.x1 : 0) + 28 + controls.length * 18;
    controls.push({
      caseId: testCase.id,
      x: baseX,
      y: dotTop,
      clean: testCase.ok,
      falseAlarm: !testCase.ok,
      description: testCase.description
    });
  }
  if (controls.length > 0) {
    const controlsRight = Math.max(...controls.map((control) => control.x)) + 8;
    ghosts.forEach((ghost, index) => {
      ghost.x = Math.max(ghost.x, controlsRight + 20 + index * 14);
    });
  }
  const WORD_PX = 7.2;
  const labels = {
    controls: controls.length > 0 ? { x: controls[0].x - 2, y: dotTop + 20 } : null,
    retired: ghosts.length > 0 ? { x: ghosts[0].x - 2, y: ghosts[0].y - ghosts[0].height - 6 } : null
  };
  const rightmost = Math.max(
    0,
    ...controls.map((control) => control.x + 9),
    ...ghosts.map((ghost) => ghost.x + "retired".length * WORD_PX)
  );
  let lane = false;
  if (layout.narrow && layout.availableWidth && rightmost > layout.availableWidth) {
    lane = true;
    const laneY = Math.max(dotTop, ...dots.map((dot) => dot.y)) + 22;
    let x = (layout.bays[0]?.x0 ?? 0) + 4;
    controls.forEach((control, index) => {
      control.x = x + index * 14;
      control.y = laneY;
    });
    if (controls.length > 0) {
      x = controls[controls.length - 1].x + 14;
      labels.controls = { x, y: laneY + 4 };
      x += "controls".length * WORD_PX + 16;
    }
    ghosts.forEach((ghost, index) => {
      ghost.x = x + index * 12;
      ghost.height = 20;
      ghost.y = laneY + 10;
    });
    if (ghosts.length > 0) {
      labels.retired = { x: ghosts[ghosts.length - 1].x + POST_WIDTH + 6, y: laneY + 4 };
    }
  }
  const violations = report.violations ?? 0;
  const caught = report.violationsDetected ?? 0;
  const trapCount = ghosts.length;
  const trapSilent = ghosts.every((ghost) => !ghost.fired);
  return {
    dots,
    controls,
    ghosts,
    labels,
    lane,
    caption: {
      headline: `${caught} of ${violations} caught`,
      detail: `${report.falsePasses?.length ?? 0} false passes \xB7 ${report.controlsClean ?? 0}/${report.controls ?? 0} controls clean` + (trapCount > 0 ? trapSilent ? " \xB7 retired rule silent" : " \xB7 RETIRED RULE FIRED" : "") + (report.uncoveredRuleIds?.length ? ` \xB7 ${report.uncoveredRuleIds.length} rule${report.uncoveredRuleIds.length === 1 ? "" : "s"} asserted, not proven` : ""),
      tone: report.passed ? "pass" : "breach"
    }
  };
}

// src/ui/app.js
var state = {
  context: null,
  panel: null,
  view: "submission",
  selectedReceiptId: null,
  drill: null,
  drillPending: false,
  inactiveOpen: false,
  noticesOpen: false,
  attestationsOpen: false,
  drawerOpen: false,
  drawerBusy: false,
  drawerError: null,
  expanded: /* @__PURE__ */ new Set(),
  holdingOpen: false,
  showAllEvidence: /* @__PURE__ */ new Set(),
  showCases: false,
  toast: null,
  // The violating sample and the compliant one are mutually exclusive: filling the form with one
  // and rendering the other's preview would describe a submission the judge is not about to make.
  sample: null,
  sampleBusy: false,
  compliant: null,
  compliantBusy: false,
  draftDiff: "",
  draftRollback: "",
  draftLinked: "",
  draftApprovals: "",
  draftChecklist: {}
};
async function boot() {
  try {
    const context = await import_bridge.view.getContext();
    state.context = context;
  } catch (error) {
    renderFatal("This panel must be opened inside Jira.", error);
    return;
  }
  try {
    await import_bridge.view.theme.enable();
  } catch {
  }
  const issueKey = state.context?.extension?.issue?.key ?? null;
  if (!issueKey) {
    renderFatal("No issue key in the panel context.", null);
    return;
  }
  await load(issueKey);
}
async function load(issueKey) {
  renderLoading(issueKey);
  try {
    state.panel = await (0, import_bridge.invoke)("getPanel", {
      issueKey,
      receiptId: state.selectedReceiptId ?? void 0
    });
    state.panel.loadedIssueKey = issueKey;
  } catch (error) {
    state.panel = null;
    renderFatal(`SpecFence could not compile context for ${issueKey}.`, error);
    return;
  }
  render();
}
function el(tag, attrs = {}, children = []) {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(attrs)) {
    if (value === null || value === void 0 || value === false) continue;
    if (key === "class") node.className = value;
    else if (key === "text") node.textContent = value;
    else if (key.startsWith("on") && typeof value === "function") {
      node.addEventListener(key.slice(2).toLowerCase(), value);
    } else if (key === "dataset") {
      for (const [k, v] of Object.entries(value)) node.dataset[k] = String(v);
    } else if (key === "value") {
      node.value = String(value);
    } else if (key === "checked") {
      node.checked = Boolean(value);
    } else node.setAttribute(key, String(value));
  }
  for (const child of [].concat(children)) {
    if (child === null || child === void 0 || child === false) continue;
    node.appendChild(typeof child === "string" ? document.createTextNode(child) : child);
  }
  return node;
}
var svgEl = (tag, attrs = {}) => {
  const node = document.createElementNS("http://www.w3.org/2000/svg", tag);
  for (const [key, value] of Object.entries(attrs)) {
    if (value === null || value === void 0) continue;
    node.setAttribute(key, String(value));
  }
  return node;
};
function short(value, len = 8) {
  if (!value) return "\u2014";
  return value.length > len ? `${value.slice(0, len)}\u2026` : value;
}
function relTime(iso) {
  if (!iso) return "unknown";
  const delta = Date.now() - Date.parse(iso);
  if (Number.isNaN(delta)) return "unknown";
  const minutes = Math.round(delta / 6e4);
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours} h ago`;
  return `${Math.round(hours / 24)} d ago`;
}
function severityRank(severity) {
  return severity === "blocker" ? 0 : severity === "major" ? 1 : 2;
}
var ICONS = {
  chevron: { box: 16, paths: ["M6 4l4 4-4 4"] },
  info: { box: 16, circle: true, paths: ["M8 7.25v4", "M8 4.75v.01"] },
  warn: { box: 16, paths: ["M8 2.5l6 10.5H2z", "M8 6.5v3", "M8 11.25v.01"] },
  error: { box: 16, circle: true, paths: ["M8 4.75v3.75", "M8 11.25v.01"] }
};
function icon(name, extraClass = "") {
  const spec = ICONS[name];
  const svg = svgEl("svg", {
    class: `sf-icon sf-icon-${name}${extraClass ? ` ${extraClass}` : ""}`,
    viewBox: `0 0 ${spec.box} ${spec.box}`,
    width: spec.box,
    height: spec.box,
    "aria-hidden": "true",
    focusable: "false"
  });
  if (spec.circle) svg.appendChild(svgEl("circle", { cx: 8, cy: 8, r: 6.25 }));
  for (const d of spec.paths) svg.appendChild(svgEl("path", { d }));
  return svg;
}
function statusDot(tone) {
  return el("span", { class: `sf-status sf-status-${tone ?? "muted"}`, "aria-hidden": "true" });
}
var NOTICE_ICON = { info: "info", warn: "warn", breach: "error", neutral: "info" };
function notice(level, children, extraClass = "") {
  return el("div", { class: `sf-notice sf-notice-${level}${extraClass ? ` ${extraClass}` : ""}` }, [
    icon(NOTICE_ICON[level] ?? "info"),
    el("div", { class: "sf-notice-body" }, children)
  ]);
}
function disclosure(open, label, onClick) {
  return el(
    "button",
    {
      type: "button",
      class: "sf-holding-toggle",
      "aria-expanded": open ? "true" : "false",
      onClick
    },
    [icon("chevron", open ? "sf-open" : ""), el("span", { text: label })]
  );
}
function measureFenceWidth(root) {
  const probe = el("div", { class: "sf-panel sf-probe", "aria-hidden": "true" }, [
    el("div", { class: "sf-fence-measure", id: "sf-fence-measure" })
  ]);
  root.appendChild(probe);
  const width = probe.firstChild.clientWidth;
  probe.remove();
  return width > 0 ? width : 600;
}
function renderFence(panel, report, width) {
  const layout = layoutFence(report?.checks ?? panel.compiled.invariants.map((inv) => ({
    invariantId: inv.id,
    kind: inv.kind,
    title: inv.title,
    severity: inv.severity,
    // No submission yet: draw every rule upright and neutral.
    verdict: "skipped",
    reason: "",
    evidence: [],
    citation: inv.source
  })), { width, breachLabels: false });
  const drill = state.drill ? layoutDrill(state.drill.report, layout) : null;
  const LABEL_PX = 7.2;
  const drillRight = drill ? Math.max(
    0,
    ...drill.dots.map((d) => d.x + 4),
    ...drill.controls.map((c) => c.x + 9),
    ...drill.ghosts.map((g) => g.x + g.width),
    ...drill.labels.controls ? [drill.labels.controls.x + "controls".length * LABEL_PX] : [],
    ...drill.labels.retired ? [drill.labels.retired.x + "retired".length * LABEL_PX] : []
  ) : 0;
  const drillBottom = drill ? Math.max(
    0,
    ...drill.dots.map((d) => d.y + 5),
    ...drill.controls.map((c) => c.y + 6),
    ...drill.ghosts.map((g) => g.y + 2),
    ...drill.labels.controls ? [drill.labels.controls.y + 4] : [],
    ...drill.labels.retired ? [drill.labels.retired.y + 4] : []
  ) : 0;
  const labelsRight = Math.max(0, ...layout.bayLabels.map((label) => label.x + label.width));
  const height = Math.ceil(Math.max(layout.labelsBottom + 2, drillBottom));
  const contentWidth = Math.ceil(Math.max(layout.width, labelsRight, drillRight) + 4);
  const svg = svgEl("svg", {
    class: "sf-fence-drawing",
    viewBox: `0 0 ${contentWidth} ${height}`,
    width: "100%",
    height,
    preserveAspectRatio: "xMinYMin meet",
    role: "group",
    "aria-label": `Fence: ${layout.counts.total} rules, ${layout.counts.broken} breached`
  });
  svg.style.minWidth = `${contentWidth}px`;
  svg.appendChild(
    svgEl("line", {
      x1: 0,
      y1: layout.groundY,
      x2: contentWidth,
      y2: layout.groundY,
      class: "sf-ground"
    })
  );
  for (const bay of layout.bays) {
    for (const [start, end] of bay.rails) {
      for (const ratio of [0.3, 0.62]) {
        svg.appendChild(
          svgEl("line", {
            x1: start,
            y1: layout.groundY - 44 * ratio,
            x2: end,
            y2: layout.groundY - 44 * ratio,
            class: "sf-rail"
          })
        );
      }
    }
    for (const post of bay.posts) {
      const group = svgEl("g", {
        class: `sf-post-group sf-${post.verdict}`,
        role: "button",
        tabindex: "0",
        "aria-label": post.ariaLabel
      });
      group.dataset.invariantId = post.invariantId;
      group.dataset.bay = bay.key;
      if (post.verdict === "skipped") {
        group.appendChild(
          svgEl("rect", {
            x: post.x,
            y: post.top,
            width: post.width,
            height: post.height,
            rx: 1,
            class: "sf-post-skipped"
          })
        );
      } else if (post.snapped) {
        const baseHeight = post.height * 0.45;
        const upperHeight = post.height - baseHeight;
        group.appendChild(
          svgEl("rect", {
            x: post.x,
            y: post.top + upperHeight,
            width: post.width,
            height: baseHeight,
            rx: 2,
            class: "sf-post-breach"
          })
        );
        const upper = svgEl("rect", {
          x: post.x,
          y: post.top,
          width: post.width,
          height: upperHeight,
          rx: 2,
          class: "sf-post-breach"
        });
        upper.setAttribute(
          "transform",
          `rotate(-14 ${post.x + post.width / 2} ${post.top + upperHeight}) translate(3 0)`
        );
        group.appendChild(upper);
        group.appendChild(
          svgEl("rect", {
            x: post.x + 5,
            y: layout.groundY - 2,
            width: 6,
            height: 2,
            class: "sf-chip-debris"
          })
        );
      } else {
        group.appendChild(
          svgEl("rect", {
            x: post.x,
            y: post.top,
            width: post.width,
            height: post.height,
            rx: 2,
            class: post.verdict === "warn" ? "sf-post-warn" : "sf-post"
          })
        );
      }
      const title = svgEl("title");
      title.textContent = `${post.check.title}
${String(post.check.reason ?? "").slice(0, 120)}`;
      group.appendChild(title);
      const onPick = () => revealRule(post.invariantId);
      group.addEventListener("click", onPick);
      group.addEventListener("keydown", (event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          onPick();
        }
      });
      svg.appendChild(group);
    }
  }
  for (const placed of layout.bayLabels) {
    const bayLabel2 = svgEl("text", {
      x: placed.x,
      y: placed.y,
      class: "sf-bay-label"
    });
    bayLabel2.textContent = placed.text;
    const bayTitle = svgEl("title");
    bayTitle.textContent = placed.full;
    bayLabel2.appendChild(bayTitle);
    svg.appendChild(bayLabel2);
  }
  for (const bl of layout.breachLabels ?? []) {
    if (bl.y + 4 < bl.postTop - 4) {
      svg.appendChild(
        svgEl("line", {
          x1: bl.x,
          y1: bl.y + 3,
          x2: bl.x,
          y2: bl.postTop - 3,
          class: "sf-breach-leader"
        })
      );
    }
    const label = svgEl("text", {
      x: bl.x,
      y: bl.y,
      class: "sf-breach-label",
      "text-anchor": "middle"
    });
    label.textContent = bl.label;
    svg.appendChild(label);
  }
  if (drill) {
    for (const dot of drill.dots) {
      svg.appendChild(
        svgEl("circle", {
          cx: dot.x,
          cy: dot.y,
          r: 3.5,
          class: dot.caught ? "sf-dot sf-dot-caught" : "sf-dot sf-dot-missed"
        })
      );
    }
    for (const ghost of drill.ghosts) {
      svg.appendChild(
        svgEl("rect", {
          x: ghost.x,
          y: ghost.y - ghost.height,
          width: ghost.width,
          height: ghost.height,
          rx: 2,
          class: ghost.fired ? "sf-post-breach sf-ghost" : "sf-ghost"
        })
      );
    }
    if (drill.labels.retired) {
      const ghostLabel = svgEl("text", {
        x: drill.labels.retired.x,
        y: drill.labels.retired.y,
        class: "sf-bay-label"
      });
      ghostLabel.textContent = "retired";
      svg.appendChild(ghostLabel);
    }
    for (const control of drill.controls) {
      svg.appendChild(
        svgEl("circle", {
          cx: control.x + 4,
          cy: control.y,
          r: 4,
          class: control.clean ? "sf-control-clean" : "sf-control-alarm"
        })
      );
    }
    if (drill.labels.controls) {
      const controlsLabel = svgEl("text", {
        x: drill.labels.controls.x,
        y: drill.labels.controls.y,
        class: "sf-bay-label"
      });
      controlsLabel.textContent = "controls";
      svg.appendChild(controlsLabel);
    }
  }
  const scroller = el("div", { class: "sf-fence-svg" }, [svg]);
  return { svg: scroller, layout, drill };
}
function sourceLine(check, panel) {
  const citation = check.citation ?? {};
  const isPage = citation.type === "confluence-page";
  const label = el("span", { class: "sf-source-label", text: "From" });
  const text = `${citation.title ?? citation.id ?? "unknown"}${citation.detail ? ` \xB7 ${citation.detail}` : ""}`;
  if (isPage && citation.id) {
    return el("p", { class: "sf-source" }, [
      label,
      " ",
      el("a", {
        class: "sf-source-link",
        href: `#page-${citation.id}`,
        text: `${text} \u2197`,
        onClick: (event) => {
          event.preventDefault();
          import_bridge.router.open(`/wiki/pages/${citation.id}`);
        }
      })
    ]);
  }
  return el("p", { class: "sf-source" }, [label, " ", el("span", { text })]);
}
function evidenceBlock(check) {
  if (!check.evidence || check.evidence.length === 0) return null;
  const expanded = state.showAllEvidence.has(check.invariantId);
  const shown = expanded ? check.evidence : check.evidence.slice(0, 3);
  const nodes = [
    el("pre", { class: "sf-evidence", text: shown.join("\n") })
  ];
  if (check.evidence.length > 3 && !expanded) {
    nodes.push(
      el("button", {
        type: "button",
        class: "sf-link",
        text: `show all (${check.evidence.length})`,
        onClick: () => {
          state.showAllEvidence.add(check.invariantId);
          render();
        }
      })
    );
  }
  return el("div", { class: "sf-evidence-wrap" }, nodes);
}
function ruleCard(check, panel) {
  const tone = check.verdict === "fail" ? "breach" : check.verdict === "warn" ? "warn" : "neutral";
  return el("article", { class: `sf-card sf-card-${tone}`, dataset: { invariantId: check.invariantId } }, [
    el("div", { class: "sf-card-head" }, [
      statusDot(tone === "neutral" ? check.verdict === "pass" ? "pass" : "muted" : tone),
      el("span", { class: "sf-card-id", text: check.invariantId }),
      el("h3", { class: "sf-card-title", text: check.title }),
      el("span", { class: "sf-card-sev", text: String(check.severity) })
    ]),
    el("div", { class: "sf-card-body" }, [
      el("p", { class: "sf-card-reason", text: check.reason }),
      evidenceBlock(check),
      sourceLine(check, panel)
    ])
  ]);
}
function holdingRow(check, panel) {
  const open = state.expanded.has(check.invariantId);
  if (open) return ruleCard(check, panel);
  const skipped = check.verdict === "skipped";
  return el(
    "button",
    {
      type: "button",
      class: "sf-row",
      onClick: () => {
        state.expanded.add(check.invariantId);
        render();
      }
    },
    [
      el("span", { class: skipped ? "sf-row-dot sf-row-dot-skip" : "sf-row-dot" }),
      el("span", { class: "sf-row-id sf-chip", text: check.invariantId }),
      el("span", { class: "sf-row-title", text: check.title }),
      el("span", {
        class: "sf-row-note",
        text: skipped ? check.reason ?? "not applicable" : String(check.severity)
      })
    ]
  );
}
function modeStripe(panel) {
  if (panel.mode !== "sample") return null;
  return el("div", { class: "sf-stripe" }, [
    icon("info"),
    el("p", { class: "sf-stripe-body" }, [
      el("span", {
        text: "Sample data \xB7 Vaultline Payments demo. Nothing on this site was read."
      }),
      " ",
      el("button", {
        type: "button",
        class: "sf-link",
        text: "Use this site's data",
        onClick: async () => {
          await (0, import_bridge.invoke)("setMode", { mode: "live" });
          await load(panel.loadedIssueKey ?? panel.issueKey);
        }
      })
    ])
  ]);
}
function header(panel) {
  const report = panel.selected?.report ?? null;
  const verdict = report?.verdict ?? null;
  return el("header", { class: "sf-head" }, [
    headLeft(panel.issueKey),
    // The verdict sentence below (dot + "3 breaches") already says it, so the state word is for
    // screen readers only: a second, capitalised FAIL in the corner read as the old lozenge.
    verdict ? el("span", { class: `sf-verdict sf-sr-only ${verdict.toLowerCase()}`, text: verdict }) : null
  ]);
}
function headLeft(issueKey) {
  return el("div", { class: "sf-head-left" }, [
    el("span", { class: "sf-wordmark", text: "SpecFence" }),
    issueKey ? el("span", { class: "sf-issue" }, [
      el("span", { class: "sf-head-sep", text: "\xB7", "aria-hidden": "true" }),
      el("span", { class: "sf-chip", text: issueKey })
    ]) : null
  ]);
}
var VERDICT_WORD = { FAIL: "failed", PASS: "passed", WARN: "passed with warnings" };
function formatAuthor(author) {
  if (!author) return "unknown";
  if (String(author).startsWith("forge-user:")) return "Jira user";
  return String(author);
}
function submissionBar(panel) {
  const receipts = panel.receipts ?? [];
  const selected = panel.selected?.receipt?.receiptId ?? "";
  const options = receipts.map(
    (receipt) => el("option", {
      value: receipt.receiptId,
      selected: receipt.receiptId === selected,
      text: `${formatAuthor(receipt.author)} \xB7 ${relTime(receipt.evaluatedAt)} \xB7 ${VERDICT_WORD[receipt.verdict] ?? String(receipt.verdict).toLowerCase()}`
    })
  );
  const select = el(
    "select",
    {
      class: "sf-select",
      id: "sf-submission",
      "aria-label": "Submission",
      onChange: async (event) => {
        state.selectedReceiptId = event.target.value;
        await load(panel.loadedIssueKey ?? panel.issueKey);
      }
    },
    receipts.length > 0 ? options : [el("option", { value: "", text: "No change submitted yet" })]
  );
  return el("div", { class: "sf-submission" }, [
    el("label", { class: "sf-submission-label", for: "sf-submission", text: "Submission" }),
    select,
    el("button", {
      type: "button",
      class: "sf-btn",
      text: state.drawerOpen ? "Close" : "Check a diff",
      onClick: () => {
        state.drawerOpen = !state.drawerOpen;
        if (!state.drawerOpen) {
          state.sample = null;
          state.drawerError = null;
        }
        render();
      }
    })
  ]);
}
function drawer(panel) {
  if (!state.drawerOpen) return null;
  const attestations = panel.requiredAttestations ?? {};
  const checklistItems = (panel.compiled.checklist ?? []).flatMap(
    (entry) => entry.items.map((item) => ({ ...item, pageId: entry.pageId, pageTitle: entry.pageTitle }))
  );
  const textarea = el("textarea", {
    class: "sf-textarea",
    // 5 rows, not 8: in a 262px iframe the Verify button must stay reachable without scrolling, and
    // the diff is scrollable inside the textarea anyway.
    rows: 5,
    placeholder: "Paste the output of git diff",
    id: "sf-diff",
    value: state.draftDiff ?? "",
    onInput: (event) => {
      state.draftDiff = event.target.value;
    }
  });
  const rollback = el("input", {
    class: "sf-input",
    type: "text",
    placeholder: "Rollback plan (required when a linked goal is at risk)",
    id: "sf-rollback",
    value: state.draftRollback ?? "",
    onInput: (event) => {
      state.draftRollback = event.target.value;
    }
  });
  const linked = el("input", {
    class: "sf-input",
    type: "text",
    placeholder: `Declared prerequisite links (${(attestations.linkedIssues ?? []).join(", ")})`,
    id: "sf-links",
    value: state.draftLinked ?? "",
    onInput: (event) => {
      state.draftLinked = event.target.value;
    }
  });
  const approvals = el("input", {
    class: "sf-input",
    type: "text",
    placeholder: (attestations.approvalTeams ?? []).length > 0 ? `Approvals JSON (${(attestations.approvalTeams ?? []).join(", ")})` : "Approvals JSON (only needed when a team owns a rule)",
    id: "sf-approvals",
    value: state.draftApprovals ?? "",
    onInput: (event) => {
      state.draftApprovals = event.target.value;
    }
  });
  const checks = checklistItems.map(
    (item) => el("label", { class: "sf-check" }, [
      el("input", {
        type: "checkbox",
        dataset: { checklistId: item.id },
        checked: state.draftChecklist?.[item.id] ?? false,
        onChange: (event) => {
          state.draftChecklist = { ...state.draftChecklist ?? {}, [item.id]: event.target.checked };
        }
      }),
      el("span", { text: `${item.text}` })
    ])
  );
  const error = state.drawerError ? notice("breach", [el("span", { text: state.drawerError })]) : null;
  const compliantPreview = state.compliant ? notice("neutral", [
    el("span", { class: "sf-sample-title", text: "Compliant change loaded" }),
    el("p", {
      class: "sf-sample-line",
      text: `${state.compliant.files.length} file(s), built to satisfy all ${panel.compiled.invariants.length} rule(s).`
    }),
    state.compliant.filledForYou.length > 0 ? el("ul", { class: "sf-sample-reasons" }, [
      el("li", { text: `Filled in for you: ${state.compliant.filledForYou.join("; ")}. You can edit every field before Verify.` }),
      ...state.compliant.satisfies.slice(0, 4).map((line) => el("li", { text: line }))
    ]) : null,
    // The honest bit. If a prerequisite is still open the verdict will be FAIL, and saying so
    // now is worth more than a PASS claim the next click cannot honour.
    state.compliant.passesAsIs ? el("p", { class: "sf-sample-line", text: "Every prerequisite is closed, so Verify should return PASS." }) : el("p", { class: "sf-sample-line sf-sample-warn" }, [
      el("span", {
        // Say what the judge can do about it, not just that it is blocked: the prerequisite
        // is an issue the seeder created, so moving it to Done is a real action.
        text: "Outside the diff: " + state.compliant.prerequisite.openPrerequisites.map((p) => `${p.key} is '${p.status}', needs ${p.requireStatus.join(" or ")}`).join("; ") + ". Move it to Done in Jira, then press Verify again \u2014 until then that rule is the only thing failing."
      })
    ])
  ], "sf-sample-preview") : null;
  const samplePreview = state.sample ? notice("neutral", [
    el("span", { class: "sf-sample-title", text: "Sample draft loaded" }),
    // One sentence and the rule ids as chips. The matched code shows up in the breach rows
    // after Verify, so the preview does not repeat it as raw regex.
    el("p", { class: "sf-sample-line" }, [
      el("span", {
        text: `${state.sample.files.length} file(s), engineered to break ${state.sample.expectFail.length} rule(s) `
      }),
      ...state.sample.expectFail.map((id) => el("span", { class: "sf-chip sf-sample-chip", text: id }))
    ]),
    el("p", {
      class: "sf-sample-line sf-sample-note",
      text: "Verify records a real receipt on this issue, the same one the MCP tool writes."
    })
  ], "sf-sample-preview") : null;
  return el("section", { class: "sf-drawer" }, [
    el("h3", { class: "sf-drawer-title", text: "Check a diff" }),
    textarea,
    rollback,
    linked,
    approvals,
    checklistItems.length > 0 ? el("fieldset", { class: "sf-fieldset" }, [
      el("legend", {}, [
        disclosure(
          state.attestationsOpen,
          `Attestations from the governing ADR (${checklistItems.length})`,
          () => {
            state.attestationsOpen = !state.attestationsOpen;
            render();
          }
        )
      ]),
      state.attestationsOpen ? el("div", { class: "sf-checks" }, checks) : null
    ]) : null,
    samplePreview,
    compliantPreview,
    error,
    // Actions are repeated above the long collapsible section so Verify is never below the fold.
    el("div", { class: "sf-drawer-actions" }, [
      el("button", {
        type: "button",
        class: "sf-btn sf-btn-primary",
        disabled: state.drawerBusy,
        text: state.drawerBusy ? "Verifying\u2026" : "Verify",
        onClick: () => submitDiff(panel)
      }),
      panel.compiled.invariants.length > 0 ? el("button", {
        type: "button",
        class: "sf-btn",
        disabled: state.sampleBusy,
        text: state.sampleBusy ? "Building draft\u2026" : "Try the sample agent draft",
        onClick: () => loadSampleDraft(panel)
      }) : null,
      // The other half of the demo. Without it the only reachable verdict in the UI is FAIL, which
      // reads as "this gate only says no".
      panel.compiled.invariants.length > 0 ? el("button", {
        type: "button",
        class: "sf-btn",
        disabled: state.compliantBusy,
        text: state.compliantBusy ? "Building fix\u2026" : "Try a compliant fix",
        onClick: () => loadCompliantDraft(panel)
      }) : null
    ])
  ]);
}
async function loadSampleDraft(panel) {
  state.sampleBusy = true;
  state.drawerError = null;
  render();
  try {
    const result = await (0, import_bridge.invoke)("getSampleDraft", { issueKey: panel.issueKey });
    if (!result?.ok || !result.draft) {
      state.drawerError = result?.message ?? "The sample draft could not be generated for this issue.";
      return;
    }
    state.sample = result.draft;
    state.compliant = null;
    state.draftDiff = result.draft.diff;
    state.draftRollback = "";
    state.draftLinked = "";
    state.draftChecklist = (result.draft.unchecked ?? []).length > 0 ? Object.fromEntries((result.draft.unchecked ?? []).map((id) => [id, false])) : {};
  } catch (error) {
    state.drawerError = `The sample draft could not be generated: ${error?.message ?? error}`;
  } finally {
    state.sampleBusy = false;
    render();
  }
}
async function loadCompliantDraft(panel) {
  state.compliantBusy = true;
  state.drawerError = null;
  render();
  try {
    const result = await (0, import_bridge.invoke)("getCompliantDraft", { issueKey: panel.issueKey });
    if (!result?.ok || !result.draft) {
      state.drawerError = result?.message ?? "A compliant change could not be built for this issue.";
      return;
    }
    const draft = result.draft;
    state.compliant = draft;
    state.sample = null;
    state.draftDiff = draft.diff;
    state.draftRollback = draft.form.rollbackPlan ?? "";
    state.draftLinked = draft.form.linkedIssues ?? "";
    state.draftApprovals = draft.form.approvals ?? "";
    state.draftChecklist = Object.fromEntries(
      (draft.form.checklist ?? []).map((item) => [item.id, item.checked])
    );
  } catch (error) {
    state.drawerError = `The compliant fix could not be generated: ${error?.message ?? error}`;
  } finally {
    state.compliantBusy = false;
    render();
  }
}
async function submitDiff(panel) {
  const diff = state.draftDiff ?? "";
  const rollbackPlan = state.draftRollback ?? "";
  const linked = state.draftLinked ?? "";
  const checklist = Object.entries(state.draftChecklist ?? {}).map(([id, checked]) => ({
    id,
    checked
  }));
  if (!diff.trim()) {
    state.drawerError = "Paste the output of `git diff` first.";
    render();
    return;
  }
  state.drawerBusy = true;
  state.drawerError = null;
  render();
  try {
    const result = await (0, import_bridge.invoke)("verifyDiff", {
      issueKey: panel.issueKey,
      diff,
      rollbackPlan: rollbackPlan || void 0,
      linkedIssues: linked || void 0,
      approvals: state.draftApprovals || void 0,
      checklist: JSON.stringify(checklist)
    });
    if (result?.ok === false && result.error) {
      state.drawerError = result.message ?? result.error;
    } else {
      state.drawerOpen = false;
      state.selectedReceiptId = result.receiptId ?? null;
      state.drill = null;
      await load(panel.issueKey);
      return;
    }
  } catch (error) {
    state.drawerError = String(error?.message ?? error);
  } finally {
    state.drawerBusy = false;
    render();
  }
}
function breachesRegion(panel) {
  const report = panel.selected?.report;
  if (!report) return null;
  const failing = report.checks.filter((c) => c.verdict === "fail").sort((a, b) => severityRank(a.severity) - severityRank(b.severity));
  const warns = report.checks.filter((c) => c.verdict === "warn");
  if (failing.length === 0 && warns.length === 0) return null;
  return el("section", { class: "sf-region sf-rows" }, [
    el("h2", { class: "sf-region-title sf-sr-only", text: failing.length > 0 ? "Breaches" : "Unverified" }),
    ...[...failing, ...warns].map((check) => ruleCard(check, panel))
  ]);
}
function holdingRegion(panel) {
  const report = panel.selected?.report;
  const checks = report ? report.checks.filter((c) => c.verdict === "pass" || c.verdict === "skipped") : [];
  if (checks.length === 0) return null;
  const hold = checks.filter((c) => c.verdict === "pass").length;
  const skip = checks.length - hold;
  const label = `${hold} rule${hold === 1 ? "" : "s"} hold${skip > 0 ? ` \xB7 ${skip} not applicable` : ""}`;
  return el("section", { class: "sf-region sf-disclosure" }, [
    disclosure(state.holdingOpen, label, () => {
      state.holdingOpen = !state.holdingOpen;
      render();
    }),
    state.holdingOpen ? el("div", { class: "sf-holding" }, checks.map((c) => holdingRow(c, panel))) : null
  ]);
}
function inactiveRegion(panel) {
  const superseded = panel.compiled?.superseded ?? [];
  if (superseded.length === 0) return null;
  const count = superseded.length;
  return el("section", { class: "sf-region sf-disclosure sf-inactive" }, [
    disclosure(state.inactiveOpen, `Inactive (${count})`, () => {
      state.inactiveOpen = !state.inactiveOpen;
      render();
    }),
    state.inactiveOpen ? el("div", { class: "sf-holding" }, [
      el("p", {
        class: "sf-empty-note sf-inactive-note",
        text: "Compiled from superseded ADRs. They are recorded, cited if a change violates them, and never enforced."
      }),
      ...superseded.map(
        (inv) => el("div", { class: "sf-holding-row" }, [
          el("span", { class: "sf-row-dot sf-row-dot-skip", "aria-hidden": "true" }),
          el("span", { class: "sf-case-id sf-chip", text: inv.id }),
          el("span", { class: "sf-holding-title", text: inv.title }),
          el("span", {
            class: "sf-holding-verdict",
            text: inv.supersededBy ? `superseded by ${inv.supersededBy}` : "superseded"
          })
        ])
      )
    ]) : null
  ]);
}
function drillRegion(panel) {
  const drill = state.drill ? layoutDrill(state.drill.report, { posts: [], bays: [], groundY: 0, counts: { total: 0, broken: 0, sources: 0 } }) : null;
  const caption = state.drill?.report ? {
    headline: `${state.drill.report.violationsDetected} of ${state.drill.report.violations} caught`,
    detail: `${state.drill.report.falsePasses?.length ?? 0} false passes \xB7 ${state.drill.report.controlsClean}/${state.drill.report.controls} controls clean`,
    tone: state.drill.report.passed ? "pass" : "breach"
  } : null;
  void drill;
  return el("section", { class: "sf-region sf-drill" }, [
    el("div", { class: "sf-drill-head" }, [
      el("div", { class: "sf-drill-intro" }, [
        el("h2", { class: "sf-region-title", text: "Self-test" }),
        el("p", {
          class: "sf-drill-hint",
          text: state.drill?.report ? state.drill.report.passed ? "The verifier caught every injected violation." : "The verifier missed a violation. Treat this issue\u2019s verdicts as unreliable." : "Inject violations into a copy of these rules and check they are all caught."
        })
      ]),
      el("button", {
        type: "button",
        class: "sf-btn",
        disabled: state.drillPending,
        text: state.drillPending ? "Injecting\u2026" : state.drill ? "Re-run" : "Run self-test",
        onClick: () => runDrill(panel)
      })
    ]),
    state.drillPending ? el("div", { class: "sf-progress", role: "status", "aria-live": "polite" }, [
      el("span", { text: "Injecting violations into a copy of this rule set\u2026" })
    ]) : null,
    state.drill?.message ? notice(state.drill?.report ? "info" : "warn", [el("span", { text: state.drill.message })]) : null,
    caption ? captionLine(caption) : null,
    state.drill?.baselineNote ? el("p", { class: "sf-drill-baseline", text: state.drill.baselineNote }) : null,
    state.drill?.report ? el("div", {}, [
      ruleRollupTable(state.drill.report),
      el("button", {
        type: "button",
        class: "sf-link",
        text: state.showCases ? "Hide cases" : "Show cases",
        onClick: () => {
          state.showCases = !state.showCases;
          render();
        }
      }),
      state.showCases ? casesTable(state.drill.report) : null
    ]) : null
  ]);
}
function perRuleRollup(report) {
  const byRule = /* @__PURE__ */ new Map();
  for (const testCase of report.cases) {
    if (testCase.kind !== "violation") continue;
    const entry = byRule.get(testCase.targetInvariantId) ?? { id: testCase.targetInvariantId, injected: 0, caught: 0 };
    entry.injected += 1;
    if (testCase.detected) entry.caught += 1;
    byRule.set(testCase.targetInvariantId, entry);
  }
  return [...byRule.values()].sort((a, b) => a.id.localeCompare(b.id));
}
function ruleRollupTable(report) {
  const rows = perRuleRollup(report);
  const uncovered = new Set(report.uncoveredRuleIds ?? []);
  const idCell = (id) => el("td", { class: "sf-rollup-rule" }, [el("span", { class: "sf-case-id sf-chip", text: id })]);
  return el("table", { class: "sf-cases sf-rollup" }, [
    el("thead", {}, [
      el("tr", {}, [
        el("th", { scope: "col", text: "Rule" }),
        el("th", { scope: "col", class: "sf-num", text: "Injected" }),
        el("th", { scope: "col", class: "sf-num", text: "Caught" })
      ])
    ]),
    el("tbody", {}, [
      ...rows.map(
        (row) => el("tr", { class: row.caught === row.injected ? "ok" : "bad" }, [
          idCell(row.id),
          el("td", { class: "sf-num", text: String(row.injected) }),
          el("td", { class: "sf-num sf-caught", text: `${row.caught}/${row.injected}` })
        ])
      ),
      ...[...uncovered].map(
        (id) => el("tr", { class: "bad" }, [
          idCell(id),
          el("td", { class: "sf-num", text: "0" }),
          el("td", { class: "sf-num sf-caught", text: "no corpus" })
        ])
      )
    ])
  ]);
}
function casesTable(report) {
  const rows = [...report.cases].sort((a, b) => a.ok === b.ok ? 0 : a.ok ? 1 : -1);
  return el(
    "table",
    { class: "sf-cases" },
    rows.map(
      (testCase) => el("tr", { class: testCase.ok ? "ok" : "bad" }, [
        el("td", { class: "sf-case-mark", text: testCase.ok ? "ok" : "miss" }),
        el("td", { class: "sf-case-id", text: testCase.id }),
        el("td", { class: "sf-case-desc", text: testCase.description })
      ])
    )
  );
}
function receiptFooter(panel) {
  const receipt = panel.selected?.receipt;
  const chain = panel.chain ?? { length: 0, intact: true, brokenAt: null };
  if (!chain.intact) {
    return notice("breach", [
      el("span", {
        text: `Receipt chain broken at ${chain.brokenAt}. An earlier verdict was edited after it was recorded.`
      })
    ], "sf-ribbon");
  }
  if (!receipt) {
    return el("p", { class: "sf-footer", text: "No receipt yet. The first accepted or rejected change starts the chain." });
  }
  return el("div", { class: "sf-footer" }, [
    el("span", { text: `${receipt.receiptId} \xB7 ${short(receipt.hash, 8)}` }),
    el("span", { text: `\u2190 ${receipt.previousHash ? short(receipt.previousHash, 8) : "first receipt"}` }),
    el("span", { text: `chain intact (${chain.length})` }),
    el("span", { text: `set ${short(panel.compiled.fingerprint, 8)}` })
  ]);
}
var INFO_CODES = /* @__PURE__ */ new Set(["INVARIANT_SUPERSEDED", "TWG_EMPTY", "NO_ADR_LINKS"]);
function contextNotice(panel) {
  const notes = panel.contextDiagnostics ?? [];
  if (notes.length === 0) return null;
  const errors = notes.filter((note) => note.level === "error");
  const rest = notes.filter((note) => note.level !== "error");
  const renderNote = (note) => notice(
    note.level === "error" ? "breach" : INFO_CODES.has(note.code) ? "info" : "warn",
    [el("span", { text: note.message })]
  );
  return el("div", { class: "sf-notice-list" }, [
    ...errors.map(renderNote),
    rest.length === 0 ? null : el("div", { class: "sf-disclosure" }, [
      disclosure(
        state.noticesOpen,
        `${rest.length} context note${rest.length === 1 ? "" : "s"}`,
        () => {
          state.noticesOpen = !state.noticesOpen;
          render();
        }
      ),
      state.noticesOpen ? el("div", { class: "sf-notes" }, rest.map(renderNote)) : null
    ])
  ]);
}
function captionLine(caption) {
  return el("div", { class: `sf-caption sf-caption-${caption.tone}` }, [
    statusDot(caption.tone),
    el("span", { class: "sf-caption-headline", text: caption.headline }),
    el("span", { class: "sf-caption-detail", text: caption.detail })
  ]);
}
function emptyState(panel) {
  const isNoContext = panel.state === "no-context";
  return el("div", { class: "sf-empty" }, [
    el("h2", { class: "sf-empty-title" }, [statusDot("muted"), `No decisions govern ${panel.issueKey} yet.`]),
    el("p", {
      class: "sf-empty-body",
      text: "A PASS here would mean nothing was checked. Link a Confluence ADR to this issue (Jira \u2192 Link \u2192 Web link \u2192 page URL) and reopen the panel."
    }),
    panel.canSeed ? el("div", { class: "sf-seed" }, [
      // Name the write before it happens: the seeder creates Confluence pages and Jira issues.
      el("p", {
        class: "sf-empty-note",
        text: panel.seedPlan ? `This creates ${panel.seedPlan.pages} ADR pages in a Confluence space, ${panel.seedPlan.issues} issues in Jira project ${panel.seedPlan.projectKey}, and ${panel.seedPlan.links} links between them. Nothing is deleted; existing pages and issues with the same titles are reused.` : "This creates sample ADR pages in Confluence and issues in Jira. Nothing is deleted."
      }),
      el("button", {
        type: "button",
        class: "sf-btn sf-btn-primary",
        text: "Load sample workspace",
        onClick: () => runSeed(panel)
      })
    ]) : null,
    isNoContext ? el("p", {
      class: "sf-empty-note",
      text: "Nothing has been submitted for this issue, and no rule was compiled from its context."
    }) : null
  ]);
}
async function runSeed(panel) {
  state.toast = "Creating the sample workspace\u2026";
  render();
  try {
    const result = await (0, import_bridge.invoke)("seedSample", {});
    state.toast = result?.message ?? "Seeding finished.";
    if (result?.openIssueKey) {
      state.toast = `${result.message} Open ${result.openIssueKey}.`;
    }
    await load(panel.issueKey);
  } catch (error) {
    state.toast = `Seeding failed: ${error?.message ?? error}`;
    render();
  }
}
async function runDrill(panel) {
  state.drillPending = true;
  state.drill = null;
  render();
  try {
    const result = await (0, import_bridge.invoke)("runDrill", {
      issueKey: panel.issueKey,
      receiptId: panel.selected?.receipt?.receiptId
    });
    state.drill = result ?? null;
  } catch (error) {
    state.drill = { message: `Self-test failed to run: ${error?.message ?? error}` };
  } finally {
    state.drillPending = false;
    render();
  }
}
function revealRule(invariantId) {
  const card = document.querySelector(`[data-invariant-id="${invariantId}"].sf-card`);
  if (card) {
    card.scrollIntoView({ block: "nearest", behavior: "smooth" });
    card.classList.add("sf-card-flash");
    setTimeout(() => card.classList.remove("sf-card-flash"), 600);
    return;
  }
  state.holdingOpen = true;
  state.expanded.add(invariantId);
  render();
  requestAnimationFrame(() => {
    const opened = document.querySelector(`[data-invariant-id="${invariantId}"].sf-card`);
    opened?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  });
}
function renderLoading(issueKey) {
  const root = document.getElementById("root");
  root.textContent = "";
  root.appendChild(
    el("div", { class: "sf-panel", "aria-busy": "true" }, [
      el("header", { class: "sf-head" }, [headLeft(issueKey)]),
      el("div", { class: "sf-skeleton", role: "status", "aria-live": "polite" }, [
        el("span", { class: "sf-skeleton-text", text: `Compiling the decisions that govern ${issueKey}\u2026` })
      ])
    ])
  );
}
function failureBlock(message, detail) {
  return notice("breach", [
    el("strong", { class: "sf-notice-title", text: message }),
    detail ? el("pre", { class: "sf-evidence", text: detail }) : null,
    el("p", { class: "sf-empty-note", text: "Nothing was verified." })
  ]);
}
function renderFatal(message, error) {
  const root = document.getElementById("root");
  root.textContent = "";
  root.appendChild(
    el("div", { class: "sf-panel" }, [
      el("header", { class: "sf-head" }, [headLeft(null)]),
      failureBlock(message, error ? String(error?.message ?? error) : null),
      el("button", {
        type: "button",
        class: "sf-btn",
        text: "Retry",
        onClick: () => boot()
      })
    ])
  );
}
var lastFenceWidth = 0;
function render() {
  const root = document.getElementById("root");
  const panel = state.panel;
  const fenceWidth = panel ? measureFenceWidth(root) : 600;
  lastFenceWidth = fenceWidth;
  root.textContent = "";
  if (!panel) return;
  const wrap = el("div", { class: "sf-panel" });
  if (state.toast) {
    wrap.appendChild(
      notice("info", [
        el("span", { text: state.toast }),
        el("button", {
          type: "button",
          class: "sf-link",
          text: "Dismiss",
          onClick: () => {
            state.toast = null;
            render();
          }
        })
      ], "sf-toast")
    );
  }
  if (panel.state === "error") {
    wrap.appendChild(header(panel));
    wrap.appendChild(
      failureBlock(
        `SpecFence could not compile context for ${panel.issueKey}.`,
        `${panel.error?.code}: ${panel.error?.message}`
      )
    );
    wrap.appendChild(el("button", { type: "button", class: "sf-btn", text: "Retry", onClick: () => boot() }));
    root.appendChild(wrap);
    return;
  }
  const stripe = modeStripe(panel);
  if (stripe) wrap.appendChild(stripe);
  wrap.appendChild(header(panel));
  if (panel.state === "no-context") {
    const notice2 = contextNotice(panel);
    if (notice2) wrap.appendChild(notice2);
    wrap.appendChild(emptyState(panel));
    root.appendChild(wrap);
    return;
  }
  const report = panel.selected?.report ?? null;
  const fence = renderFence(panel, report, fenceWidth);
  const caption = panel.state === "unchallenged" ? { headline: "No change submitted", detail: `${panel.compiled.invariants.length} rules govern this issue`, tone: "muted" } : fenceCaption(report, fence.layout);
  wrap.appendChild(
    el("section", { class: "sf-fence" }, [
      captionLine(caption),
      fence.svg
    ])
  );
  if (panel.state === "unchallenged") {
    wrap.appendChild(
      notice("info", [
        el("span", {
          text: `${panel.compiled.invariants.length} rules govern this issue. No change has been checked yet.`
        }),
        el("span", {
          class: "sf-empty-note",
          text: "Agents submit through the verify-change-invariants MCP tool or Rovo. You can also paste a diff."
        })
      ])
    );
  }
  wrap.appendChild(submissionBar(panel));
  for (const region of [
    drawer(panel),
    // Context warnings sit below the verdict, collapsed: a judge should meet the verdict first and
    // decide for themselves whether to read the reasons it may be incomplete.
    contextNotice(panel),
    breachesRegion(panel),
    holdingRegion(panel),
    inactiveRegion(panel),
    drillRegion(panel),
    receiptFooter(panel)
  ]) {
    if (region) wrap.appendChild(region);
  }
  root.appendChild(wrap);
}
var resizeQueued = false;
window.addEventListener("resize", () => {
  if (resizeQueued || !state.panel) return;
  resizeQueued = true;
  requestAnimationFrame(() => {
    resizeQueued = false;
    const root = document.getElementById("root");
    if (Math.abs(measureFenceWidth(root) - lastFenceWidth) >= 8) render();
  });
});
boot();
