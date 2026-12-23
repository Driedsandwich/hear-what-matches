var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __require = /* @__PURE__ */ ((x) => typeof require !== "undefined" ? require : typeof Proxy !== "undefined" ? new Proxy(x, {
  get: (a, b) => (typeof require !== "undefined" ? require : a)[b]
}) : x)(function(x) {
  if (typeof require !== "undefined") return require.apply(this, arguments);
  throw Error('Dynamic require of "' + x + '" is not supported');
});
var __commonJS = (cb, mod) => function __require2() {
  try {
    return mod || (0, cb[__getOwnPropNames(cb)[0]])((mod = { exports: {} }).exports, mod), mod.exports;
  } catch (e) {
    throw mod = 0, e;
  }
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

// node_modules/regenerator-runtime/runtime.js
var require_runtime = __commonJS({
  "node_modules/regenerator-runtime/runtime.js"(exports, module) {
    var runtime = (function(exports2) {
      "use strict";
      var Op = Object.prototype;
      var hasOwn = Op.hasOwnProperty;
      var defineProperty = Object.defineProperty || function(obj, key, desc) {
        obj[key] = desc.value;
      };
      var undefined2;
      var $Symbol = typeof Symbol === "function" ? Symbol : {};
      var iteratorSymbol = $Symbol.iterator || "@@iterator";
      var asyncIteratorSymbol = $Symbol.asyncIterator || "@@asyncIterator";
      var toStringTagSymbol = $Symbol.toStringTag || "@@toStringTag";
      function define(obj, key, value) {
        Object.defineProperty(obj, key, {
          value,
          enumerable: true,
          configurable: true,
          writable: true
        });
        return obj[key];
      }
      try {
        define({}, "");
      } catch (err) {
        define = function(obj, key, value) {
          return obj[key] = value;
        };
      }
      function wrap(innerFn, outerFn, self, tryLocsList) {
        var protoGenerator = outerFn && outerFn.prototype instanceof Generator ? outerFn : Generator;
        var generator = Object.create(protoGenerator.prototype);
        var context = new Context(tryLocsList || []);
        defineProperty(generator, "_invoke", { value: makeInvokeMethod(innerFn, self, context) });
        return generator;
      }
      exports2.wrap = wrap;
      function tryCatch(fn, obj, arg) {
        try {
          return { type: "normal", arg: fn.call(obj, arg) };
        } catch (err) {
          return { type: "throw", arg: err };
        }
      }
      var GenStateSuspendedStart = "suspendedStart";
      var GenStateSuspendedYield = "suspendedYield";
      var GenStateExecuting = "executing";
      var GenStateCompleted = "completed";
      var ContinueSentinel = {};
      function Generator() {
      }
      function GeneratorFunction() {
      }
      function GeneratorFunctionPrototype() {
      }
      var IteratorPrototype = {};
      define(IteratorPrototype, iteratorSymbol, function() {
        return this;
      });
      var getProto = Object.getPrototypeOf;
      var NativeIteratorPrototype = getProto && getProto(getProto(values([])));
      if (NativeIteratorPrototype && NativeIteratorPrototype !== Op && hasOwn.call(NativeIteratorPrototype, iteratorSymbol)) {
        IteratorPrototype = NativeIteratorPrototype;
      }
      var Gp = GeneratorFunctionPrototype.prototype = Generator.prototype = Object.create(IteratorPrototype);
      GeneratorFunction.prototype = GeneratorFunctionPrototype;
      defineProperty(Gp, "constructor", { value: GeneratorFunctionPrototype, configurable: true });
      defineProperty(
        GeneratorFunctionPrototype,
        "constructor",
        { value: GeneratorFunction, configurable: true }
      );
      GeneratorFunction.displayName = define(
        GeneratorFunctionPrototype,
        toStringTagSymbol,
        "GeneratorFunction"
      );
      function defineIteratorMethods(prototype) {
        ["next", "throw", "return"].forEach(function(method) {
          define(prototype, method, function(arg) {
            return this._invoke(method, arg);
          });
        });
      }
      exports2.isGeneratorFunction = function(genFun) {
        var ctor = typeof genFun === "function" && genFun.constructor;
        return ctor ? ctor === GeneratorFunction || // For the native GeneratorFunction constructor, the best we can
        // do is to check its .name property.
        (ctor.displayName || ctor.name) === "GeneratorFunction" : false;
      };
      exports2.mark = function(genFun) {
        if (Object.setPrototypeOf) {
          Object.setPrototypeOf(genFun, GeneratorFunctionPrototype);
        } else {
          genFun.__proto__ = GeneratorFunctionPrototype;
          define(genFun, toStringTagSymbol, "GeneratorFunction");
        }
        genFun.prototype = Object.create(Gp);
        return genFun;
      };
      exports2.awrap = function(arg) {
        return { __await: arg };
      };
      function AsyncIterator(generator, PromiseImpl) {
        function invoke(method, arg, resolve, reject) {
          var record = tryCatch(generator[method], generator, arg);
          if (record.type === "throw") {
            reject(record.arg);
          } else {
            var result = record.arg;
            var value = result.value;
            if (value && typeof value === "object" && hasOwn.call(value, "__await")) {
              return PromiseImpl.resolve(value.__await).then(function(value2) {
                invoke("next", value2, resolve, reject);
              }, function(err) {
                invoke("throw", err, resolve, reject);
              });
            }
            return PromiseImpl.resolve(value).then(function(unwrapped) {
              result.value = unwrapped;
              resolve(result);
            }, function(error) {
              return invoke("throw", error, resolve, reject);
            });
          }
        }
        var previousPromise;
        function enqueue(method, arg) {
          function callInvokeWithMethodAndArg() {
            return new PromiseImpl(function(resolve, reject) {
              invoke(method, arg, resolve, reject);
            });
          }
          return previousPromise = // If enqueue has been called before, then we want to wait until
          // all previous Promises have been resolved before calling invoke,
          // so that results are always delivered in the correct order. If
          // enqueue has not been called before, then it is important to
          // call invoke immediately, without waiting on a callback to fire,
          // so that the async generator function has the opportunity to do
          // any necessary setup in a predictable way. This predictability
          // is why the Promise constructor synchronously invokes its
          // executor callback, and why async functions synchronously
          // execute code before the first await. Since we implement simple
          // async functions in terms of async generators, it is especially
          // important to get this right, even though it requires care.
          previousPromise ? previousPromise.then(
            callInvokeWithMethodAndArg,
            // Avoid propagating failures to Promises returned by later
            // invocations of the iterator.
            callInvokeWithMethodAndArg
          ) : callInvokeWithMethodAndArg();
        }
        defineProperty(this, "_invoke", { value: enqueue });
      }
      defineIteratorMethods(AsyncIterator.prototype);
      define(AsyncIterator.prototype, asyncIteratorSymbol, function() {
        return this;
      });
      exports2.AsyncIterator = AsyncIterator;
      exports2.async = function(innerFn, outerFn, self, tryLocsList, PromiseImpl) {
        if (PromiseImpl === void 0) PromiseImpl = Promise;
        var iter = new AsyncIterator(
          wrap(innerFn, outerFn, self, tryLocsList),
          PromiseImpl
        );
        return exports2.isGeneratorFunction(outerFn) ? iter : iter.next().then(function(result) {
          return result.done ? result.value : iter.next();
        });
      };
      function makeInvokeMethod(innerFn, self, context) {
        var state = GenStateSuspendedStart;
        return function invoke(method, arg) {
          if (state === GenStateExecuting) {
            throw new Error("Generator is already running");
          }
          if (state === GenStateCompleted) {
            if (method === "throw") {
              throw arg;
            }
            return doneResult();
          }
          context.method = method;
          context.arg = arg;
          while (true) {
            var delegate = context.delegate;
            if (delegate) {
              var delegateResult = maybeInvokeDelegate(delegate, context);
              if (delegateResult) {
                if (delegateResult === ContinueSentinel) continue;
                return delegateResult;
              }
            }
            if (context.method === "next") {
              context.sent = context._sent = context.arg;
            } else if (context.method === "throw") {
              if (state === GenStateSuspendedStart) {
                state = GenStateCompleted;
                throw context.arg;
              }
              context.dispatchException(context.arg);
            } else if (context.method === "return") {
              context.abrupt("return", context.arg);
            }
            state = GenStateExecuting;
            var record = tryCatch(innerFn, self, context);
            if (record.type === "normal") {
              state = context.done ? GenStateCompleted : GenStateSuspendedYield;
              if (record.arg === ContinueSentinel) {
                continue;
              }
              return {
                value: record.arg,
                done: context.done
              };
            } else if (record.type === "throw") {
              state = GenStateCompleted;
              context.method = "throw";
              context.arg = record.arg;
            }
          }
        };
      }
      function maybeInvokeDelegate(delegate, context) {
        var methodName = context.method;
        var method = delegate.iterator[methodName];
        if (method === undefined2) {
          context.delegate = null;
          if (methodName === "throw" && delegate.iterator["return"]) {
            context.method = "return";
            context.arg = undefined2;
            maybeInvokeDelegate(delegate, context);
            if (context.method === "throw") {
              return ContinueSentinel;
            }
          }
          if (methodName !== "return") {
            context.method = "throw";
            context.arg = new TypeError(
              "The iterator does not provide a '" + methodName + "' method"
            );
          }
          return ContinueSentinel;
        }
        var record = tryCatch(method, delegate.iterator, context.arg);
        if (record.type === "throw") {
          context.method = "throw";
          context.arg = record.arg;
          context.delegate = null;
          return ContinueSentinel;
        }
        var info = record.arg;
        if (!info) {
          context.method = "throw";
          context.arg = new TypeError("iterator result is not an object");
          context.delegate = null;
          return ContinueSentinel;
        }
        if (info.done) {
          context[delegate.resultName] = info.value;
          context.next = delegate.nextLoc;
          if (context.method !== "return") {
            context.method = "next";
            context.arg = undefined2;
          }
        } else {
          return info;
        }
        context.delegate = null;
        return ContinueSentinel;
      }
      defineIteratorMethods(Gp);
      define(Gp, toStringTagSymbol, "Generator");
      define(Gp, iteratorSymbol, function() {
        return this;
      });
      define(Gp, "toString", function() {
        return "[object Generator]";
      });
      function pushTryEntry(locs) {
        var entry = { tryLoc: locs[0] };
        if (1 in locs) {
          entry.catchLoc = locs[1];
        }
        if (2 in locs) {
          entry.finallyLoc = locs[2];
          entry.afterLoc = locs[3];
        }
        this.tryEntries.push(entry);
      }
      function resetTryEntry(entry) {
        var record = entry.completion || {};
        record.type = "normal";
        delete record.arg;
        entry.completion = record;
      }
      function Context(tryLocsList) {
        this.tryEntries = [{ tryLoc: "root" }];
        tryLocsList.forEach(pushTryEntry, this);
        this.reset(true);
      }
      exports2.keys = function(val) {
        var object = Object(val);
        var keys = [];
        for (var key in object) {
          keys.push(key);
        }
        keys.reverse();
        return function next() {
          while (keys.length) {
            var key2 = keys.pop();
            if (key2 in object) {
              next.value = key2;
              next.done = false;
              return next;
            }
          }
          next.done = true;
          return next;
        };
      };
      function values(iterable) {
        if (iterable) {
          var iteratorMethod = iterable[iteratorSymbol];
          if (iteratorMethod) {
            return iteratorMethod.call(iterable);
          }
          if (typeof iterable.next === "function") {
            return iterable;
          }
          if (!isNaN(iterable.length)) {
            var i = -1, next = function next2() {
              while (++i < iterable.length) {
                if (hasOwn.call(iterable, i)) {
                  next2.value = iterable[i];
                  next2.done = false;
                  return next2;
                }
              }
              next2.value = undefined2;
              next2.done = true;
              return next2;
            };
            return next.next = next;
          }
        }
        return { next: doneResult };
      }
      exports2.values = values;
      function doneResult() {
        return { value: undefined2, done: true };
      }
      Context.prototype = {
        constructor: Context,
        reset: function(skipTempReset) {
          this.prev = 0;
          this.next = 0;
          this.sent = this._sent = undefined2;
          this.done = false;
          this.delegate = null;
          this.method = "next";
          this.arg = undefined2;
          this.tryEntries.forEach(resetTryEntry);
          if (!skipTempReset) {
            for (var name in this) {
              if (name.charAt(0) === "t" && hasOwn.call(this, name) && !isNaN(+name.slice(1))) {
                this[name] = undefined2;
              }
            }
          }
        },
        stop: function() {
          this.done = true;
          var rootEntry = this.tryEntries[0];
          var rootRecord = rootEntry.completion;
          if (rootRecord.type === "throw") {
            throw rootRecord.arg;
          }
          return this.rval;
        },
        dispatchException: function(exception) {
          if (this.done) {
            throw exception;
          }
          var context = this;
          function handle(loc, caught) {
            record.type = "throw";
            record.arg = exception;
            context.next = loc;
            if (caught) {
              context.method = "next";
              context.arg = undefined2;
            }
            return !!caught;
          }
          for (var i = this.tryEntries.length - 1; i >= 0; --i) {
            var entry = this.tryEntries[i];
            var record = entry.completion;
            if (entry.tryLoc === "root") {
              return handle("end");
            }
            if (entry.tryLoc <= this.prev) {
              var hasCatch = hasOwn.call(entry, "catchLoc");
              var hasFinally = hasOwn.call(entry, "finallyLoc");
              if (hasCatch && hasFinally) {
                if (this.prev < entry.catchLoc) {
                  return handle(entry.catchLoc, true);
                } else if (this.prev < entry.finallyLoc) {
                  return handle(entry.finallyLoc);
                }
              } else if (hasCatch) {
                if (this.prev < entry.catchLoc) {
                  return handle(entry.catchLoc, true);
                }
              } else if (hasFinally) {
                if (this.prev < entry.finallyLoc) {
                  return handle(entry.finallyLoc);
                }
              } else {
                throw new Error("try statement without catch or finally");
              }
            }
          }
        },
        abrupt: function(type, arg) {
          for (var i = this.tryEntries.length - 1; i >= 0; --i) {
            var entry = this.tryEntries[i];
            if (entry.tryLoc <= this.prev && hasOwn.call(entry, "finallyLoc") && this.prev < entry.finallyLoc) {
              var finallyEntry = entry;
              break;
            }
          }
          if (finallyEntry && (type === "break" || type === "continue") && finallyEntry.tryLoc <= arg && arg <= finallyEntry.finallyLoc) {
            finallyEntry = null;
          }
          var record = finallyEntry ? finallyEntry.completion : {};
          record.type = type;
          record.arg = arg;
          if (finallyEntry) {
            this.method = "next";
            this.next = finallyEntry.finallyLoc;
            return ContinueSentinel;
          }
          return this.complete(record);
        },
        complete: function(record, afterLoc) {
          if (record.type === "throw") {
            throw record.arg;
          }
          if (record.type === "break" || record.type === "continue") {
            this.next = record.arg;
          } else if (record.type === "return") {
            this.rval = this.arg = record.arg;
            this.method = "return";
            this.next = "end";
          } else if (record.type === "normal" && afterLoc) {
            this.next = afterLoc;
          }
          return ContinueSentinel;
        },
        finish: function(finallyLoc) {
          for (var i = this.tryEntries.length - 1; i >= 0; --i) {
            var entry = this.tryEntries[i];
            if (entry.finallyLoc === finallyLoc) {
              this.complete(entry.completion, entry.afterLoc);
              resetTryEntry(entry);
              return ContinueSentinel;
            }
          }
        },
        "catch": function(tryLoc) {
          for (var i = this.tryEntries.length - 1; i >= 0; --i) {
            var entry = this.tryEntries[i];
            if (entry.tryLoc === tryLoc) {
              var record = entry.completion;
              if (record.type === "throw") {
                var thrown = record.arg;
                resetTryEntry(entry);
              }
              return thrown;
            }
          }
          throw new Error("illegal catch attempt");
        },
        delegateYield: function(iterable, resultName, nextLoc) {
          this.delegate = {
            iterator: values(iterable),
            resultName,
            nextLoc
          };
          if (this.method === "next") {
            this.arg = undefined2;
          }
          return ContinueSentinel;
        }
      };
      return exports2;
    })(
      // If this script is executing as a CommonJS module, use module.exports
      // as the regeneratorRuntime namespace. Otherwise create a new empty
      // object. Either way, the resulting object will be used to initialize
      // the regeneratorRuntime variable at the top of this file.
      typeof module === "object" ? module.exports : {}
    );
    try {
      regeneratorRuntime = runtime;
    } catch (accidentalStrictMode) {
      if (typeof globalThis === "object") {
        globalThis.regeneratorRuntime = runtime;
      } else {
        Function("r", "regeneratorRuntime = r")(runtime);
      }
    }
  }
});

// node_modules/tesseract.js/src/utils/getId.js
var require_getId = __commonJS({
  "node_modules/tesseract.js/src/utils/getId.js"(exports, module) {
    "use strict";
    module.exports = (prefix, cnt) => `${prefix}-${cnt}-${Math.random().toString(16).slice(3, 8)}`;
  }
});

// node_modules/tesseract.js/src/createJob.js
var require_createJob = __commonJS({
  "node_modules/tesseract.js/src/createJob.js"(exports, module) {
    "use strict";
    var getId = require_getId();
    var jobCounter = 0;
    module.exports = ({
      id: _id,
      action,
      payload = {}
    }) => {
      let id = _id;
      if (typeof id === "undefined") {
        id = getId("Job", jobCounter);
        jobCounter += 1;
      }
      return {
        id,
        action,
        payload
      };
    };
  }
});

// node_modules/tesseract.js/src/utils/log.js
var require_log = __commonJS({
  "node_modules/tesseract.js/src/utils/log.js"(exports) {
    "use strict";
    var logging = false;
    exports.logging = logging;
    exports.setLogging = (_logging) => {
      logging = _logging;
    };
    exports.log = (...args) => logging ? console.log.apply(exports, args) : null;
  }
});

// node_modules/tesseract.js/src/createScheduler.js
var require_createScheduler = __commonJS({
  "node_modules/tesseract.js/src/createScheduler.js"(exports, module) {
    "use strict";
    var createJob = require_createJob();
    var { log } = require_log();
    var getId = require_getId();
    var schedulerCounter = 0;
    module.exports = () => {
      const id = getId("Scheduler", schedulerCounter);
      const workers = {};
      const runningWorkers = {};
      let jobQueue = [];
      schedulerCounter += 1;
      const getQueueLen = () => jobQueue.length;
      const getNumWorkers = () => Object.keys(workers).length;
      const dequeue = () => {
        if (jobQueue.length !== 0) {
          const wIds = Object.keys(workers);
          for (let i = 0; i < wIds.length; i += 1) {
            if (typeof runningWorkers[wIds[i]] === "undefined") {
              jobQueue[0](workers[wIds[i]]);
              break;
            }
          }
        }
      };
      const queue = (action, payload) => new Promise((resolve, reject) => {
        const job = createJob({ action, payload });
        jobQueue.push(async (w) => {
          jobQueue.shift();
          runningWorkers[w.id] = job;
          try {
            resolve(await w[action].apply(exports, [...payload, job.id]));
          } catch (err) {
            reject(err);
          } finally {
            delete runningWorkers[w.id];
            dequeue();
          }
        });
        log(`[${id}]: Add ${job.id} to JobQueue`);
        log(`[${id}]: JobQueue length=${jobQueue.length}`);
        dequeue();
      });
      const addWorker = (w) => {
        workers[w.id] = w;
        log(`[${id}]: Add ${w.id}`);
        log(`[${id}]: Number of workers=${getNumWorkers()}`);
        dequeue();
        return w.id;
      };
      const addJob = async (action, ...payload) => {
        if (getNumWorkers() === 0) {
          throw Error(`[${id}]: You need to have at least one worker before adding jobs`);
        }
        return queue(action, payload);
      };
      const terminate = async () => {
        Object.keys(workers).forEach(async (wid) => {
          await workers[wid].terminate();
        });
        jobQueue = [];
      };
      return {
        addWorker,
        addJob,
        terminate,
        getQueueLen,
        getNumWorkers
      };
    };
  }
});

// node_modules/tesseract.js/src/utils/getEnvironment.js
var require_getEnvironment = __commonJS({
  "node_modules/tesseract.js/src/utils/getEnvironment.js"(exports, module) {
    "use strict";
    module.exports = (key) => {
      const env = {};
      if (typeof WorkerGlobalScope !== "undefined") {
        env.type = "webworker";
      } else if (typeof document === "object") {
        env.type = "browser";
      } else if (typeof process === "object" && typeof __require === "function") {
        env.type = "node";
      }
      if (typeof key === "undefined") {
        return env;
      }
      return env[key];
    };
  }
});

// node_modules/tesseract.js/src/utils/resolvePaths.js
var require_resolvePaths = __commonJS({
  "node_modules/tesseract.js/src/utils/resolvePaths.js"(exports, module) {
    "use strict";
    var isBrowser = require_getEnvironment()("type") === "browser";
    var resolveURL = isBrowser ? (s) => new URL(s, window.location.href).href : (s) => s;
    module.exports = (options) => {
      const opts = { ...options };
      ["corePath", "workerPath", "langPath"].forEach((key) => {
        if (options[key]) {
          opts[key] = resolveURL(opts[key]);
        }
      });
      return opts;
    };
  }
});

// node_modules/tesseract.js/src/constants/OEM.js
var require_OEM = __commonJS({
  "node_modules/tesseract.js/src/constants/OEM.js"(exports, module) {
    "use strict";
    module.exports = {
      TESSERACT_ONLY: 0,
      LSTM_ONLY: 1,
      TESSERACT_LSTM_COMBINED: 2,
      DEFAULT: 3
    };
  }
});

// node_modules/tesseract.js/package.json
var require_package = __commonJS({
  "node_modules/tesseract.js/package.json"(exports, module) {
    module.exports = {
      name: "tesseract.js",
      version: "6.0.1",
      description: "Pure Javascript Multilingual OCR",
      main: "src/index.js",
      type: "commonjs",
      types: "src/index.d.ts",
      unpkg: "dist/tesseract.min.js",
      jsdelivr: "dist/tesseract.min.js",
      scripts: {
        start: "node scripts/server.js",
        build: "rimraf dist && webpack --config scripts/webpack.config.prod.js && rollup -c scripts/rollup.esm.mjs",
        "profile:tesseract": "webpack-bundle-analyzer dist/tesseract-stats.json",
        "profile:worker": "webpack-bundle-analyzer dist/worker-stats.json",
        prepublishOnly: "npm run build",
        wait: "rimraf dist && wait-on http://localhost:3000/dist/tesseract.min.js",
        test: "npm-run-all -p -r start test:all",
        "test:all": "npm-run-all wait test:browser test:node:all",
        "test:browser": "karma start karma.conf.js",
        "test:node": "nyc mocha --exit --bail --require ./scripts/test-helper.mjs",
        "test:node:all": "npm run test:node -- ./tests/*.test.mjs",
        lint: "eslint src",
        "lint:fix": "eslint --fix src",
        postinstall: "opencollective-postinstall || true"
      },
      browser: {
        "./src/worker/node/index.js": "./src/worker/browser/index.js"
      },
      author: "",
      contributors: [
        "jeromewu"
      ],
      license: "Apache-2.0",
      devDependencies: {
        "@babel/core": "^7.21.4",
        "@babel/eslint-parser": "^7.21.3",
        "@babel/preset-env": "^7.21.4",
        "@rollup/plugin-commonjs": "^24.1.0",
        acorn: "^8.8.2",
        "babel-loader": "^9.1.2",
        buffer: "^6.0.3",
        cors: "^2.8.5",
        eslint: "^7.32.0",
        "eslint-config-airbnb-base": "^14.2.1",
        "eslint-plugin-import": "^2.27.5",
        "expect.js": "^0.3.1",
        express: "^4.18.2",
        mocha: "^10.2.0",
        "npm-run-all": "^4.1.5",
        karma: "^6.4.2",
        "karma-chrome-launcher": "^3.2.0",
        "karma-firefox-launcher": "^2.1.2",
        "karma-mocha": "^2.0.1",
        "karma-webpack": "^5.0.0",
        nyc: "^15.1.0",
        rimraf: "^5.0.0",
        rollup: "^3.20.7",
        "wait-on": "^7.0.1",
        webpack: "^5.79.0",
        "webpack-bundle-analyzer": "^4.8.0",
        "webpack-cli": "^5.0.1",
        "webpack-dev-middleware": "^6.0.2",
        "rollup-plugin-sourcemaps": "^0.6.3"
      },
      dependencies: {
        "bmp-js": "^0.1.0",
        "idb-keyval": "^6.2.0",
        "is-url": "^1.2.4",
        "node-fetch": "^2.6.9",
        "opencollective-postinstall": "^2.0.3",
        "regenerator-runtime": "^0.13.3",
        "tesseract.js-core": "^6.0.0",
        "wasm-feature-detect": "^1.2.11",
        zlibjs: "^0.3.1"
      },
      overrides: {
        "@rollup/pluginutils": "^5.0.2"
      },
      repository: {
        type: "git",
        url: "https://github.com/naptha/tesseract.js.git"
      },
      bugs: {
        url: "https://github.com/naptha/tesseract.js/issues"
      },
      homepage: "https://github.com/naptha/tesseract.js",
      collective: {
        type: "opencollective",
        url: "https://opencollective.com/tesseractjs"
      }
    };
  }
});

// node_modules/tesseract.js/src/constants/defaultOptions.js
var require_defaultOptions = __commonJS({
  "node_modules/tesseract.js/src/constants/defaultOptions.js"(exports, module) {
    "use strict";
    module.exports = {
      /*
       * Use BlobURL for worker script by default
       * TODO: remove this option
       *
       */
      workerBlobURL: true,
      logger: () => {
      }
    };
  }
});

// node_modules/tesseract.js/src/worker/browser/defaultOptions.js
var require_defaultOptions2 = __commonJS({
  "node_modules/tesseract.js/src/worker/browser/defaultOptions.js"(exports, module) {
    "use strict";
    var version = require_package().version;
    var defaultOptions = require_defaultOptions();
    module.exports = {
      ...defaultOptions,
      workerPath: `https://cdn.jsdelivr.net/npm/tesseract.js@v${version}/dist/worker.min.js`
    };
  }
});

// node_modules/tesseract.js/src/worker/browser/spawnWorker.js
var require_spawnWorker = __commonJS({
  "node_modules/tesseract.js/src/worker/browser/spawnWorker.js"(exports, module) {
    "use strict";
    module.exports = ({ workerPath, workerBlobURL }) => {
      let worker;
      if (Blob && URL && workerBlobURL) {
        const blob = new Blob([`importScripts("${workerPath}");`], {
          type: "application/javascript"
        });
        worker = new Worker(URL.createObjectURL(blob));
      } else {
        worker = new Worker(workerPath);
      }
      return worker;
    };
  }
});

// node_modules/tesseract.js/src/worker/browser/terminateWorker.js
var require_terminateWorker = __commonJS({
  "node_modules/tesseract.js/src/worker/browser/terminateWorker.js"(exports, module) {
    "use strict";
    module.exports = (worker) => {
      worker.terminate();
    };
  }
});

// node_modules/tesseract.js/src/worker/browser/onMessage.js
var require_onMessage = __commonJS({
  "node_modules/tesseract.js/src/worker/browser/onMessage.js"(exports, module) {
    "use strict";
    module.exports = (worker, handler) => {
      worker.onmessage = ({ data }) => {
        handler(data);
      };
    };
  }
});

// node_modules/tesseract.js/src/worker/browser/send.js
var require_send = __commonJS({
  "node_modules/tesseract.js/src/worker/browser/send.js"(exports, module) {
    "use strict";
    module.exports = async (worker, packet) => {
      worker.postMessage(packet);
    };
  }
});

// node_modules/tesseract.js/src/worker/browser/loadImage.js
var require_loadImage = __commonJS({
  "node_modules/tesseract.js/src/worker/browser/loadImage.js"(exports, module) {
    "use strict";
    var readFromBlobOrFile = (blob) => new Promise((resolve, reject) => {
      const fileReader = new FileReader();
      fileReader.onload = () => {
        resolve(fileReader.result);
      };
      fileReader.onerror = ({ target: { error: { code } } }) => {
        reject(Error(`File could not be read! Code=${code}`));
      };
      fileReader.readAsArrayBuffer(blob);
    });
    var loadImage = async (image) => {
      let data = image;
      if (typeof image === "undefined") {
        return "undefined";
      }
      if (typeof image === "string") {
        if (/data:image\/([a-zA-Z]*);base64,([^"]*)/.test(image)) {
          data = atob(image.split(",")[1]).split("").map((c) => c.charCodeAt(0));
        } else {
          const resp = await fetch(image);
          data = await resp.arrayBuffer();
        }
      } else if (typeof HTMLElement !== "undefined" && image instanceof HTMLElement) {
        if (image.tagName === "IMG") {
          data = await loadImage(image.src);
        }
        if (image.tagName === "VIDEO") {
          data = await loadImage(image.poster);
        }
        if (image.tagName === "CANVAS") {
          await new Promise((resolve) => {
            image.toBlob(async (blob) => {
              data = await readFromBlobOrFile(blob);
              resolve();
            });
          });
        }
      } else if (typeof OffscreenCanvas !== "undefined" && image instanceof OffscreenCanvas) {
        const blob = await image.convertToBlob();
        data = await readFromBlobOrFile(blob);
      } else if (image instanceof File || image instanceof Blob) {
        data = await readFromBlobOrFile(image);
      }
      return new Uint8Array(data);
    };
    module.exports = loadImage;
  }
});

// node_modules/tesseract.js/src/worker/browser/index.js
var require_browser = __commonJS({
  "node_modules/tesseract.js/src/worker/browser/index.js"(exports, module) {
    "use strict";
    var defaultOptions = require_defaultOptions2();
    var spawnWorker = require_spawnWorker();
    var terminateWorker = require_terminateWorker();
    var onMessage = require_onMessage();
    var send = require_send();
    var loadImage = require_loadImage();
    module.exports = {
      defaultOptions,
      spawnWorker,
      terminateWorker,
      onMessage,
      send,
      loadImage
    };
  }
});

// node_modules/tesseract.js/src/createWorker.js
var require_createWorker = __commonJS({
  "node_modules/tesseract.js/src/createWorker.js"(exports, module) {
    "use strict";
    var resolvePaths = require_resolvePaths();
    var createJob = require_createJob();
    var { log } = require_log();
    var getId = require_getId();
    var OEM = require_OEM();
    var {
      defaultOptions,
      spawnWorker,
      terminateWorker,
      onMessage,
      loadImage,
      send
    } = require_browser();
    var workerCounter = 0;
    module.exports = async (langs = "eng", oem = OEM.LSTM_ONLY, _options = {}, config = {}) => {
      const id = getId("Worker", workerCounter);
      const {
        logger,
        errorHandler,
        ...options
      } = resolvePaths({
        ...defaultOptions,
        ..._options
      });
      const promises = {};
      const currentLangs = typeof langs === "string" ? langs.split("+") : langs;
      let currentOem = oem;
      let currentConfig = config;
      const lstmOnlyCore = [OEM.DEFAULT, OEM.LSTM_ONLY].includes(oem) && !options.legacyCore;
      let workerResReject;
      let workerResResolve;
      const workerRes = new Promise((resolve, reject) => {
        workerResResolve = resolve;
        workerResReject = reject;
      });
      const workerError = (event) => {
        workerResReject(event.message);
      };
      let worker = spawnWorker(options);
      worker.onerror = workerError;
      workerCounter += 1;
      const startJob = ({ id: jobId, action, payload }) => new Promise((resolve, reject) => {
        log(`[${id}]: Start ${jobId}, action=${action}`);
        const promiseId = `${action}-${jobId}`;
        promises[promiseId] = { resolve, reject };
        send(worker, {
          workerId: id,
          jobId,
          action,
          payload
        });
      });
      const load = () => console.warn("`load` is depreciated and should be removed from code (workers now come pre-loaded)");
      const loadInternal = (jobId) => startJob(createJob({
        id: jobId,
        action: "load",
        payload: { options: { lstmOnly: lstmOnlyCore, corePath: options.corePath, logging: options.logging } }
      }));
      const writeText = (path, text, jobId) => startJob(createJob({
        id: jobId,
        action: "FS",
        payload: { method: "writeFile", args: [path, text] }
      }));
      const readText = (path, jobId) => startJob(createJob({
        id: jobId,
        action: "FS",
        payload: { method: "readFile", args: [path, { encoding: "utf8" }] }
      }));
      const removeFile = (path, jobId) => startJob(createJob({
        id: jobId,
        action: "FS",
        payload: { method: "unlink", args: [path] }
      }));
      const FS = (method, args, jobId) => startJob(createJob({
        id: jobId,
        action: "FS",
        payload: { method, args }
      }));
      const loadLanguageInternal = (_langs, jobId) => startJob(createJob({
        id: jobId,
        action: "loadLanguage",
        payload: {
          langs: _langs,
          options: {
            langPath: options.langPath,
            dataPath: options.dataPath,
            cachePath: options.cachePath,
            cacheMethod: options.cacheMethod,
            gzip: options.gzip,
            lstmOnly: [OEM.DEFAULT, OEM.LSTM_ONLY].includes(currentOem) && !options.legacyLang
          }
        }
      }));
      const initializeInternal = (_langs, _oem, _config, jobId) => startJob(createJob({
        id: jobId,
        action: "initialize",
        payload: { langs: _langs, oem: _oem, config: _config }
      }));
      const reinitialize = (langs2 = "eng", oem2, config2, jobId) => {
        if (lstmOnlyCore && [OEM.TESSERACT_ONLY, OEM.TESSERACT_LSTM_COMBINED].includes(oem2)) throw Error("Legacy model requested but code missing.");
        const _oem = oem2 || currentOem;
        currentOem = _oem;
        const _config = config2 || currentConfig;
        currentConfig = _config;
        const langsArr = typeof langs2 === "string" ? langs2.split("+") : langs2;
        const _langs = langsArr.filter((x) => !currentLangs.includes(x));
        currentLangs.push(..._langs);
        if (_langs.length > 0) {
          return loadLanguageInternal(_langs, jobId).then(() => initializeInternal(langs2, _oem, _config, jobId));
        }
        return initializeInternal(langs2, _oem, _config, jobId);
      };
      const setParameters = (params = {}, jobId) => startJob(createJob({
        id: jobId,
        action: "setParameters",
        payload: { params }
      }));
      const recognize = async (image, opts = {}, output = {
        text: true
      }, jobId) => startJob(createJob({
        id: jobId,
        action: "recognize",
        payload: { image: await loadImage(image), options: opts, output }
      }));
      const detect = async (image, jobId) => {
        if (lstmOnlyCore) throw Error("`worker.detect` requires Legacy model, which was not loaded.");
        return startJob(createJob({
          id: jobId,
          action: "detect",
          payload: { image: await loadImage(image) }
        }));
      };
      const terminate = async () => {
        if (worker !== null) {
          terminateWorker(worker);
          worker = null;
        }
        return Promise.resolve();
      };
      onMessage(worker, ({
        workerId,
        jobId,
        status,
        action,
        data
      }) => {
        const promiseId = `${action}-${jobId}`;
        if (status === "resolve") {
          log(`[${workerId}]: Complete ${jobId}`);
          promises[promiseId].resolve({ jobId, data });
          delete promises[promiseId];
        } else if (status === "reject") {
          promises[promiseId].reject(data);
          delete promises[promiseId];
          if (action === "load") workerResReject(data);
          if (errorHandler) {
            errorHandler(data);
          } else {
            throw Error(data);
          }
        } else if (status === "progress") {
          logger({ ...data, userJobId: jobId });
        }
      });
      const resolveObj = {
        id,
        worker,
        load,
        writeText,
        readText,
        removeFile,
        FS,
        reinitialize,
        setParameters,
        recognize,
        detect,
        terminate
      };
      loadInternal().then(() => loadLanguageInternal(langs)).then(() => initializeInternal(langs, oem, config)).then(() => workerResResolve(resolveObj)).catch(() => {
      });
      return workerRes;
    };
  }
});

// node_modules/tesseract.js/src/Tesseract.js
var require_Tesseract = __commonJS({
  "node_modules/tesseract.js/src/Tesseract.js"(exports, module) {
    "use strict";
    var createWorker = require_createWorker();
    var recognize = async (image, langs, options) => {
      const worker = await createWorker(langs, 1, options);
      return worker.recognize(image).finally(async () => {
        await worker.terminate();
      });
    };
    var detect = async (image, options) => {
      const worker = await createWorker("osd", 0, options);
      return worker.detect(image).finally(async () => {
        await worker.terminate();
      });
    };
    module.exports = {
      recognize,
      detect
    };
  }
});

// node_modules/tesseract.js/src/constants/languages.js
var require_languages = __commonJS({
  "node_modules/tesseract.js/src/constants/languages.js"(exports, module) {
    "use strict";
    module.exports = {
      AFR: "afr",
      AMH: "amh",
      ARA: "ara",
      ASM: "asm",
      AZE: "aze",
      AZE_CYRL: "aze_cyrl",
      BEL: "bel",
      BEN: "ben",
      BOD: "bod",
      BOS: "bos",
      BUL: "bul",
      CAT: "cat",
      CEB: "ceb",
      CES: "ces",
      CHI_SIM: "chi_sim",
      CHI_TRA: "chi_tra",
      CHR: "chr",
      CYM: "cym",
      DAN: "dan",
      DEU: "deu",
      DZO: "dzo",
      ELL: "ell",
      ENG: "eng",
      ENM: "enm",
      EPO: "epo",
      EST: "est",
      EUS: "eus",
      FAS: "fas",
      FIN: "fin",
      FRA: "fra",
      FRK: "frk",
      FRM: "frm",
      GLE: "gle",
      GLG: "glg",
      GRC: "grc",
      GUJ: "guj",
      HAT: "hat",
      HEB: "heb",
      HIN: "hin",
      HRV: "hrv",
      HUN: "hun",
      IKU: "iku",
      IND: "ind",
      ISL: "isl",
      ITA: "ita",
      ITA_OLD: "ita_old",
      JAV: "jav",
      JPN: "jpn",
      KAN: "kan",
      KAT: "kat",
      KAT_OLD: "kat_old",
      KAZ: "kaz",
      KHM: "khm",
      KIR: "kir",
      KOR: "kor",
      KUR: "kur",
      LAO: "lao",
      LAT: "lat",
      LAV: "lav",
      LIT: "lit",
      MAL: "mal",
      MAR: "mar",
      MKD: "mkd",
      MLT: "mlt",
      MSA: "msa",
      MYA: "mya",
      NEP: "nep",
      NLD: "nld",
      NOR: "nor",
      ORI: "ori",
      PAN: "pan",
      POL: "pol",
      POR: "por",
      PUS: "pus",
      RON: "ron",
      RUS: "rus",
      SAN: "san",
      SIN: "sin",
      SLK: "slk",
      SLV: "slv",
      SPA: "spa",
      SPA_OLD: "spa_old",
      SQI: "sqi",
      SRP: "srp",
      SRP_LATN: "srp_latn",
      SWA: "swa",
      SWE: "swe",
      SYR: "syr",
      TAM: "tam",
      TEL: "tel",
      TGK: "tgk",
      TGL: "tgl",
      THA: "tha",
      TIR: "tir",
      TUR: "tur",
      UIG: "uig",
      UKR: "ukr",
      URD: "urd",
      UZB: "uzb",
      UZB_CYRL: "uzb_cyrl",
      VIE: "vie",
      YID: "yid"
    };
  }
});

// node_modules/tesseract.js/src/constants/PSM.js
var require_PSM = __commonJS({
  "node_modules/tesseract.js/src/constants/PSM.js"(exports, module) {
    "use strict";
    module.exports = {
      OSD_ONLY: "0",
      AUTO_OSD: "1",
      AUTO_ONLY: "2",
      AUTO: "3",
      SINGLE_COLUMN: "4",
      SINGLE_BLOCK_VERT_TEXT: "5",
      SINGLE_BLOCK: "6",
      SINGLE_LINE: "7",
      SINGLE_WORD: "8",
      CIRCLE_WORD: "9",
      SINGLE_CHAR: "10",
      SPARSE_TEXT: "11",
      SPARSE_TEXT_OSD: "12",
      RAW_LINE: "13"
    };
  }
});

// node_modules/tesseract.js/src/index.js
var require_src = __commonJS({
  "node_modules/tesseract.js/src/index.js"(exports, module) {
    "use strict";
    require_runtime();
    var createScheduler = require_createScheduler();
    var createWorker = require_createWorker();
    var Tesseract3 = require_Tesseract();
    var languages = require_languages();
    var OEM = require_OEM();
    var PSM = require_PSM();
    var { setLogging } = require_log();
    module.exports = {
      languages,
      OEM,
      PSM,
      createScheduler,
      createWorker,
      setLogging,
      ...Tesseract3
    };
  }
});

// node_modules/jpeg-js/lib/encoder.js
var require_encoder = __commonJS({
  "node_modules/jpeg-js/lib/encoder.js"(exports, module) {
    var btoa = btoa || function(buf) {
      return Buffer.from(buf).toString("base64");
    };
    function JPEGEncoder(quality) {
      var self = this;
      var fround = Math.round;
      var ffloor = Math.floor;
      var YTable = new Array(64);
      var UVTable = new Array(64);
      var fdtbl_Y = new Array(64);
      var fdtbl_UV = new Array(64);
      var YDC_HT;
      var UVDC_HT;
      var YAC_HT;
      var UVAC_HT;
      var bitcode = new Array(65535);
      var category = new Array(65535);
      var outputfDCTQuant = new Array(64);
      var DU = new Array(64);
      var byteout = [];
      var bytenew = 0;
      var bytepos = 7;
      var YDU = new Array(64);
      var UDU = new Array(64);
      var VDU = new Array(64);
      var clt = new Array(256);
      var RGB_YUV_TABLE = new Array(2048);
      var currentQuality;
      var ZigZag = [
        0,
        1,
        5,
        6,
        14,
        15,
        27,
        28,
        2,
        4,
        7,
        13,
        16,
        26,
        29,
        42,
        3,
        8,
        12,
        17,
        25,
        30,
        41,
        43,
        9,
        11,
        18,
        24,
        31,
        40,
        44,
        53,
        10,
        19,
        23,
        32,
        39,
        45,
        52,
        54,
        20,
        22,
        33,
        38,
        46,
        51,
        55,
        60,
        21,
        34,
        37,
        47,
        50,
        56,
        59,
        61,
        35,
        36,
        48,
        49,
        57,
        58,
        62,
        63
      ];
      var std_dc_luminance_nrcodes = [0, 0, 1, 5, 1, 1, 1, 1, 1, 1, 0, 0, 0, 0, 0, 0, 0];
      var std_dc_luminance_values = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];
      var std_ac_luminance_nrcodes = [0, 0, 2, 1, 3, 3, 2, 4, 3, 5, 5, 4, 4, 0, 0, 1, 125];
      var std_ac_luminance_values = [
        1,
        2,
        3,
        0,
        4,
        17,
        5,
        18,
        33,
        49,
        65,
        6,
        19,
        81,
        97,
        7,
        34,
        113,
        20,
        50,
        129,
        145,
        161,
        8,
        35,
        66,
        177,
        193,
        21,
        82,
        209,
        240,
        36,
        51,
        98,
        114,
        130,
        9,
        10,
        22,
        23,
        24,
        25,
        26,
        37,
        38,
        39,
        40,
        41,
        42,
        52,
        53,
        54,
        55,
        56,
        57,
        58,
        67,
        68,
        69,
        70,
        71,
        72,
        73,
        74,
        83,
        84,
        85,
        86,
        87,
        88,
        89,
        90,
        99,
        100,
        101,
        102,
        103,
        104,
        105,
        106,
        115,
        116,
        117,
        118,
        119,
        120,
        121,
        122,
        131,
        132,
        133,
        134,
        135,
        136,
        137,
        138,
        146,
        147,
        148,
        149,
        150,
        151,
        152,
        153,
        154,
        162,
        163,
        164,
        165,
        166,
        167,
        168,
        169,
        170,
        178,
        179,
        180,
        181,
        182,
        183,
        184,
        185,
        186,
        194,
        195,
        196,
        197,
        198,
        199,
        200,
        201,
        202,
        210,
        211,
        212,
        213,
        214,
        215,
        216,
        217,
        218,
        225,
        226,
        227,
        228,
        229,
        230,
        231,
        232,
        233,
        234,
        241,
        242,
        243,
        244,
        245,
        246,
        247,
        248,
        249,
        250
      ];
      var std_dc_chrominance_nrcodes = [0, 0, 3, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0, 0, 0, 0, 0];
      var std_dc_chrominance_values = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];
      var std_ac_chrominance_nrcodes = [0, 0, 2, 1, 2, 4, 4, 3, 4, 7, 5, 4, 4, 0, 1, 2, 119];
      var std_ac_chrominance_values = [
        0,
        1,
        2,
        3,
        17,
        4,
        5,
        33,
        49,
        6,
        18,
        65,
        81,
        7,
        97,
        113,
        19,
        34,
        50,
        129,
        8,
        20,
        66,
        145,
        161,
        177,
        193,
        9,
        35,
        51,
        82,
        240,
        21,
        98,
        114,
        209,
        10,
        22,
        36,
        52,
        225,
        37,
        241,
        23,
        24,
        25,
        26,
        38,
        39,
        40,
        41,
        42,
        53,
        54,
        55,
        56,
        57,
        58,
        67,
        68,
        69,
        70,
        71,
        72,
        73,
        74,
        83,
        84,
        85,
        86,
        87,
        88,
        89,
        90,
        99,
        100,
        101,
        102,
        103,
        104,
        105,
        106,
        115,
        116,
        117,
        118,
        119,
        120,
        121,
        122,
        130,
        131,
        132,
        133,
        134,
        135,
        136,
        137,
        138,
        146,
        147,
        148,
        149,
        150,
        151,
        152,
        153,
        154,
        162,
        163,
        164,
        165,
        166,
        167,
        168,
        169,
        170,
        178,
        179,
        180,
        181,
        182,
        183,
        184,
        185,
        186,
        194,
        195,
        196,
        197,
        198,
        199,
        200,
        201,
        202,
        210,
        211,
        212,
        213,
        214,
        215,
        216,
        217,
        218,
        226,
        227,
        228,
        229,
        230,
        231,
        232,
        233,
        234,
        242,
        243,
        244,
        245,
        246,
        247,
        248,
        249,
        250
      ];
      function initQuantTables(sf) {
        var YQT = [
          16,
          11,
          10,
          16,
          24,
          40,
          51,
          61,
          12,
          12,
          14,
          19,
          26,
          58,
          60,
          55,
          14,
          13,
          16,
          24,
          40,
          57,
          69,
          56,
          14,
          17,
          22,
          29,
          51,
          87,
          80,
          62,
          18,
          22,
          37,
          56,
          68,
          109,
          103,
          77,
          24,
          35,
          55,
          64,
          81,
          104,
          113,
          92,
          49,
          64,
          78,
          87,
          103,
          121,
          120,
          101,
          72,
          92,
          95,
          98,
          112,
          100,
          103,
          99
        ];
        for (var i = 0; i < 64; i++) {
          var t = ffloor((YQT[i] * sf + 50) / 100);
          if (t < 1) {
            t = 1;
          } else if (t > 255) {
            t = 255;
          }
          YTable[ZigZag[i]] = t;
        }
        var UVQT = [
          17,
          18,
          24,
          47,
          99,
          99,
          99,
          99,
          18,
          21,
          26,
          66,
          99,
          99,
          99,
          99,
          24,
          26,
          56,
          99,
          99,
          99,
          99,
          99,
          47,
          66,
          99,
          99,
          99,
          99,
          99,
          99,
          99,
          99,
          99,
          99,
          99,
          99,
          99,
          99,
          99,
          99,
          99,
          99,
          99,
          99,
          99,
          99,
          99,
          99,
          99,
          99,
          99,
          99,
          99,
          99,
          99,
          99,
          99,
          99,
          99,
          99,
          99,
          99
        ];
        for (var j = 0; j < 64; j++) {
          var u = ffloor((UVQT[j] * sf + 50) / 100);
          if (u < 1) {
            u = 1;
          } else if (u > 255) {
            u = 255;
          }
          UVTable[ZigZag[j]] = u;
        }
        var aasf = [
          1,
          1.387039845,
          1.306562965,
          1.175875602,
          1,
          0.785694958,
          0.5411961,
          0.275899379
        ];
        var k = 0;
        for (var row = 0; row < 8; row++) {
          for (var col = 0; col < 8; col++) {
            fdtbl_Y[k] = 1 / (YTable[ZigZag[k]] * aasf[row] * aasf[col] * 8);
            fdtbl_UV[k] = 1 / (UVTable[ZigZag[k]] * aasf[row] * aasf[col] * 8);
            k++;
          }
        }
      }
      function computeHuffmanTbl(nrcodes, std_table) {
        var codevalue = 0;
        var pos_in_table = 0;
        var HT = new Array();
        for (var k = 1; k <= 16; k++) {
          for (var j = 1; j <= nrcodes[k]; j++) {
            HT[std_table[pos_in_table]] = [];
            HT[std_table[pos_in_table]][0] = codevalue;
            HT[std_table[pos_in_table]][1] = k;
            pos_in_table++;
            codevalue++;
          }
          codevalue *= 2;
        }
        return HT;
      }
      function initHuffmanTbl() {
        YDC_HT = computeHuffmanTbl(std_dc_luminance_nrcodes, std_dc_luminance_values);
        UVDC_HT = computeHuffmanTbl(std_dc_chrominance_nrcodes, std_dc_chrominance_values);
        YAC_HT = computeHuffmanTbl(std_ac_luminance_nrcodes, std_ac_luminance_values);
        UVAC_HT = computeHuffmanTbl(std_ac_chrominance_nrcodes, std_ac_chrominance_values);
      }
      function initCategoryNumber() {
        var nrlower = 1;
        var nrupper = 2;
        for (var cat = 1; cat <= 15; cat++) {
          for (var nr = nrlower; nr < nrupper; nr++) {
            category[32767 + nr] = cat;
            bitcode[32767 + nr] = [];
            bitcode[32767 + nr][1] = cat;
            bitcode[32767 + nr][0] = nr;
          }
          for (var nrneg = -(nrupper - 1); nrneg <= -nrlower; nrneg++) {
            category[32767 + nrneg] = cat;
            bitcode[32767 + nrneg] = [];
            bitcode[32767 + nrneg][1] = cat;
            bitcode[32767 + nrneg][0] = nrupper - 1 + nrneg;
          }
          nrlower <<= 1;
          nrupper <<= 1;
        }
      }
      function initRGBYUVTable() {
        for (var i = 0; i < 256; i++) {
          RGB_YUV_TABLE[i] = 19595 * i;
          RGB_YUV_TABLE[i + 256 >> 0] = 38470 * i;
          RGB_YUV_TABLE[i + 512 >> 0] = 7471 * i + 32768;
          RGB_YUV_TABLE[i + 768 >> 0] = -11059 * i;
          RGB_YUV_TABLE[i + 1024 >> 0] = -21709 * i;
          RGB_YUV_TABLE[i + 1280 >> 0] = 32768 * i + 8421375;
          RGB_YUV_TABLE[i + 1536 >> 0] = -27439 * i;
          RGB_YUV_TABLE[i + 1792 >> 0] = -5329 * i;
        }
      }
      function writeBits(bs) {
        var value = bs[0];
        var posval = bs[1] - 1;
        while (posval >= 0) {
          if (value & 1 << posval) {
            bytenew |= 1 << bytepos;
          }
          posval--;
          bytepos--;
          if (bytepos < 0) {
            if (bytenew == 255) {
              writeByte(255);
              writeByte(0);
            } else {
              writeByte(bytenew);
            }
            bytepos = 7;
            bytenew = 0;
          }
        }
      }
      function writeByte(value) {
        byteout.push(value);
      }
      function writeWord(value) {
        writeByte(value >> 8 & 255);
        writeByte(value & 255);
      }
      function fDCTQuant(data, fdtbl) {
        var d0, d1, d2, d3, d4, d5, d6, d7;
        var dataOff = 0;
        var i;
        var I8 = 8;
        var I64 = 64;
        for (i = 0; i < I8; ++i) {
          d0 = data[dataOff];
          d1 = data[dataOff + 1];
          d2 = data[dataOff + 2];
          d3 = data[dataOff + 3];
          d4 = data[dataOff + 4];
          d5 = data[dataOff + 5];
          d6 = data[dataOff + 6];
          d7 = data[dataOff + 7];
          var tmp0 = d0 + d7;
          var tmp7 = d0 - d7;
          var tmp1 = d1 + d6;
          var tmp6 = d1 - d6;
          var tmp2 = d2 + d5;
          var tmp5 = d2 - d5;
          var tmp3 = d3 + d4;
          var tmp4 = d3 - d4;
          var tmp10 = tmp0 + tmp3;
          var tmp13 = tmp0 - tmp3;
          var tmp11 = tmp1 + tmp2;
          var tmp12 = tmp1 - tmp2;
          data[dataOff] = tmp10 + tmp11;
          data[dataOff + 4] = tmp10 - tmp11;
          var z1 = (tmp12 + tmp13) * 0.707106781;
          data[dataOff + 2] = tmp13 + z1;
          data[dataOff + 6] = tmp13 - z1;
          tmp10 = tmp4 + tmp5;
          tmp11 = tmp5 + tmp6;
          tmp12 = tmp6 + tmp7;
          var z5 = (tmp10 - tmp12) * 0.382683433;
          var z2 = 0.5411961 * tmp10 + z5;
          var z4 = 1.306562965 * tmp12 + z5;
          var z3 = tmp11 * 0.707106781;
          var z11 = tmp7 + z3;
          var z13 = tmp7 - z3;
          data[dataOff + 5] = z13 + z2;
          data[dataOff + 3] = z13 - z2;
          data[dataOff + 1] = z11 + z4;
          data[dataOff + 7] = z11 - z4;
          dataOff += 8;
        }
        dataOff = 0;
        for (i = 0; i < I8; ++i) {
          d0 = data[dataOff];
          d1 = data[dataOff + 8];
          d2 = data[dataOff + 16];
          d3 = data[dataOff + 24];
          d4 = data[dataOff + 32];
          d5 = data[dataOff + 40];
          d6 = data[dataOff + 48];
          d7 = data[dataOff + 56];
          var tmp0p2 = d0 + d7;
          var tmp7p2 = d0 - d7;
          var tmp1p2 = d1 + d6;
          var tmp6p2 = d1 - d6;
          var tmp2p2 = d2 + d5;
          var tmp5p2 = d2 - d5;
          var tmp3p2 = d3 + d4;
          var tmp4p2 = d3 - d4;
          var tmp10p2 = tmp0p2 + tmp3p2;
          var tmp13p2 = tmp0p2 - tmp3p2;
          var tmp11p2 = tmp1p2 + tmp2p2;
          var tmp12p2 = tmp1p2 - tmp2p2;
          data[dataOff] = tmp10p2 + tmp11p2;
          data[dataOff + 32] = tmp10p2 - tmp11p2;
          var z1p2 = (tmp12p2 + tmp13p2) * 0.707106781;
          data[dataOff + 16] = tmp13p2 + z1p2;
          data[dataOff + 48] = tmp13p2 - z1p2;
          tmp10p2 = tmp4p2 + tmp5p2;
          tmp11p2 = tmp5p2 + tmp6p2;
          tmp12p2 = tmp6p2 + tmp7p2;
          var z5p2 = (tmp10p2 - tmp12p2) * 0.382683433;
          var z2p2 = 0.5411961 * tmp10p2 + z5p2;
          var z4p2 = 1.306562965 * tmp12p2 + z5p2;
          var z3p2 = tmp11p2 * 0.707106781;
          var z11p2 = tmp7p2 + z3p2;
          var z13p2 = tmp7p2 - z3p2;
          data[dataOff + 40] = z13p2 + z2p2;
          data[dataOff + 24] = z13p2 - z2p2;
          data[dataOff + 8] = z11p2 + z4p2;
          data[dataOff + 56] = z11p2 - z4p2;
          dataOff++;
        }
        var fDCTQuant2;
        for (i = 0; i < I64; ++i) {
          fDCTQuant2 = data[i] * fdtbl[i];
          outputfDCTQuant[i] = fDCTQuant2 > 0 ? fDCTQuant2 + 0.5 | 0 : fDCTQuant2 - 0.5 | 0;
        }
        return outputfDCTQuant;
      }
      function writeAPP0() {
        writeWord(65504);
        writeWord(16);
        writeByte(74);
        writeByte(70);
        writeByte(73);
        writeByte(70);
        writeByte(0);
        writeByte(1);
        writeByte(1);
        writeByte(0);
        writeWord(1);
        writeWord(1);
        writeByte(0);
        writeByte(0);
      }
      function writeAPP1(exifBuffer) {
        if (!exifBuffer) return;
        writeWord(65505);
        if (exifBuffer[0] === 69 && exifBuffer[1] === 120 && exifBuffer[2] === 105 && exifBuffer[3] === 102) {
          writeWord(exifBuffer.length + 2);
        } else {
          writeWord(exifBuffer.length + 5 + 2);
          writeByte(69);
          writeByte(120);
          writeByte(105);
          writeByte(102);
          writeByte(0);
        }
        for (var i = 0; i < exifBuffer.length; i++) {
          writeByte(exifBuffer[i]);
        }
      }
      function writeSOF0(width, height) {
        writeWord(65472);
        writeWord(17);
        writeByte(8);
        writeWord(height);
        writeWord(width);
        writeByte(3);
        writeByte(1);
        writeByte(17);
        writeByte(0);
        writeByte(2);
        writeByte(17);
        writeByte(1);
        writeByte(3);
        writeByte(17);
        writeByte(1);
      }
      function writeDQT() {
        writeWord(65499);
        writeWord(132);
        writeByte(0);
        for (var i = 0; i < 64; i++) {
          writeByte(YTable[i]);
        }
        writeByte(1);
        for (var j = 0; j < 64; j++) {
          writeByte(UVTable[j]);
        }
      }
      function writeDHT() {
        writeWord(65476);
        writeWord(418);
        writeByte(0);
        for (var i = 0; i < 16; i++) {
          writeByte(std_dc_luminance_nrcodes[i + 1]);
        }
        for (var j = 0; j <= 11; j++) {
          writeByte(std_dc_luminance_values[j]);
        }
        writeByte(16);
        for (var k = 0; k < 16; k++) {
          writeByte(std_ac_luminance_nrcodes[k + 1]);
        }
        for (var l = 0; l <= 161; l++) {
          writeByte(std_ac_luminance_values[l]);
        }
        writeByte(1);
        for (var m = 0; m < 16; m++) {
          writeByte(std_dc_chrominance_nrcodes[m + 1]);
        }
        for (var n = 0; n <= 11; n++) {
          writeByte(std_dc_chrominance_values[n]);
        }
        writeByte(17);
        for (var o = 0; o < 16; o++) {
          writeByte(std_ac_chrominance_nrcodes[o + 1]);
        }
        for (var p = 0; p <= 161; p++) {
          writeByte(std_ac_chrominance_values[p]);
        }
      }
      function writeCOM(comments) {
        if (typeof comments === "undefined" || comments.constructor !== Array) return;
        comments.forEach((e) => {
          if (typeof e !== "string") return;
          writeWord(65534);
          var l = e.length;
          writeWord(l + 2);
          var i;
          for (i = 0; i < l; i++)
            writeByte(e.charCodeAt(i));
        });
      }
      function writeSOS() {
        writeWord(65498);
        writeWord(12);
        writeByte(3);
        writeByte(1);
        writeByte(0);
        writeByte(2);
        writeByte(17);
        writeByte(3);
        writeByte(17);
        writeByte(0);
        writeByte(63);
        writeByte(0);
      }
      function processDU(CDU, fdtbl, DC, HTDC, HTAC) {
        var EOB = HTAC[0];
        var M16zeroes = HTAC[240];
        var pos;
        var I16 = 16;
        var I63 = 63;
        var I64 = 64;
        var DU_DCT = fDCTQuant(CDU, fdtbl);
        for (var j = 0; j < I64; ++j) {
          DU[ZigZag[j]] = DU_DCT[j];
        }
        var Diff = DU[0] - DC;
        DC = DU[0];
        if (Diff == 0) {
          writeBits(HTDC[0]);
        } else {
          pos = 32767 + Diff;
          writeBits(HTDC[category[pos]]);
          writeBits(bitcode[pos]);
        }
        var end0pos = 63;
        for (; end0pos > 0 && DU[end0pos] == 0; end0pos--) {
        }
        ;
        if (end0pos == 0) {
          writeBits(EOB);
          return DC;
        }
        var i = 1;
        var lng;
        while (i <= end0pos) {
          var startpos = i;
          for (; DU[i] == 0 && i <= end0pos; ++i) {
          }
          var nrzeroes = i - startpos;
          if (nrzeroes >= I16) {
            lng = nrzeroes >> 4;
            for (var nrmarker = 1; nrmarker <= lng; ++nrmarker)
              writeBits(M16zeroes);
            nrzeroes = nrzeroes & 15;
          }
          pos = 32767 + DU[i];
          writeBits(HTAC[(nrzeroes << 4) + category[pos]]);
          writeBits(bitcode[pos]);
          i++;
        }
        if (end0pos != I63) {
          writeBits(EOB);
        }
        return DC;
      }
      function initCharLookupTable() {
        var sfcc = String.fromCharCode;
        for (var i = 0; i < 256; i++) {
          clt[i] = sfcc(i);
        }
      }
      this.encode = function(image, quality2) {
        var time_start = (/* @__PURE__ */ new Date()).getTime();
        if (quality2) setQuality(quality2);
        byteout = new Array();
        bytenew = 0;
        bytepos = 7;
        writeWord(65496);
        writeAPP0();
        writeCOM(image.comments);
        writeAPP1(image.exifBuffer);
        writeDQT();
        writeSOF0(image.width, image.height);
        writeDHT();
        writeSOS();
        var DCY = 0;
        var DCU = 0;
        var DCV = 0;
        bytenew = 0;
        bytepos = 7;
        this.encode.displayName = "_encode_";
        var imageData = image.data;
        var width = image.width;
        var height = image.height;
        var quadWidth = width * 4;
        var tripleWidth = width * 3;
        var x, y = 0;
        var r, g, b;
        var start, p, col, row, pos;
        while (y < height) {
          x = 0;
          while (x < quadWidth) {
            start = quadWidth * y + x;
            p = start;
            col = -1;
            row = 0;
            for (pos = 0; pos < 64; pos++) {
              row = pos >> 3;
              col = (pos & 7) * 4;
              p = start + row * quadWidth + col;
              if (y + row >= height) {
                p -= quadWidth * (y + 1 + row - height);
              }
              if (x + col >= quadWidth) {
                p -= x + col - quadWidth + 4;
              }
              r = imageData[p++];
              g = imageData[p++];
              b = imageData[p++];
              YDU[pos] = (RGB_YUV_TABLE[r] + RGB_YUV_TABLE[g + 256 >> 0] + RGB_YUV_TABLE[b + 512 >> 0] >> 16) - 128;
              UDU[pos] = (RGB_YUV_TABLE[r + 768 >> 0] + RGB_YUV_TABLE[g + 1024 >> 0] + RGB_YUV_TABLE[b + 1280 >> 0] >> 16) - 128;
              VDU[pos] = (RGB_YUV_TABLE[r + 1280 >> 0] + RGB_YUV_TABLE[g + 1536 >> 0] + RGB_YUV_TABLE[b + 1792 >> 0] >> 16) - 128;
            }
            DCY = processDU(YDU, fdtbl_Y, DCY, YDC_HT, YAC_HT);
            DCU = processDU(UDU, fdtbl_UV, DCU, UVDC_HT, UVAC_HT);
            DCV = processDU(VDU, fdtbl_UV, DCV, UVDC_HT, UVAC_HT);
            x += 32;
          }
          y += 8;
        }
        if (bytepos >= 0) {
          var fillbits = [];
          fillbits[1] = bytepos + 1;
          fillbits[0] = (1 << bytepos + 1) - 1;
          writeBits(fillbits);
        }
        writeWord(65497);
        if (typeof module === "undefined") return new Uint8Array(byteout);
        return Buffer.from(byteout);
        var jpegDataUri = "data:image/jpeg;base64," + btoa(byteout.join(""));
        byteout = [];
        var duration = (/* @__PURE__ */ new Date()).getTime() - time_start;
        return jpegDataUri;
      };
      function setQuality(quality2) {
        if (quality2 <= 0) {
          quality2 = 1;
        }
        if (quality2 > 100) {
          quality2 = 100;
        }
        if (currentQuality == quality2) return;
        var sf = 0;
        if (quality2 < 50) {
          sf = Math.floor(5e3 / quality2);
        } else {
          sf = Math.floor(200 - quality2 * 2);
        }
        initQuantTables(sf);
        currentQuality = quality2;
      }
      function init() {
        var time_start = (/* @__PURE__ */ new Date()).getTime();
        if (!quality) quality = 50;
        initCharLookupTable();
        initHuffmanTbl();
        initCategoryNumber();
        initRGBYUVTable();
        setQuality(quality);
        var duration = (/* @__PURE__ */ new Date()).getTime() - time_start;
      }
      init();
    }
    if (typeof module !== "undefined") {
      module.exports = encode;
    } else if (typeof window !== "undefined") {
      window["jpeg-js"] = window["jpeg-js"] || {};
      window["jpeg-js"].encode = encode;
    }
    function encode(imgData, qu) {
      if (typeof qu === "undefined") qu = 50;
      var encoder = new JPEGEncoder(qu);
      var data = encoder.encode(imgData, qu);
      return {
        data,
        width: imgData.width,
        height: imgData.height
      };
    }
  }
});

// node_modules/jpeg-js/lib/decoder.js
var require_decoder = __commonJS({
  "node_modules/jpeg-js/lib/decoder.js"(exports, module) {
    var JpegImage = (function jpegImage() {
      "use strict";
      var dctZigZag = new Int32Array([
        0,
        1,
        8,
        16,
        9,
        2,
        3,
        10,
        17,
        24,
        32,
        25,
        18,
        11,
        4,
        5,
        12,
        19,
        26,
        33,
        40,
        48,
        41,
        34,
        27,
        20,
        13,
        6,
        7,
        14,
        21,
        28,
        35,
        42,
        49,
        56,
        57,
        50,
        43,
        36,
        29,
        22,
        15,
        23,
        30,
        37,
        44,
        51,
        58,
        59,
        52,
        45,
        38,
        31,
        39,
        46,
        53,
        60,
        61,
        54,
        47,
        55,
        62,
        63
      ]);
      var dctCos1 = 4017;
      var dctSin1 = 799;
      var dctCos3 = 3406;
      var dctSin3 = 2276;
      var dctCos6 = 1567;
      var dctSin6 = 3784;
      var dctSqrt2 = 5793;
      var dctSqrt1d2 = 2896;
      function constructor() {
      }
      function buildHuffmanTable(codeLengths, values) {
        var k = 0, code = [], i, j, length = 16;
        while (length > 0 && !codeLengths[length - 1])
          length--;
        code.push({ children: [], index: 0 });
        var p = code[0], q;
        for (i = 0; i < length; i++) {
          for (j = 0; j < codeLengths[i]; j++) {
            p = code.pop();
            p.children[p.index] = values[k];
            while (p.index > 0) {
              if (code.length === 0)
                throw new Error("Could not recreate Huffman Table");
              p = code.pop();
            }
            p.index++;
            code.push(p);
            while (code.length <= i) {
              code.push(q = { children: [], index: 0 });
              p.children[p.index] = q.children;
              p = q;
            }
            k++;
          }
          if (i + 1 < length) {
            code.push(q = { children: [], index: 0 });
            p.children[p.index] = q.children;
            p = q;
          }
        }
        return code[0].children;
      }
      function decodeScan(data, offset, frame, components, resetInterval, spectralStart, spectralEnd, successivePrev, successive, opts) {
        var precision = frame.precision;
        var samplesPerLine = frame.samplesPerLine;
        var scanLines = frame.scanLines;
        var mcusPerLine = frame.mcusPerLine;
        var progressive = frame.progressive;
        var maxH = frame.maxH, maxV = frame.maxV;
        var startOffset = offset, bitsData = 0, bitsCount = 0;
        function readBit() {
          if (bitsCount > 0) {
            bitsCount--;
            return bitsData >> bitsCount & 1;
          }
          bitsData = data[offset++];
          if (bitsData == 255) {
            var nextByte = data[offset++];
            if (nextByte) {
              throw new Error("unexpected marker: " + (bitsData << 8 | nextByte).toString(16));
            }
          }
          bitsCount = 7;
          return bitsData >>> 7;
        }
        function decodeHuffman(tree) {
          var node = tree, bit;
          while ((bit = readBit()) !== null) {
            node = node[bit];
            if (typeof node === "number")
              return node;
            if (typeof node !== "object")
              throw new Error("invalid huffman sequence");
          }
          return null;
        }
        function receive(length) {
          var n2 = 0;
          while (length > 0) {
            var bit = readBit();
            if (bit === null) return;
            n2 = n2 << 1 | bit;
            length--;
          }
          return n2;
        }
        function receiveAndExtend(length) {
          var n2 = receive(length);
          if (n2 >= 1 << length - 1)
            return n2;
          return n2 + (-1 << length) + 1;
        }
        function decodeBaseline(component2, zz) {
          var t = decodeHuffman(component2.huffmanTableDC);
          var diff = t === 0 ? 0 : receiveAndExtend(t);
          zz[0] = component2.pred += diff;
          var k2 = 1;
          while (k2 < 64) {
            var rs = decodeHuffman(component2.huffmanTableAC);
            var s = rs & 15, r = rs >> 4;
            if (s === 0) {
              if (r < 15)
                break;
              k2 += 16;
              continue;
            }
            k2 += r;
            var z = dctZigZag[k2];
            zz[z] = receiveAndExtend(s);
            k2++;
          }
        }
        function decodeDCFirst(component2, zz) {
          var t = decodeHuffman(component2.huffmanTableDC);
          var diff = t === 0 ? 0 : receiveAndExtend(t) << successive;
          zz[0] = component2.pred += diff;
        }
        function decodeDCSuccessive(component2, zz) {
          zz[0] |= readBit() << successive;
        }
        var eobrun = 0;
        function decodeACFirst(component2, zz) {
          if (eobrun > 0) {
            eobrun--;
            return;
          }
          var k2 = spectralStart, e = spectralEnd;
          while (k2 <= e) {
            var rs = decodeHuffman(component2.huffmanTableAC);
            var s = rs & 15, r = rs >> 4;
            if (s === 0) {
              if (r < 15) {
                eobrun = receive(r) + (1 << r) - 1;
                break;
              }
              k2 += 16;
              continue;
            }
            k2 += r;
            var z = dctZigZag[k2];
            zz[z] = receiveAndExtend(s) * (1 << successive);
            k2++;
          }
        }
        var successiveACState = 0, successiveACNextValue;
        function decodeACSuccessive(component2, zz) {
          var k2 = spectralStart, e = spectralEnd, r = 0;
          while (k2 <= e) {
            var z = dctZigZag[k2];
            var direction = zz[z] < 0 ? -1 : 1;
            switch (successiveACState) {
              case 0:
                var rs = decodeHuffman(component2.huffmanTableAC);
                var s = rs & 15, r = rs >> 4;
                if (s === 0) {
                  if (r < 15) {
                    eobrun = receive(r) + (1 << r);
                    successiveACState = 4;
                  } else {
                    r = 16;
                    successiveACState = 1;
                  }
                } else {
                  if (s !== 1)
                    throw new Error("invalid ACn encoding");
                  successiveACNextValue = receiveAndExtend(s);
                  successiveACState = r ? 2 : 3;
                }
                continue;
              case 1:
              // skipping r zero items
              case 2:
                if (zz[z])
                  zz[z] += (readBit() << successive) * direction;
                else {
                  r--;
                  if (r === 0)
                    successiveACState = successiveACState == 2 ? 3 : 0;
                }
                break;
              case 3:
                if (zz[z])
                  zz[z] += (readBit() << successive) * direction;
                else {
                  zz[z] = successiveACNextValue << successive;
                  successiveACState = 0;
                }
                break;
              case 4:
                if (zz[z])
                  zz[z] += (readBit() << successive) * direction;
                break;
            }
            k2++;
          }
          if (successiveACState === 4) {
            eobrun--;
            if (eobrun === 0)
              successiveACState = 0;
          }
        }
        function decodeMcu(component2, decode2, mcu2, row, col) {
          var mcuRow = mcu2 / mcusPerLine | 0;
          var mcuCol = mcu2 % mcusPerLine;
          var blockRow = mcuRow * component2.v + row;
          var blockCol = mcuCol * component2.h + col;
          if (component2.blocks[blockRow] === void 0 && opts.tolerantDecoding)
            return;
          decode2(component2, component2.blocks[blockRow][blockCol]);
        }
        function decodeBlock(component2, decode2, mcu2) {
          var blockRow = mcu2 / component2.blocksPerLine | 0;
          var blockCol = mcu2 % component2.blocksPerLine;
          if (component2.blocks[blockRow] === void 0 && opts.tolerantDecoding)
            return;
          decode2(component2, component2.blocks[blockRow][blockCol]);
        }
        var componentsLength = components.length;
        var component, i, j, k, n;
        var decodeFn;
        if (progressive) {
          if (spectralStart === 0)
            decodeFn = successivePrev === 0 ? decodeDCFirst : decodeDCSuccessive;
          else
            decodeFn = successivePrev === 0 ? decodeACFirst : decodeACSuccessive;
        } else {
          decodeFn = decodeBaseline;
        }
        var mcu = 0, marker;
        var mcuExpected;
        if (componentsLength == 1) {
          mcuExpected = components[0].blocksPerLine * components[0].blocksPerColumn;
        } else {
          mcuExpected = mcusPerLine * frame.mcusPerColumn;
        }
        if (!resetInterval) resetInterval = mcuExpected;
        var h, v;
        while (mcu < mcuExpected) {
          for (i = 0; i < componentsLength; i++)
            components[i].pred = 0;
          eobrun = 0;
          if (componentsLength == 1) {
            component = components[0];
            for (n = 0; n < resetInterval; n++) {
              decodeBlock(component, decodeFn, mcu);
              mcu++;
            }
          } else {
            for (n = 0; n < resetInterval; n++) {
              for (i = 0; i < componentsLength; i++) {
                component = components[i];
                h = component.h;
                v = component.v;
                for (j = 0; j < v; j++) {
                  for (k = 0; k < h; k++) {
                    decodeMcu(component, decodeFn, mcu, j, k);
                  }
                }
              }
              mcu++;
              if (mcu === mcuExpected) break;
            }
          }
          if (mcu === mcuExpected) {
            do {
              if (data[offset] === 255) {
                if (data[offset + 1] !== 0) {
                  break;
                }
              }
              offset += 1;
            } while (offset < data.length - 2);
          }
          bitsCount = 0;
          marker = data[offset] << 8 | data[offset + 1];
          if (marker < 65280) {
            throw new Error("marker was not found");
          }
          if (marker >= 65488 && marker <= 65495) {
            offset += 2;
          } else
            break;
        }
        return offset - startOffset;
      }
      function buildComponentData(frame, component) {
        var lines = [];
        var blocksPerLine = component.blocksPerLine;
        var blocksPerColumn = component.blocksPerColumn;
        var samplesPerLine = blocksPerLine << 3;
        var R = new Int32Array(64), r = new Uint8Array(64);
        function quantizeAndInverse(zz, dataOut, dataIn) {
          var qt = component.quantizationTable;
          var v0, v1, v2, v3, v4, v5, v6, v7, t;
          var p = dataIn;
          var i2;
          for (i2 = 0; i2 < 64; i2++)
            p[i2] = zz[i2] * qt[i2];
          for (i2 = 0; i2 < 8; ++i2) {
            var row = 8 * i2;
            if (p[1 + row] == 0 && p[2 + row] == 0 && p[3 + row] == 0 && p[4 + row] == 0 && p[5 + row] == 0 && p[6 + row] == 0 && p[7 + row] == 0) {
              t = dctSqrt2 * p[0 + row] + 512 >> 10;
              p[0 + row] = t;
              p[1 + row] = t;
              p[2 + row] = t;
              p[3 + row] = t;
              p[4 + row] = t;
              p[5 + row] = t;
              p[6 + row] = t;
              p[7 + row] = t;
              continue;
            }
            v0 = dctSqrt2 * p[0 + row] + 128 >> 8;
            v1 = dctSqrt2 * p[4 + row] + 128 >> 8;
            v2 = p[2 + row];
            v3 = p[6 + row];
            v4 = dctSqrt1d2 * (p[1 + row] - p[7 + row]) + 128 >> 8;
            v7 = dctSqrt1d2 * (p[1 + row] + p[7 + row]) + 128 >> 8;
            v5 = p[3 + row] << 4;
            v6 = p[5 + row] << 4;
            t = v0 - v1 + 1 >> 1;
            v0 = v0 + v1 + 1 >> 1;
            v1 = t;
            t = v2 * dctSin6 + v3 * dctCos6 + 128 >> 8;
            v2 = v2 * dctCos6 - v3 * dctSin6 + 128 >> 8;
            v3 = t;
            t = v4 - v6 + 1 >> 1;
            v4 = v4 + v6 + 1 >> 1;
            v6 = t;
            t = v7 + v5 + 1 >> 1;
            v5 = v7 - v5 + 1 >> 1;
            v7 = t;
            t = v0 - v3 + 1 >> 1;
            v0 = v0 + v3 + 1 >> 1;
            v3 = t;
            t = v1 - v2 + 1 >> 1;
            v1 = v1 + v2 + 1 >> 1;
            v2 = t;
            t = v4 * dctSin3 + v7 * dctCos3 + 2048 >> 12;
            v4 = v4 * dctCos3 - v7 * dctSin3 + 2048 >> 12;
            v7 = t;
            t = v5 * dctSin1 + v6 * dctCos1 + 2048 >> 12;
            v5 = v5 * dctCos1 - v6 * dctSin1 + 2048 >> 12;
            v6 = t;
            p[0 + row] = v0 + v7;
            p[7 + row] = v0 - v7;
            p[1 + row] = v1 + v6;
            p[6 + row] = v1 - v6;
            p[2 + row] = v2 + v5;
            p[5 + row] = v2 - v5;
            p[3 + row] = v3 + v4;
            p[4 + row] = v3 - v4;
          }
          for (i2 = 0; i2 < 8; ++i2) {
            var col = i2;
            if (p[1 * 8 + col] == 0 && p[2 * 8 + col] == 0 && p[3 * 8 + col] == 0 && p[4 * 8 + col] == 0 && p[5 * 8 + col] == 0 && p[6 * 8 + col] == 0 && p[7 * 8 + col] == 0) {
              t = dctSqrt2 * dataIn[i2 + 0] + 8192 >> 14;
              p[0 * 8 + col] = t;
              p[1 * 8 + col] = t;
              p[2 * 8 + col] = t;
              p[3 * 8 + col] = t;
              p[4 * 8 + col] = t;
              p[5 * 8 + col] = t;
              p[6 * 8 + col] = t;
              p[7 * 8 + col] = t;
              continue;
            }
            v0 = dctSqrt2 * p[0 * 8 + col] + 2048 >> 12;
            v1 = dctSqrt2 * p[4 * 8 + col] + 2048 >> 12;
            v2 = p[2 * 8 + col];
            v3 = p[6 * 8 + col];
            v4 = dctSqrt1d2 * (p[1 * 8 + col] - p[7 * 8 + col]) + 2048 >> 12;
            v7 = dctSqrt1d2 * (p[1 * 8 + col] + p[7 * 8 + col]) + 2048 >> 12;
            v5 = p[3 * 8 + col];
            v6 = p[5 * 8 + col];
            t = v0 - v1 + 1 >> 1;
            v0 = v0 + v1 + 1 >> 1;
            v1 = t;
            t = v2 * dctSin6 + v3 * dctCos6 + 2048 >> 12;
            v2 = v2 * dctCos6 - v3 * dctSin6 + 2048 >> 12;
            v3 = t;
            t = v4 - v6 + 1 >> 1;
            v4 = v4 + v6 + 1 >> 1;
            v6 = t;
            t = v7 + v5 + 1 >> 1;
            v5 = v7 - v5 + 1 >> 1;
            v7 = t;
            t = v0 - v3 + 1 >> 1;
            v0 = v0 + v3 + 1 >> 1;
            v3 = t;
            t = v1 - v2 + 1 >> 1;
            v1 = v1 + v2 + 1 >> 1;
            v2 = t;
            t = v4 * dctSin3 + v7 * dctCos3 + 2048 >> 12;
            v4 = v4 * dctCos3 - v7 * dctSin3 + 2048 >> 12;
            v7 = t;
            t = v5 * dctSin1 + v6 * dctCos1 + 2048 >> 12;
            v5 = v5 * dctCos1 - v6 * dctSin1 + 2048 >> 12;
            v6 = t;
            p[0 * 8 + col] = v0 + v7;
            p[7 * 8 + col] = v0 - v7;
            p[1 * 8 + col] = v1 + v6;
            p[6 * 8 + col] = v1 - v6;
            p[2 * 8 + col] = v2 + v5;
            p[5 * 8 + col] = v2 - v5;
            p[3 * 8 + col] = v3 + v4;
            p[4 * 8 + col] = v3 - v4;
          }
          for (i2 = 0; i2 < 64; ++i2) {
            var sample2 = 128 + (p[i2] + 8 >> 4);
            dataOut[i2] = sample2 < 0 ? 0 : sample2 > 255 ? 255 : sample2;
          }
        }
        requestMemoryAllocation(samplesPerLine * blocksPerColumn * 8);
        var i, j;
        for (var blockRow = 0; blockRow < blocksPerColumn; blockRow++) {
          var scanLine = blockRow << 3;
          for (i = 0; i < 8; i++)
            lines.push(new Uint8Array(samplesPerLine));
          for (var blockCol = 0; blockCol < blocksPerLine; blockCol++) {
            quantizeAndInverse(component.blocks[blockRow][blockCol], r, R);
            var offset = 0, sample = blockCol << 3;
            for (j = 0; j < 8; j++) {
              var line = lines[scanLine + j];
              for (i = 0; i < 8; i++)
                line[sample + i] = r[offset++];
            }
          }
        }
        return lines;
      }
      function clampTo8bit(a) {
        return a < 0 ? 0 : a > 255 ? 255 : a;
      }
      constructor.prototype = {
        load: function load(path) {
          var xhr = new XMLHttpRequest();
          xhr.open("GET", path, true);
          xhr.responseType = "arraybuffer";
          xhr.onload = (function() {
            var data = new Uint8Array(xhr.response || xhr.mozResponseArrayBuffer);
            this.parse(data);
            if (this.onload)
              this.onload();
          }).bind(this);
          xhr.send(null);
        },
        parse: function parse(data) {
          var maxResolutionInPixels = this.opts.maxResolutionInMP * 1e3 * 1e3;
          var offset = 0, length = data.length;
          function readUint16() {
            var value = data[offset] << 8 | data[offset + 1];
            offset += 2;
            return value;
          }
          function readDataBlock() {
            var length2 = readUint16();
            var array = data.subarray(offset, offset + length2 - 2);
            offset += array.length;
            return array;
          }
          function prepareComponents(frame2) {
            var maxH2 = 1, maxV2 = 1;
            var component2, componentId2;
            for (componentId2 in frame2.components) {
              if (frame2.components.hasOwnProperty(componentId2)) {
                component2 = frame2.components[componentId2];
                if (maxH2 < component2.h) maxH2 = component2.h;
                if (maxV2 < component2.v) maxV2 = component2.v;
              }
            }
            var mcusPerLine = Math.ceil(frame2.samplesPerLine / 8 / maxH2);
            var mcusPerColumn = Math.ceil(frame2.scanLines / 8 / maxV2);
            for (componentId2 in frame2.components) {
              if (frame2.components.hasOwnProperty(componentId2)) {
                component2 = frame2.components[componentId2];
                var blocksPerLine = Math.ceil(Math.ceil(frame2.samplesPerLine / 8) * component2.h / maxH2);
                var blocksPerColumn = Math.ceil(Math.ceil(frame2.scanLines / 8) * component2.v / maxV2);
                var blocksPerLineForMcu = mcusPerLine * component2.h;
                var blocksPerColumnForMcu = mcusPerColumn * component2.v;
                var blocksToAllocate = blocksPerColumnForMcu * blocksPerLineForMcu;
                var blocks = [];
                requestMemoryAllocation(blocksToAllocate * 256);
                for (var i2 = 0; i2 < blocksPerColumnForMcu; i2++) {
                  var row = [];
                  for (var j2 = 0; j2 < blocksPerLineForMcu; j2++)
                    row.push(new Int32Array(64));
                  blocks.push(row);
                }
                component2.blocksPerLine = blocksPerLine;
                component2.blocksPerColumn = blocksPerColumn;
                component2.blocks = blocks;
              }
            }
            frame2.maxH = maxH2;
            frame2.maxV = maxV2;
            frame2.mcusPerLine = mcusPerLine;
            frame2.mcusPerColumn = mcusPerColumn;
          }
          var jfif = null;
          var adobe = null;
          var pixels = null;
          var frame, resetInterval;
          var quantizationTables = [], frames = [];
          var huffmanTablesAC = [], huffmanTablesDC = [];
          var fileMarker = readUint16();
          var malformedDataOffset = -1;
          this.comments = [];
          if (fileMarker != 65496) {
            throw new Error("SOI not found");
          }
          fileMarker = readUint16();
          while (fileMarker != 65497) {
            var i, j, l;
            switch (fileMarker) {
              case 65280:
                break;
              case 65504:
              // APP0 (Application Specific)
              case 65505:
              // APP1
              case 65506:
              // APP2
              case 65507:
              // APP3
              case 65508:
              // APP4
              case 65509:
              // APP5
              case 65510:
              // APP6
              case 65511:
              // APP7
              case 65512:
              // APP8
              case 65513:
              // APP9
              case 65514:
              // APP10
              case 65515:
              // APP11
              case 65516:
              // APP12
              case 65517:
              // APP13
              case 65518:
              // APP14
              case 65519:
              // APP15
              case 65534:
                var appData = readDataBlock();
                if (fileMarker === 65534) {
                  var comment = String.fromCharCode.apply(null, appData);
                  this.comments.push(comment);
                }
                if (fileMarker === 65504) {
                  if (appData[0] === 74 && appData[1] === 70 && appData[2] === 73 && appData[3] === 70 && appData[4] === 0) {
                    jfif = {
                      version: { major: appData[5], minor: appData[6] },
                      densityUnits: appData[7],
                      xDensity: appData[8] << 8 | appData[9],
                      yDensity: appData[10] << 8 | appData[11],
                      thumbWidth: appData[12],
                      thumbHeight: appData[13],
                      thumbData: appData.subarray(14, 14 + 3 * appData[12] * appData[13])
                    };
                  }
                }
                if (fileMarker === 65505) {
                  if (appData[0] === 69 && appData[1] === 120 && appData[2] === 105 && appData[3] === 102 && appData[4] === 0) {
                    this.exifBuffer = appData.subarray(5, appData.length);
                  }
                }
                if (fileMarker === 65518) {
                  if (appData[0] === 65 && appData[1] === 100 && appData[2] === 111 && appData[3] === 98 && appData[4] === 101 && appData[5] === 0) {
                    adobe = {
                      version: appData[6],
                      flags0: appData[7] << 8 | appData[8],
                      flags1: appData[9] << 8 | appData[10],
                      transformCode: appData[11]
                    };
                  }
                }
                break;
              case 65499:
                var quantizationTablesLength = readUint16();
                var quantizationTablesEnd = quantizationTablesLength + offset - 2;
                while (offset < quantizationTablesEnd) {
                  var quantizationTableSpec = data[offset++];
                  requestMemoryAllocation(64 * 4);
                  var tableData = new Int32Array(64);
                  if (quantizationTableSpec >> 4 === 0) {
                    for (j = 0; j < 64; j++) {
                      var z = dctZigZag[j];
                      tableData[z] = data[offset++];
                    }
                  } else if (quantizationTableSpec >> 4 === 1) {
                    for (j = 0; j < 64; j++) {
                      var z = dctZigZag[j];
                      tableData[z] = readUint16();
                    }
                  } else
                    throw new Error("DQT: invalid table spec");
                  quantizationTables[quantizationTableSpec & 15] = tableData;
                }
                break;
              case 65472:
              // SOF0 (Start of Frame, Baseline DCT)
              case 65473:
              // SOF1 (Start of Frame, Extended DCT)
              case 65474:
                readUint16();
                frame = {};
                frame.extended = fileMarker === 65473;
                frame.progressive = fileMarker === 65474;
                frame.precision = data[offset++];
                frame.scanLines = readUint16();
                frame.samplesPerLine = readUint16();
                frame.components = {};
                frame.componentsOrder = [];
                var pixelsInFrame = frame.scanLines * frame.samplesPerLine;
                if (pixelsInFrame > maxResolutionInPixels) {
                  var exceededAmount = Math.ceil((pixelsInFrame - maxResolutionInPixels) / 1e6);
                  throw new Error(`maxResolutionInMP limit exceeded by ${exceededAmount}MP`);
                }
                var componentsCount = data[offset++], componentId;
                var maxH = 0, maxV = 0;
                for (i = 0; i < componentsCount; i++) {
                  componentId = data[offset];
                  var h = data[offset + 1] >> 4;
                  var v = data[offset + 1] & 15;
                  var qId = data[offset + 2];
                  if (h <= 0 || v <= 0) {
                    throw new Error("Invalid sampling factor, expected values above 0");
                  }
                  frame.componentsOrder.push(componentId);
                  frame.components[componentId] = {
                    h,
                    v,
                    quantizationIdx: qId
                  };
                  offset += 3;
                }
                prepareComponents(frame);
                frames.push(frame);
                break;
              case 65476:
                var huffmanLength = readUint16();
                for (i = 2; i < huffmanLength; ) {
                  var huffmanTableSpec = data[offset++];
                  var codeLengths = new Uint8Array(16);
                  var codeLengthSum = 0;
                  for (j = 0; j < 16; j++, offset++) {
                    codeLengthSum += codeLengths[j] = data[offset];
                  }
                  requestMemoryAllocation(16 + codeLengthSum);
                  var huffmanValues = new Uint8Array(codeLengthSum);
                  for (j = 0; j < codeLengthSum; j++, offset++)
                    huffmanValues[j] = data[offset];
                  i += 17 + codeLengthSum;
                  (huffmanTableSpec >> 4 === 0 ? huffmanTablesDC : huffmanTablesAC)[huffmanTableSpec & 15] = buildHuffmanTable(codeLengths, huffmanValues);
                }
                break;
              case 65501:
                readUint16();
                resetInterval = readUint16();
                break;
              case 65500:
                readUint16();
                readUint16();
                break;
              case 65498:
                var scanLength = readUint16();
                var selectorsCount = data[offset++];
                var components = [], component;
                for (i = 0; i < selectorsCount; i++) {
                  component = frame.components[data[offset++]];
                  var tableSpec = data[offset++];
                  component.huffmanTableDC = huffmanTablesDC[tableSpec >> 4];
                  component.huffmanTableAC = huffmanTablesAC[tableSpec & 15];
                  components.push(component);
                }
                var spectralStart = data[offset++];
                var spectralEnd = data[offset++];
                var successiveApproximation = data[offset++];
                var processed = decodeScan(
                  data,
                  offset,
                  frame,
                  components,
                  resetInterval,
                  spectralStart,
                  spectralEnd,
                  successiveApproximation >> 4,
                  successiveApproximation & 15,
                  this.opts
                );
                offset += processed;
                break;
              case 65535:
                if (data[offset] !== 255) {
                  offset--;
                }
                break;
              default:
                if (data[offset - 3] == 255 && data[offset - 2] >= 192 && data[offset - 2] <= 254) {
                  offset -= 3;
                  break;
                } else if (fileMarker === 224 || fileMarker == 225) {
                  if (malformedDataOffset !== -1) {
                    throw new Error(`first unknown JPEG marker at offset ${malformedDataOffset.toString(16)}, second unknown JPEG marker ${fileMarker.toString(16)} at offset ${(offset - 1).toString(16)}`);
                  }
                  malformedDataOffset = offset - 1;
                  const nextOffset = readUint16();
                  if (data[offset + nextOffset - 2] === 255) {
                    offset += nextOffset - 2;
                    break;
                  }
                }
                throw new Error("unknown JPEG marker " + fileMarker.toString(16));
            }
            fileMarker = readUint16();
          }
          if (frames.length != 1)
            throw new Error("only single frame JPEGs supported");
          for (var i = 0; i < frames.length; i++) {
            var cp = frames[i].components;
            for (var j in cp) {
              cp[j].quantizationTable = quantizationTables[cp[j].quantizationIdx];
              delete cp[j].quantizationIdx;
            }
          }
          this.width = frame.samplesPerLine;
          this.height = frame.scanLines;
          this.jfif = jfif;
          this.adobe = adobe;
          this.components = [];
          for (var i = 0; i < frame.componentsOrder.length; i++) {
            var component = frame.components[frame.componentsOrder[i]];
            this.components.push({
              lines: buildComponentData(frame, component),
              scaleX: component.h / frame.maxH,
              scaleY: component.v / frame.maxV
            });
          }
        },
        getData: function getData(width, height) {
          var scaleX = this.width / width, scaleY = this.height / height;
          var component1, component2, component3, component4;
          var component1Line, component2Line, component3Line, component4Line;
          var x, y;
          var offset = 0;
          var Y, Cb, Cr, K, C, M, Ye, R, G, B;
          var colorTransform;
          var dataLength = width * height * this.components.length;
          requestMemoryAllocation(dataLength);
          var data = new Uint8Array(dataLength);
          switch (this.components.length) {
            case 1:
              component1 = this.components[0];
              for (y = 0; y < height; y++) {
                component1Line = component1.lines[0 | y * component1.scaleY * scaleY];
                for (x = 0; x < width; x++) {
                  Y = component1Line[0 | x * component1.scaleX * scaleX];
                  data[offset++] = Y;
                }
              }
              break;
            case 2:
              component1 = this.components[0];
              component2 = this.components[1];
              for (y = 0; y < height; y++) {
                component1Line = component1.lines[0 | y * component1.scaleY * scaleY];
                component2Line = component2.lines[0 | y * component2.scaleY * scaleY];
                for (x = 0; x < width; x++) {
                  Y = component1Line[0 | x * component1.scaleX * scaleX];
                  data[offset++] = Y;
                  Y = component2Line[0 | x * component2.scaleX * scaleX];
                  data[offset++] = Y;
                }
              }
              break;
            case 3:
              colorTransform = true;
              if (this.adobe && this.adobe.transformCode)
                colorTransform = true;
              else if (typeof this.opts.colorTransform !== "undefined")
                colorTransform = !!this.opts.colorTransform;
              component1 = this.components[0];
              component2 = this.components[1];
              component3 = this.components[2];
              for (y = 0; y < height; y++) {
                component1Line = component1.lines[0 | y * component1.scaleY * scaleY];
                component2Line = component2.lines[0 | y * component2.scaleY * scaleY];
                component3Line = component3.lines[0 | y * component3.scaleY * scaleY];
                for (x = 0; x < width; x++) {
                  if (!colorTransform) {
                    R = component1Line[0 | x * component1.scaleX * scaleX];
                    G = component2Line[0 | x * component2.scaleX * scaleX];
                    B = component3Line[0 | x * component3.scaleX * scaleX];
                  } else {
                    Y = component1Line[0 | x * component1.scaleX * scaleX];
                    Cb = component2Line[0 | x * component2.scaleX * scaleX];
                    Cr = component3Line[0 | x * component3.scaleX * scaleX];
                    R = clampTo8bit(Y + 1.402 * (Cr - 128));
                    G = clampTo8bit(Y - 0.3441363 * (Cb - 128) - 0.71413636 * (Cr - 128));
                    B = clampTo8bit(Y + 1.772 * (Cb - 128));
                  }
                  data[offset++] = R;
                  data[offset++] = G;
                  data[offset++] = B;
                }
              }
              break;
            case 4:
              if (!this.adobe)
                throw new Error("Unsupported color mode (4 components)");
              colorTransform = false;
              if (this.adobe && this.adobe.transformCode)
                colorTransform = true;
              else if (typeof this.opts.colorTransform !== "undefined")
                colorTransform = !!this.opts.colorTransform;
              component1 = this.components[0];
              component2 = this.components[1];
              component3 = this.components[2];
              component4 = this.components[3];
              for (y = 0; y < height; y++) {
                component1Line = component1.lines[0 | y * component1.scaleY * scaleY];
                component2Line = component2.lines[0 | y * component2.scaleY * scaleY];
                component3Line = component3.lines[0 | y * component3.scaleY * scaleY];
                component4Line = component4.lines[0 | y * component4.scaleY * scaleY];
                for (x = 0; x < width; x++) {
                  if (!colorTransform) {
                    C = component1Line[0 | x * component1.scaleX * scaleX];
                    M = component2Line[0 | x * component2.scaleX * scaleX];
                    Ye = component3Line[0 | x * component3.scaleX * scaleX];
                    K = component4Line[0 | x * component4.scaleX * scaleX];
                  } else {
                    Y = component1Line[0 | x * component1.scaleX * scaleX];
                    Cb = component2Line[0 | x * component2.scaleX * scaleX];
                    Cr = component3Line[0 | x * component3.scaleX * scaleX];
                    K = component4Line[0 | x * component4.scaleX * scaleX];
                    C = 255 - clampTo8bit(Y + 1.402 * (Cr - 128));
                    M = 255 - clampTo8bit(Y - 0.3441363 * (Cb - 128) - 0.71413636 * (Cr - 128));
                    Ye = 255 - clampTo8bit(Y + 1.772 * (Cb - 128));
                  }
                  data[offset++] = 255 - C;
                  data[offset++] = 255 - M;
                  data[offset++] = 255 - Ye;
                  data[offset++] = 255 - K;
                }
              }
              break;
            default:
              throw new Error("Unsupported color mode");
          }
          return data;
        },
        copyToImageData: function copyToImageData(imageData, formatAsRGBA) {
          var width = imageData.width, height = imageData.height;
          var imageDataArray = imageData.data;
          var data = this.getData(width, height);
          var i = 0, j = 0, x, y;
          var Y, K, C, M, R, G, B;
          switch (this.components.length) {
            case 1:
              for (y = 0; y < height; y++) {
                for (x = 0; x < width; x++) {
                  Y = data[i++];
                  imageDataArray[j++] = Y;
                  imageDataArray[j++] = Y;
                  imageDataArray[j++] = Y;
                  if (formatAsRGBA) {
                    imageDataArray[j++] = 255;
                  }
                }
              }
              break;
            case 3:
              for (y = 0; y < height; y++) {
                for (x = 0; x < width; x++) {
                  R = data[i++];
                  G = data[i++];
                  B = data[i++];
                  imageDataArray[j++] = R;
                  imageDataArray[j++] = G;
                  imageDataArray[j++] = B;
                  if (formatAsRGBA) {
                    imageDataArray[j++] = 255;
                  }
                }
              }
              break;
            case 4:
              for (y = 0; y < height; y++) {
                for (x = 0; x < width; x++) {
                  C = data[i++];
                  M = data[i++];
                  Y = data[i++];
                  K = data[i++];
                  R = 255 - clampTo8bit(C * (1 - K / 255) + K);
                  G = 255 - clampTo8bit(M * (1 - K / 255) + K);
                  B = 255 - clampTo8bit(Y * (1 - K / 255) + K);
                  imageDataArray[j++] = R;
                  imageDataArray[j++] = G;
                  imageDataArray[j++] = B;
                  if (formatAsRGBA) {
                    imageDataArray[j++] = 255;
                  }
                }
              }
              break;
            default:
              throw new Error("Unsupported color mode");
          }
        }
      };
      var totalBytesAllocated = 0;
      var maxMemoryUsageBytes = 0;
      function requestMemoryAllocation(increaseAmount = 0) {
        var totalMemoryImpactBytes = totalBytesAllocated + increaseAmount;
        if (totalMemoryImpactBytes > maxMemoryUsageBytes) {
          var exceededAmount = Math.ceil((totalMemoryImpactBytes - maxMemoryUsageBytes) / 1024 / 1024);
          throw new Error(`maxMemoryUsageInMB limit exceeded by at least ${exceededAmount}MB`);
        }
        totalBytesAllocated = totalMemoryImpactBytes;
      }
      constructor.resetMaxMemoryUsage = function(maxMemoryUsageBytes_) {
        totalBytesAllocated = 0;
        maxMemoryUsageBytes = maxMemoryUsageBytes_;
      };
      constructor.getBytesAllocated = function() {
        return totalBytesAllocated;
      };
      constructor.requestMemoryAllocation = requestMemoryAllocation;
      return constructor;
    })();
    if (typeof module !== "undefined") {
      module.exports = decode;
    } else if (typeof window !== "undefined") {
      window["jpeg-js"] = window["jpeg-js"] || {};
      window["jpeg-js"].decode = decode;
    }
    function decode(jpegData, userOpts = {}) {
      var defaultOpts = {
        // "undefined" means "Choose whether to transform colors based on the image’s color model."
        colorTransform: void 0,
        useTArray: false,
        formatAsRGBA: true,
        tolerantDecoding: true,
        maxResolutionInMP: 100,
        // Don't decode more than 100 megapixels
        maxMemoryUsageInMB: 512
        // Don't decode if memory footprint is more than 512MB
      };
      var opts = { ...defaultOpts, ...userOpts };
      var arr = new Uint8Array(jpegData);
      var decoder = new JpegImage();
      decoder.opts = opts;
      JpegImage.resetMaxMemoryUsage(opts.maxMemoryUsageInMB * 1024 * 1024);
      decoder.parse(arr);
      var channels = opts.formatAsRGBA ? 4 : 3;
      var bytesNeeded = decoder.width * decoder.height * channels;
      try {
        JpegImage.requestMemoryAllocation(bytesNeeded);
        var image = {
          width: decoder.width,
          height: decoder.height,
          exifBuffer: decoder.exifBuffer,
          data: opts.useTArray ? new Uint8Array(bytesNeeded) : Buffer.alloc(bytesNeeded)
        };
        if (decoder.comments.length > 0) {
          image["comments"] = decoder.comments;
        }
      } catch (err) {
        if (err instanceof RangeError) {
          throw new Error("Could not allocate enough memory for the image. Required: " + bytesNeeded);
        }
        if (err instanceof ReferenceError) {
          if (err.message === "Buffer is not defined") {
            throw new Error("Buffer is not globally defined in this environment. Consider setting useTArray to true");
          }
        }
        throw err;
      }
      decoder.copyToImageData(image, opts.formatAsRGBA);
      return image;
    }
  }
});

// node_modules/jpeg-js/index.js
var require_jpeg_js = __commonJS({
  "node_modules/jpeg-js/index.js"(exports, module) {
    var encode = require_encoder();
    var decode = require_decoder();
    module.exports = {
      encode,
      decode
    };
  }
});

// src/ocr/index.ts
var import_tesseract2 = __toESM(require_src(), 1);

// src/core/raster.ts
function validRaster({ width, height, data }) {
  return Number.isSafeInteger(width) && width >= 24 && Number.isSafeInteger(height) && height >= 24 && data.length === width * height * 4;
}
function colorAt({ width, data }, x, y) {
  const i = (y * width + x) * 4;
  const a = data[i + 3] / 255;
  return [
    255 + a * (data[i] - 255),
    255 + a * (data[i + 1] - 255),
    255 + a * (data[i + 2] - 255)
  ];
}
function median(values) {
  const sorted = [...values].sort((a, b) => a - b);
  const i = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[i] : (sorted[i - 1] + sorted[i]) / 2;
}
function luminance([r, g, b]) {
  return 0.299 * r + 0.587 * g + 0.114 * b;
}
function luminanceAt(data, offset) {
  const alpha = data[offset + 3] / 255;
  return 0.299 * (255 + alpha * (data[offset] - 255)) + 0.587 * (255 + alpha * (data[offset + 1] - 255)) + 0.114 * (255 + alpha * (data[offset + 2] - 255));
}
function distance(a, b) {
  return Math.max(Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1]), Math.abs(a[2] - b[2]));
}
function runs(width, height, ink, horizontal) {
  const length = horizontal ? width : height;
  const count = horizontal ? height : width;
  const minLength = Math.round(length * 0.36);
  const maxGap = Math.max(1, Math.round(length * 5e-3));
  const found = [];
  for (let cross = 0; cross < count; cross++) {
    let start = 0;
    let end = -Infinity;
    let strength = 0;
    for (let along = 0; along < length; along++) {
      const p = horizontal ? cross * width + along : along * width + cross;
      if (ink[p] < 80) continue;
      if (along - end > maxGap + 1) {
        if (end - start >= minLength) found.push({ cross, start, end, strength: strength / (end - start + 1) });
        start = along;
        strength = 0;
      }
      end = along;
      strength += ink[p];
    }
    if (end - start >= minLength) found.push({ cross, start, end, strength: strength / (end - start + 1) });
  }
  return found;
}
function backgroundColor(raster) {
  const { width, height } = raster;
  const corners = [
    colorAt(raster, 0, 0),
    colorAt(raster, width - 1, 0),
    colorAt(raster, 0, height - 1),
    colorAt(raster, width - 1, height - 1)
  ];
  return [
    median(corners.map((c) => c[0])),
    median(corners.map((c) => c[1])),
    median(corners.map((c) => c[2]))
  ];
}
function findFrame(raster) {
  if (!validRaster(raster)) return null;
  const { width, height, data } = raster;
  const background = backgroundColor(raster);
  const bg = luminance(background);
  const light = bg >= 128;
  const ink = new Uint8Array(width * height);
  for (let p = 0; p < ink.length; p++) {
    const delta = luminanceAt(data, p * 4) - bg;
    ink[p] = Math.max(0, light ? -delta : delta);
  }
  const hs = runs(width, height, ink, true);
  const vs = runs(width, height, ink, false);
  const near = Math.max(5, Math.round(Math.min(width, height) * 0.012));
  let left;
  let bottom;
  let best = 0;
  for (const h of hs) for (const v of vs) {
    if (Math.abs(h.start - v.cross) > near || Math.abs(v.end - h.cross) > near) continue;
    const area = (h.end - v.cross) * (h.cross - v.start);
    const score = area * (h.strength + v.strength);
    if (score > best) {
      best = score;
      left = v;
      bottom = h;
    }
  }
  if (!left || !bottom) return null;
  const l = left;
  const b = bottom;
  const right = vs.filter((v) => Math.abs(v.cross - b.end) <= near && Math.abs(v.start - l.start) <= near && Math.abs(v.end - b.cross) <= near).sort((a, c) => c.strength - a.strength)[0];
  const top = hs.filter((h) => Math.abs(h.cross - l.start) <= near && Math.abs(h.start - l.cross) <= near && Math.abs(h.end - b.end) <= near).sort((a, c) => c.strength - a.strength)[0];
  const plot = { x0: l.cross, x1: right?.cross ?? b.end, y0: top?.cross ?? l.start, y1: b.cross };
  const spines = { bottom: true, left: true, right: !!right, top: !!top };
  const ticks = { bottom: [], left: [], right: [], top: [] };
  for (const side of ["left", "bottom", "right", "top"]) {
    if (!spines[side]) continue;
    const alongX2 = side === "bottom" || side === "top";
    const outward = side === "bottom" || side === "right" ? 1 : -1;
    const cross = side === "left" ? plot.x0 : side === "right" ? plot.x1 : side === "top" ? plot.y0 : plot.y1;
    const begin = alongX2 ? plot.x0 : plot.y0;
    const end = alongX2 ? plot.x1 : plot.y1;
    const thickness = Math.max(2, Math.round(Math.min(width, height) * 4e-3));
    let group = [];
    for (let p = begin; p <= end + 1; p++) {
      let hits = 0;
      for (let step = 1; step <= thickness + 1 && p <= end; step++) {
        const q = cross + outward * step;
        const x = alongX2 ? p : q;
        const y = alongX2 ? q : p;
        if (x < 0 || x >= width || y < 0 || y >= height || ink[y * width + x] < 80) break;
        hits++;
      }
      if (hits >= thickness) {
        group.push(p);
      } else if (group.length) {
        if (group.length <= 2 * thickness + 1) ticks[side].push(median(group));
        group = [];
      }
    }
  }
  return { plot, background, light, spines, ticks };
}

// src/core/text.ts
function parseTick(text) {
  const normalized = text.normalize("NFKC").trim().replace(/[−–﹣]/g, "-").replace(/^([+-])\s+/, "$1");
  const percent = /%$/.test(normalized);
  const number2 = normalized.replace(/\s*%$/, "");
  if (!/^[+-]?(?:\d+|\d{1,3}(?:,\d{3})+|\d{1,3}(?:[ '\u2019]\d{3})+)(?:\.\d+)?$|^[+-]?\.\d+$/.test(number2)) {
    return null;
  }
  const value = Number(number2.replace(/[, '\u2019]/g, "")) / (percent ? 100 : 1);
  return Number.isFinite(value) ? { value, percent } : null;
}
function labelKey(label) {
  return label.normalize("NFKC").trim().replace(/\s+/g, " ").toLowerCase();
}

// src/ocr/bitmap.ts
function bitmap(raster, box, scale, light) {
  const pad = 12;
  const width = (box.x1 - box.x0) * scale + 2 * pad;
  const height = (box.y1 - box.y0) * scale + 2 * pad;
  const stride = Math.ceil(width * 3 / 4) * 4;
  const bytes = new Uint8Array(54 + stride * height);
  const header = new DataView(bytes.buffer);
  header.setUint16(0, 19778, true);
  header.setUint32(2, bytes.length, true);
  header.setUint32(10, 54, true);
  header.setUint32(14, 40, true);
  header.setInt32(18, width, true);
  header.setInt32(22, height, true);
  header.setUint16(26, 1, true);
  header.setUint16(28, 24, true);
  bytes.fill(255, 54);
  const shades = new Uint8Array((box.x1 - box.x0) * (box.y1 - box.y0));
  const sourceWidth = box.x1 - box.x0;
  const sourceHeight = box.y1 - box.y0;
  for (let y = 0; y < sourceHeight; y++) for (let x = 0; x < sourceWidth; x++) {
    const luma = luminance(colorAt(raster, box.x0 + x, box.y0 + y));
    shades[y * sourceWidth + x] = light ? luma : 255 - luma;
  }
  const sample = (x, y) => x < 0 || y < 0 || x >= sourceWidth || y >= sourceHeight ? 255 : shades[y * sourceWidth + x];
  for (let y = 0; y < sourceHeight * scale; y++) for (let x = 0; x < sourceWidth * scale; x++) {
    const sx = (x + 0.5) / scale - 0.5;
    const sy = (y + 0.5) / scale - 0.5;
    const left = Math.floor(sx);
    const top = Math.floor(sy);
    const h = sx - left;
    const v = sy - top;
    const upper = sample(left, top) * (1 - h) + sample(left + 1, top) * h;
    const lower = sample(left, top + 1) * (1 - h) + sample(left + 1, top + 1) * h;
    const target = 54 + (height - y - pad - 1) * stride + (x + pad) * 3;
    bytes.fill(Math.round(upper * (1 - v) + lower * v), target, target + 3);
  }
  return bytes;
}
function imageInput(bytes) {
  return typeof Buffer !== "undefined" && typeof window === "undefined" ? Buffer.from(bytes.buffer) : new Blob([bytes], { type: "image/bmp" });
}

// src/ocr/regions-read.ts
var import_tesseract = __toESM(require_src(), 1);

// src/ocr/regions.ts
function textRegions(raster) {
  const { width, height } = raster;
  const size = Math.min(width, height);
  const background = luminance(backgroundColor(raster));
  const mask = new Uint8Array(width * height);
  for (let p = 0; p < mask.length; p++) {
    if (Math.abs(luminanceAt(raster.data, p * 4) - background) >= 52) mask[p] = 1;
  }
  const glyphs2 = [];
  for (let i = 0; i < mask.length; i++) {
    if (!mask[i]) continue;
    const x = i % width;
    const y = Math.floor(i / width);
    const box = { x0: x, y0: y, x1: x + 1, y1: y + 1, count: 0 };
    const queue = [i];
    mask[i] = 0;
    for (const p of queue) {
      const x2 = p % width;
      const y2 = Math.floor(p / width);
      box.x0 = Math.min(box.x0, x2);
      box.x1 = Math.max(box.x1, x2 + 1);
      box.y0 = Math.min(box.y0, y2);
      box.y1 = Math.max(box.y1, y2 + 1);
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        const q = p + dy * width + dx;
        if (x2 + dx < 0 || x2 + dx >= width || !mask[q]) continue;
        mask[q] = 0;
        queue.push(q);
      }
    }
    box.count = queue.length;
    const w = box.x1 - box.x0;
    const h = box.y1 - box.y0;
    if (w <= Math.max(15, size * 0.08) && h <= Math.max(18, size * 0.085) && w <= Math.max(10, h * 3.1) && (box.count >= 2 || size < 540)) glyphs2.push(box);
  }
  const textHeight = median(glyphs2.filter((g) => g.y1 - g.y0 >= 5).map((g) => g.y1 - g.y0)) || 9;
  const regions = [];
  for (const glyph of glyphs2.sort((a, b) => a.x0 - b.x0 || a.y0 - b.y0)) {
    const h = glyph.y1 - glyph.y0;
    const nearby = regions.filter((r) => {
      const rh = r.y1 - r.y0;
      const gap = glyph.x0 - r.x1;
      const scale = Math.max(h, rh, textHeight * 0.7);
      return gap <= scale * 0.83 && glyph.x1 >= r.x0 - scale * 0.83 && glyph.y0 <= r.y1 + scale * 0.22 && glyph.y1 >= r.y0 - scale * 0.22 && Math.max(glyph.y1, r.y1) - Math.min(glyph.y0, r.y0) <= scale * 1.36;
    });
    if (!nearby.length) {
      regions.push(glyph);
      continue;
    }
    const box = nearby[0];
    for (const g of [glyph, ...nearby.slice(1)]) {
      box.x0 = Math.min(box.x0, g.x0);
      box.x1 = Math.max(box.x1, g.x1);
      box.y0 = Math.min(box.y0, g.y0);
      box.y1 = Math.max(box.y1, g.y1);
      box.count += g.count;
      if (g !== glyph) regions.splice(regions.indexOf(g), 1);
    }
  }
  return regions.filter((r) => r.y1 - r.y0 >= Math.max(5, textHeight * 0.47) && r.count >= 5 && r.x1 - r.x0 >= 2).sort((a, b) => a.y0 - b.y0 || a.x0 - b.x0);
}

// src/ocr/regions-read.ts
function clean(text) {
  return text.replace(/[−–﹣]/g, "-").trim().replace(/\s+/g, " ");
}
async function readAtlas(worker, raster, boxes, numeric = false) {
  if (!boxes.length || boxes.length > 240) return [];
  const bg = luminance(backgroundColor(raster));
  const light = bg >= 128;
  const columns = Math.ceil(boxes.length / 14);
  const rowHeight = 47;
  const columnWidths = Array.from({ length: columns }, () => 0);
  const tiles = boxes.map((box, i) => {
    const scale = Math.min(5, 28 / (box.y1 - box.y0));
    const col = Math.floor(i / 14);
    columnWidths[col] = Math.max(columnWidths[col], Math.ceil((box.x1 - box.x0) * scale) + 35);
    return { box, x: col, y: i % 14 * rowHeight + 12, scale };
  });
  const width = columnWidths.reduce((sum, n) => sum + n, 0);
  const height = Math.min(boxes.length, 14) * rowHeight;
  if (width * height > 3e6) return [];
  const tile = { width, height, data: new Uint8ClampedArray(width * height * 4).fill(255) };
  for (const placement of tiles) {
    const { box, y, scale } = placement;
    placement.x = columnWidths.slice(0, placement.x).reduce((sum, n) => sum + n, 12);
    for (let dy = 0; dy < (box.y1 - box.y0) * scale; dy++) for (let dx = 0; dx < (box.x1 - box.x0) * scale; dx++) {
      const sx = box.x0 + (dx + 0.5) / scale - 0.5;
      const sy = box.y0 + (dy + 0.5) / scale - 0.5;
      const left = Math.floor(sx);
      const top = Math.floor(sy);
      const fx = sx - left;
      const fy = sy - top;
      const sample = (x, y2) => x < box.x0 || x >= box.x1 || y2 < box.y0 || y2 >= box.y1 ? bg : luminanceAt(raster.data, (y2 * raster.width + x) * 4);
      const original = (1 - fy) * ((1 - fx) * sample(left, top) + fx * sample(left + 1, top)) + fy * ((1 - fx) * sample(left, top + 1) + fx * sample(left + 1, top + 1));
      const ink = (bg - original) * (light ? 1 : -1);
      const shade = 255 - Math.min(255, Math.max(0, (ink - 9) * 1.5));
      const p = ((y + dy) * width + placement.x + dx) * 4;
      tile.data[p] = tile.data[p + 1] = tile.data[p + 2] = shade;
    }
  }
  await worker.setParameters({
    tessedit_pageseg_mode: import_tesseract.default.PSM.SINGLE_BLOCK,
    tessedit_char_whitelist: numeric ? "0123456789,.%+-\u2212" : ""
  });
  const image = bitmap(tile, { x0: 0, y0: 0, x1: width, y1: height }, 1, true);
  const { data } = await worker.recognize(imageInput(image), {}, { blocks: true });
  const matches = /* @__PURE__ */ new Map();
  for (const block of data.blocks ?? []) for (const paragraph of block.paragraphs) {
    for (const line of paragraph.lines) for (const word of line.words) {
      const x = (word.bbox.x0 + word.bbox.x1) / 2 - 12;
      const y = (word.bbox.y0 + word.bbox.y1) / 2 - 12;
      const t = tiles.find((t2) => x >= t2.x - 4 && x <= t2.x + (t2.box.x1 - t2.box.x0) * t2.scale + 4 && y >= t2.y - 4 && y <= t2.y + (t2.box.y1 - t2.box.y0) * t2.scale + 4);
      if (!t) continue;
      const words = matches.get(t) ?? [];
      words.push({ text: clean(word.text), conf: word.confidence, x });
      matches.set(t, words);
    }
  }
  return [...matches].map(([t, words]) => ({
    ...t.box,
    text: words.sort((a, b) => a.x - b.x).map((w) => w.text).join(" "),
    conf: Math.min(...words.map((w) => w.conf))
  })).filter((w) => w.text);
}
function numberRegions(boxes, words, raster) {
  const anchors = words.filter((w) => parseTick(w.text));
  const selected = /* @__PURE__ */ new Set();
  for (const alongX2 of [true, false]) {
    const extent = alongX2 ? raster.width : raster.height;
    const at = (box) => alongX2 ? (box.x0 + box.x1) / 2 : (box.y0 + box.y1) / 2;
    const align = (box) => alongX2 ? (box.y0 + box.y1) / 2 : box.x1;
    for (const a of anchors) {
      const slack = Math.max(3, (a.y1 - a.y0) * 0.44);
      const aligned = anchors.filter((w) => Math.abs(align(w) - align(a)) <= slack);
      if (aligned.length < 2 || Math.max(...aligned.map(at)) - Math.min(...aligned.map(at)) < extent * 0.13) continue;
      for (const b of boxes) {
        if (Math.abs(align(b) - align(a)) > slack || b.x1 - b.x0 > (b.y1 - b.y0) * 5.6 || Math.abs(b.y1 - b.y0 - (a.y1 - a.y0)) > (a.y1 - a.y0) * 0.64) continue;
        const original = words.find((w) => w.x0 === b.x0 && w.x1 === b.x1 && w.y0 === b.y0 && w.y1 === b.y1);
        if (!original || original.conf < 61 || !parseTick(original.text)) selected.add(b);
      }
    }
  }
  return [...selected].slice(0, 60);
}
async function readRegions(worker, raster) {
  const boxes = textRegions(raster);
  const words = await readAtlas(worker, raster, boxes);
  const retry = numberRegions(boxes, words, raster);
  if (!retry.length) return words;
  const digits = await readAtlas(worker, raster, retry, true);
  await worker.setParameters({ tessedit_char_whitelist: "" });
  for (const digit of digits) {
    if (digit.conf < 34 || !parseTick(digit.text)) continue;
    const word = words.find((w) => w.x0 === digit.x0 && w.x1 === digit.x1 && w.y0 === digit.y0 && w.y1 === digit.y1);
    if (!word) words.push({ ...digit, text: "", numericText: digit.text, numericConfidence: digit.conf });
    else if (word.text !== digit.text) {
      word.numericText = digit.text;
      word.numericConfidence = digit.conf;
    }
  }
  return words;
}

// src/ocr/index.ts
function textCell(raster, frame, side, i) {
  const horizontal = side === "bottom" || side === "top";
  const limit = horizontal ? raster.width : raster.height;
  const direction = side === "bottom" || side === "right" ? 1 : -1;
  const ticks = frame.ticks[side];
  const p = ticks[i];
  const { plot } = frame;
  const axis = side === "bottom" ? plot.y1 : side === "top" ? plot.y0 : side === "left" ? plot.x0 : plot.x1;
  const before = ticks[i - 1] ?? p - (ticks[i + 1] - p || limit * 0.15);
  const after = ticks[i + 1] ?? p + (p - ticks[i - 1] || limit * 0.15);
  const halfHeight = Math.round(raster.height * 0.031);
  const start = Math.max(0, Math.ceil(horizontal ? (p + before) / 2 : Math.max((p + before) / 2, p - halfHeight)));
  const end = Math.min(limit, Math.ceil(horizontal ? (p + after) / 2 : Math.min((p + after) / 2, p + halfHeight + 1)));
  const bg = luminance(frame.background);
  const unit = Math.min(raster.width, raster.height);
  const begin = Math.max(3, Math.ceil(unit * 0.015));
  const depthLimit = horizontal ? Math.round(raster.height * 0.088) : Math.round(raster.width * 0.24);
  const gap = Math.max(3, Math.round(unit * (horizontal ? 9e-3 : 0.016)));
  let box = null;
  let last = -Infinity;
  for (let step = begin; step <= depthLimit; step++) {
    const q = axis + step * direction;
    if (q < 0 || q >= (horizontal ? raster.height : raster.width)) break;
    for (let n = start; n < end; n++) {
      const x = horizontal ? n : q;
      const y = horizontal ? q : n;
      const contrast = Math.abs(luminance(colorAt(raster, x, y)) - bg);
      if (contrast < 68) continue;
      last = step;
      if (box) {
        box.x0 = Math.min(box.x0, x);
        box.x1 = Math.max(box.x1, x + 1);
        box.y0 = Math.min(box.y0, y);
        box.y1 = Math.max(box.y1, y + 1);
      } else {
        box = { x0: x, x1: x + 1, y0: y, y1: y + 1 };
      }
    }
    if (box && step - last >= gap) break;
  }
  return box && box.x1 - box.x0 >= 2 && box.y1 - box.y0 >= 3 ? box : null;
}
async function readCompactCodes(worker, raster, frame, words) {
  if (words.length < 4 || !words.every((w) => w.x1 - w.x0 <= (w.y1 - w.y0) * 2.3 && /^[\p{L}\p{N}|]{1,3}$/u.test(w.text))) return words;
  const rowHeight = Math.max(...words.map((w) => w.y1 - w.y0)) + 14;
  const width = Math.max(...words.map((w) => w.x1 - w.x0)) + 22;
  const height = rowHeight * words.length;
  const tile = { width, height, data: new Uint8ClampedArray(width * height * 4) };
  for (let i = 0; i < tile.data.length; i += 4) tile.data.set([...frame.background, 255], i);
  for (const [i, word] of words.entries()) {
    for (let y = word.y0; y < word.y1; y++) {
      const start = (y * raster.width + word.x0) * 4;
      const length = 4 * (word.x1 - word.x0);
      const target = ((i * rowHeight + 5 + y - word.y0) * width + 5) * 4;
      tile.data.set(raster.data.subarray(start, start + length), target);
    }
  }
  await worker.setParameters({ tessedit_pageseg_mode: import_tesseract2.default.PSM.SINGLE_BLOCK });
  const image = bitmap(tile, { x0: 0, y0: 0, x1: width, y1: height }, 2, frame.light);
  const { data } = await worker.recognize(imageInput(image), {}, { blocks: true });
  const recognized = /* @__PURE__ */ new Map();
  for (const block of data.blocks ?? []) for (const paragraph of block.paragraphs) {
    for (const line of paragraph.lines) {
      const row = Math.floor(((line.bbox.y0 + line.bbox.y1) / 2 - 12) / (2 * rowHeight));
      if (row >= 0 && row < words.length && line.words.length === 1) {
        recognized.set(row, { text: clean(line.words[0].text), conf: line.words[0].confidence });
      }
    }
  }
  const counts = /* @__PURE__ */ new Map();
  for (const word of recognized.values()) {
    const code = /^([A-Za-z])\d$|^\d([A-Za-z])$/.exec(word.text);
    const affix = code?.[1] ? `${code[1]}#` : code?.[2] ? `#${code[2]}` : null;
    if (affix) counts.set(affix, (counts.get(affix) ?? 0) + 1);
  }
  const pattern = [...counts].find(([, count]) => count > words.length / 2)?.[0];
  if (!pattern) return words;
  const digitFirst = pattern.startsWith("#");
  const affixAt = digitFirst ? 1 : 0;
  const digitAt = digitFirst ? 0 : 1;
  const updated = [...words];
  for (const [i, word] of words.entries()) {
    const choice = recognized.get(i);
    if (choice?.text.length !== 2 || choice.text[affixAt] !== pattern[affixAt]) continue;
    if (/^\d$/.test(choice.text[digitAt])) {
      updated[i] = { ...word, ...choice };
      continue;
    }
    const bg = luminance(frame.background);
    const gaps = [];
    for (let x = word.x0 + 1; x < word.x1 - 1; x++) {
      let ink = false;
      for (let y = word.y0; y < word.y1; y++) {
        if (Math.abs(luminance(colorAt(raster, x, y)) - bg) >= 95) ink = true;
      }
      if (!ink) gaps.push(x);
    }
    const center = (word.x0 + word.x1) / 2;
    const split = gaps.sort((a, b) => Math.abs(a - center) - Math.abs(b - center))[0];
    if (split === void 0 || Math.abs(split - center) > (word.x1 - word.x0) * 0.2) continue;
    await worker.setParameters({ tessedit_pageseg_mode: import_tesseract2.default.PSM.SINGLE_CHAR });
    const glyph = digitFirst ? { ...word, x1: split } : { ...word, x0: split + 1 };
    const { data: number2 } = await worker.recognize(imageInput(bitmap(raster, glyph, 3, frame.light)));
    const digit = clean(number2.text);
    if (/^\d$/.test(digit) && number2.confidence >= 85) {
      updated[i] = { ...word, text: pattern.replace("#", digit), conf: Math.min(choice.conf, number2.confidence) };
    }
  }
  return updated;
}
async function readCell(worker, raster, box, light) {
  for (const scale of [2, 3, 4]) {
    const { data } = await worker.recognize(imageInput(bitmap(raster, box, scale, light)), {}, { blocks: true });
    const text = clean(data.text);
    const bounds = (data.blocks ?? []).flatMap((b) => b.paragraphs.flatMap((p) => p.lines.flatMap((l) => l.words.map((w) => w.bbox))));
    if (!text || !bounds.length) continue;
    const width = Math.max(...bounds.map((b) => b.x1)) - Math.min(...bounds.map((b) => b.x0));
    const height = Math.max(...bounds.map((b) => b.y1)) - Math.min(...bounds.map((b) => b.y0));
    if (width >= (box.x1 - box.x0) * scale * 0.8 && height >= (box.y1 - box.y0) * scale * 0.65) {
      return { ...box, text, conf: data.confidence };
    }
  }
  return null;
}
async function createChartOcr(options = {}, languages = "eng") {
  const { wasmPath, ...settings } = options;
  const browser = typeof process === "undefined" || !process.versions?.node;
  let relay;
  const knownCore = settings.corePath && /(?:^|\/)tesseract-core-lstm\.wasm\.js$/.test(settings.corePath);
  if (browser && (!settings.corePath || wasmPath || knownCore)) {
    const core = settings.corePath ? new URL(settings.corePath, document.baseURI) : new URL("../../vendor/tesseract-core/tesseract-core-lstm.wasm.js", import.meta.url);
    const wasm = wasmPath ? new URL(wasmPath, document.baseURI) : settings.corePath ? new URL("tesseract-core-lstm.wasm", core) : new URL("../../vendor/tesseract-core/tesseract-core-lstm.wasm", import.meta.url);
    relay = URL.createObjectURL(new Blob([
      `self.chartOcrWasmUrl=${JSON.stringify(wasm.href)};importScripts(${JSON.stringify(core.href)});`
    ], { type: "text/javascript" }));
    settings.corePath = `${relay}#.js`;
  }
  let worker;
  try {
    worker = await import_tesseract2.default.createWorker(languages, import_tesseract2.default.OEM.LSTM_ONLY, settings);
  } finally {
    if (relay) URL.revokeObjectURL(relay);
  }
  let queue = Promise.resolve();
  let closed = false;
  async function read(raster) {
    if (!validRaster(raster)) return [];
    const whole = await readRegions(worker, raster);
    const frame = findFrame(raster);
    const words = [];
    if (frame && frame.ticks.left.length && frame.ticks.bottom.length) {
      for (const side of ["left", "bottom", "right", "top"]) {
        await worker.setParameters({ tessedit_pageseg_mode: import_tesseract2.default.PSM.SINGLE_LINE });
        const labels = [];
        for (let i = 0; i < frame.ticks[side].length; i++) {
          const box = textCell(raster, frame, side, i);
          if (!box) continue;
          const existing = whole.find((w) => w.conf >= 94 && !w.numericText && Math.abs(w.x0 - box.x0) <= 1 && Math.abs(w.x1 - box.x1) <= 1 && Math.abs(w.y0 - box.y0) <= 1 && Math.abs(w.y1 - box.y1) <= 1);
          const word = existing ? { ...box, text: existing.text, conf: existing.conf } : await readCell(worker, raster, box, frame.light);
          if (word) labels.push(word);
        }
        const codes = await readCompactCodes(worker, raster, frame, labels);
        if (codes === labels && labels.filter((w) => parseTick(w.text)).length >= Math.max(3, labels.length / 2)) {
          await worker.setParameters({ tessedit_pageseg_mode: import_tesseract2.default.PSM.SINGLE_LINE });
          for (const word of labels) {
            if (word.conf >= 90) continue;
            const { data } = await worker.recognize(imageInput(bitmap(raster, word, 4, frame.light)));
            const text = clean(data.text);
            if (parseTick(text) && data.confidence > word.conf) {
              word.text = text;
              word.conf = data.confidence;
            }
          }
        }
        words.push(...codes);
      }
      return [...words.map((w) => ({ ...w, registered: true })), ...whole.filter((w) => !words.some((t) => w.x0 < t.x1 && w.x1 > t.x0 && w.y0 < t.y1 && w.y1 > t.y0))];
    }
    return whole;
  }
  return {
    read(raster) {
      if (closed) return Promise.reject(new Error("The OCR worker is closed"));
      const result = queue.then(() => read(raster));
      queue = result.catch(() => {
      });
      return result;
    },
    async close() {
      if (closed) return;
      closed = true;
      await queue;
      await worker.terminate();
    }
  };
}

// src/engine/browser-reader.ts
async function openReader(backend, weights, assets, threads, signal) {
  signal.throwIfAborted();
  const worker = new Worker(new URL("./reader-worker.js", import.meta.url), { type: "module" });
  let closed = false;
  let failPending;
  function close() {
    if (!closed) worker.terminate();
    closed = true;
  }
  function fail(error) {
    close();
    failPending?.(error);
  }
  worker.onerror = (event) => fail(new Error(event.message || "DePlot worker failed"));
  worker.onmessageerror = () => fail(new Error("Could not read DePlot worker reply"));
  function request(message, expected, signal2, onLine, transfer2 = []) {
    return new Promise((resolve, reject) => {
      signal2.throwIfAborted();
      if (closed) throw new Error("The DePlot worker is closed");
      const finish = () => {
        worker.onmessage = null;
        failPending = void 0;
        signal2.removeEventListener("abort", abort);
      };
      const abort = () => fail(signal2.reason);
      failPending = (error) => {
        finish();
        reject(error);
      };
      signal2.addEventListener("abort", abort, { once: true });
      worker.onmessage = ({ data }) => {
        try {
          if (data.type === "error") throw new Error(data.message);
          if (data.type === "line") onLine?.(data.line);
          if (data.type === expected) {
            finish();
            resolve(data);
          }
        } catch (error) {
          fail(error);
        }
      };
      try {
        worker.postMessage(message, transfer2);
      } catch (error) {
        fail(error);
      }
    });
  }
  const transfer = backend === "wasm" ? [weights.encoder.buffer, weights.decoder.buffer] : [];
  try {
    const loaded = await request({ type: "load", backend, weights, assets, threads }, "loaded", signal, void 0, transfer);
    return {
      threads: loaded.threads,
      close,
      read: (raster, onLine, signal2) => request({ type: "read", raster }, "result", signal2, onLine)
    };
  } catch (error) {
    close();
    throw error;
  }
}

// src/core/ink.ts
function plotInk(raster, frame) {
  const { plot, background, light } = frame;
  const { width, height } = raster;
  const mask = new Uint8Array(width * height);
  const rgb = new Uint8Array(mask.length * 3);
  const bg = luminance(background);
  const inner = { x0: plot.x0 + 1, y0: plot.y0 + 1, x1: plot.x1 - 1, y1: plot.y1 - 1 };
  const rows = new Uint32Array(height);
  const cols = new Uint32Array(width);
  for (let y = inner.y0; y <= inner.y1; y++) for (let x = inner.x0; x <= inner.x1; x++) {
    const c = colorAt(raster, x, y);
    const p = y * width + x;
    const chroma = Math.max(...c) - Math.min(...c);
    const delta = (luminance(c) - bg) * (light ? -1 : 1);
    if (chroma >= 28 && distance(c, background) >= 48) {
      mask[p] = 2;
    } else if (delta >= 89) {
      mask[p] = 1;
      rows[y]++;
      cols[x]++;
    } else {
      continue;
    }
    rgb.set(c, 3 * p);
  }
  for (let y = inner.y0; y <= inner.y1; y++) for (let x = inner.x0; x <= inner.x1; x++) {
    const p = y * width + x;
    if (mask[p] === 1 && (rows[y] >= (inner.x1 - inner.x0 + 1) * 0.96 || cols[x] >= (inner.y1 - inner.y0 + 1) * 0.96)) {
      mask[p] = 0;
    }
  }
  const components = [];
  for (let y = inner.y0; y <= inner.y1; y++) for (let x = inner.x0; x <= inner.x1; x++) {
    const p = y * width + x;
    if (!mask[p]) continue;
    const component = { x0: x, x1: x, y0: y, y1: y, pixels: [p] };
    const queue = component.pixels;
    mask[p] = 0;
    for (let i = 0; i < queue.length; i++) {
      const at = queue[i];
      const cx = at % width;
      const cy = Math.floor(at / width);
      component.x0 = Math.min(component.x0, cx);
      component.x1 = Math.max(component.x1, cx);
      component.y0 = Math.min(component.y0, cy);
      component.y1 = Math.max(component.y1, cy);
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        const next = at + dy * width + dx;
        if (!mask[next] || (cx + dx < inner.x0 || cx + dx > inner.x1)) continue;
        if (Math.abs(rgb[3 * at] - rgb[3 * next]) > 43 || Math.abs(rgb[3 * at + 1] - rgb[3 * next + 1]) > 43 || Math.abs(rgb[3 * at + 2] - rgb[3 * next + 2]) > 43) continue;
        mask[next] = 0;
        queue.push(next);
      }
    }
    if (queue.length >= 4) components.push(component);
  }
  return { components, width, height, frame };
}
function rectangular(component, plot) {
  const w = component.x1 - component.x0 + 1;
  const h = component.y1 - component.y0 + 1;
  return w >= Math.max(4, (plot.x1 - plot.x0) * 0.018) && h >= Math.max(4, (plot.y1 - plot.y0) * 0.018) && component.pixels.length >= w * h * 0.82;
}
function substantial(component, plot) {
  return component.pixels.length >= Math.max(10, (plot.x1 - plot.x0) * (plot.y1 - plot.y0) * 45e-5) && (component.x1 - component.x0 >= (plot.x1 - plot.x0) * 0.045 || component.y1 - component.y0 >= (plot.y1 - plot.y0) * 0.055);
}
function barFringe(edge, bar, raster, frame) {
  if (edge.x0 < bar.x0 - 1 || edge.x1 > bar.x1 + 1 || edge.y0 < bar.y0 - 1 || edge.y1 > bar.y1 + 1) {
    return false;
  }
  const fill = colorAt(raster, Math.round((bar.x0 + bar.x1) / 2), Math.round((bar.y0 + bar.y1) / 2));
  const delta = fill.map((channel, i) => channel - frame.background[i]);
  const norm = delta.reduce((sum, channel) => sum + channel ** 2, 0);
  if (!norm) return false;
  return edge.pixels.every((pixel) => {
    const x = pixel % raster.width;
    const y = Math.floor(pixel / raster.width);
    if (Math.min(x - bar.x0, bar.x1 - x, y - bar.y0, bar.y1 - y) > 1) return false;
    const sample = colorAt(raster, x, y).map((channel, i) => channel - frame.background[i]);
    const opacity = sample.reduce((sum, channel, i) => sum + channel * delta[i], 0) / norm;
    return opacity >= 0 && opacity < 1 && sample.every((channel, i) => Math.abs(channel - opacity * delta[i]) <= 10);
  });
}

// src/core/budget.ts
var MATCH_FRACTION = 8e-3;

// src/core/calibration.ts
function wordCenter(w, alongX2) {
  return alongX2 ? (w.x0 + w.x1) / 2 : (w.y0 + w.y1) / 2;
}
function validWords(raster, words) {
  return words.filter((w) => (w.text.trim() || w.numericText?.trim()) && Number.isFinite(w.conf) && w.conf >= 0 && [w.x0, w.x1, w.y0, w.y1].every(Number.isFinite) && w.x0 >= 0 && w.y0 >= 0 && w.x1 <= raster.width && w.y1 <= raster.height && w.x0 < w.x1 && w.y0 < w.y1);
}
function outside(w, bounds, side) {
  switch (side) {
    case "left":
      return w.x1 <= bounds.x0 + 2;
    case "right":
      return w.x0 >= bounds.x1 - 2;
    case "top":
      return w.y1 <= bounds.y0 + 2;
    case "bottom":
      return w.y0 >= bounds.y1 - 2;
  }
}
function unionWords(words) {
  if (words.length === 1) return words[0];
  return {
    x0: Math.min(...words.map((w) => w.x0)),
    x1: Math.max(...words.map((w) => w.x1)),
    y0: Math.min(...words.map((w) => w.y0)),
    y1: Math.max(...words.map((w) => w.y1)),
    text: [...words].sort((a, b) => a.x0 - b.x0).map((w) => w.text.trim()).join(" "),
    conf: Math.min(...words.map((w) => w.conf))
  };
}
function separateLeftTicks(raster, words, bounds, guides2) {
  const bg = luminance(backgroundColor(raster));
  const joined = words.flatMap((word) => {
    const text = word.text.replace(/\s*[-−–—~]+\s*$/u, "");
    if (!text || text === word.text || !outside(word, bounds, "left")) return [];
    let start = Math.ceil(word.x1);
    let y0 = word.y1;
    let y1 = word.y0;
    for (let x = start - 1; x > word.x0; x--) {
      const ys = [];
      for (let y = Math.floor(word.y0); y < word.y1; y++) {
        if (Math.abs(luminance(colorAt(raster, x, y)) - bg) >= 42) ys.push(y);
      }
      if (!ys.length) {
        if (start < word.x1) break;
        continue;
      }
      start = x;
      y0 = Math.min(y0, ys[0]);
      y1 = Math.max(y1, ys.at(-1));
    }
    const height = word.y1 - word.y0;
    if (start <= word.x0 + 1 || word.x1 - start < 2 || y1 - y0 > Math.max(2, height * 0.22) || Math.abs((y1 + y0 + 1) / 2 - wordCenter(word, false)) > height * 0.33) return [];
    let end = start - 1;
    while (end > word.x0 + 1) {
      let hit = false;
      for (let y = Math.floor(word.y0); y < word.y1; y++) {
        if (Math.abs(luminance(colorAt(raster, end - 1, y)) - bg) >= 42) hit = true;
      }
      if (hit) break;
      end--;
    }
    return [{ word, end, text }];
  });
  if (joined.length < 2) return words;
  const anchored = joined.filter(({ word }) => guides2.yGuides.some((g) => Math.abs(g.start - word.x1) <= 3 && g.pixel >= word.y0 && g.pixel <= word.y1) || guides2.xGuides.some((g) => Math.abs(g.pixel - word.x1) <= 3 && g.start <= word.y0 && g.end >= word.y1));
  const replacements = new Map(joined.filter(({ word }) => anchored.some((other) => Math.abs(other.word.x1 - word.x1) <= 1.5) && joined.some((other) => other.word !== word && Math.abs(other.word.x1 - word.x1) <= 1.5)).map(({ word, end, text }) => [word, { ...word, x1: end, text }]));
  return words.map((word) => replacements.get(word) ?? word);
}
function regression(ticks) {
  const meanX = ticks.reduce((s, t) => s + t.pixel, 0) / ticks.length;
  const meanY = ticks.reduce((s, t) => s + t.value, 0) / ticks.length;
  const a = ticks.reduce((s, t) => s + (t.pixel - meanX) * (t.value - meanY), 0) / ticks.reduce((s, t) => s + (t.pixel - meanX) ** 2, 0);
  return { a, b: meanY - a * meanX };
}
function axisLanes(words, bounds, side, extent) {
  const alongX2 = side === "top" || side === "bottom";
  const start = alongX2 ? bounds.x0 : bounds.y0;
  const stop = alongX2 ? bounds.x1 : bounds.y1;
  const margin = Math.max(extent * 0.08, (stop - start) * 0.66);
  const numbers = words.flatMap((word) => {
    const primary = parseTick(word.text);
    const alternate = word.numericText && parseTick(word.numericText);
    const useAlternate = alternate && (!primary || (word.numericConfidence ?? 0) > word.conf + 5);
    const value = useAlternate ? alternate : primary;
    const pixel = wordCenter(word, alongX2);
    if (!value || !outside(word, bounds, side) || pixel < start - margin || pixel > stop + margin) return [];
    return [{
      ...value,
      pixel,
      word: useAlternate ? { ...word, conf: word.numericConfidence ?? 0 } : word,
      text: useAlternate ? word.numericText : word.text
    }];
  });
  const height = median(numbers.map((t) => t.word.y1 - t.word.y0)) || 10;
  const edge = (w) => alongX2 ? wordCenter(w, false) : side === "left" ? w.x1 : w.x0;
  const lanes = [];
  for (const alignment of alongX2 ? [edge] : [
    edge,
    (w) => wordCenter(w, true),
    (w) => side === "left" ? w.x0 : w.x1
  ]) {
    for (const n of numbers) {
      const near = numbers.filter((t) => Math.abs(alignment(t.word) - alignment(n.word)) <= Math.max(2.5, height * 0.32));
      if (near.length < 2 || lanes.some((l) => l.length === near.length && l.every((t) => near.includes(t)))) continue;
      lanes.push(near.sort((a, b) => a.pixel - b.pixel));
    }
  }
  return lanes.sort((a, b) => b.length - a.length || median(b.map((t) => t.word.conf)) - median(a.map((t) => t.word.conf)));
}
function findScale(raster, words, bounds, horizontal, guides2) {
  const extent = horizontal ? raster.width : raster.height;
  const lanes = axisLanes(words, bounds, horizontal ? "bottom" : "left", extent);
  const opposite = axisLanes(words, bounds, horizontal ? "top" : "right", extent);
  if (lanes[0]?.length >= 3 && opposite[0]?.length >= 2 && opposite[0].at(-1).pixel - opposite[0][0].pixel >= extent * 0.16) return "multiple-value-axes";
  const lane = lanes[0]?.length >= 3 ? lanes[0] : opposite[0];
  if (!lane || lane.length < 3) return "insufficient-value-ticks";
  if (new Set(lane.map((t) => t.percent)).size !== 1) return "nonlinear-value-axis";
  const height = median(lane.map((t) => t.word.y1 - t.word.y0));
  const nearGuides = lane.map((t) => {
    const usable = guides2.filter((g) => Math.abs(g.pixel - t.pixel) <= Math.max(3, height * (g.registered ? 1.6 : 0.53)));
    return usable.sort((a2, b2) => Math.abs(a2.pixel - t.pixel) - Math.abs(b2.pixel - t.pixel))[0];
  });
  const snapped = nearGuides.filter((g) => g).length >= 3 && new Set(nearGuides.filter((g) => g)).size >= 3;
  const offsets = lane.flatMap((t, i) => nearGuides[i] ? [t.pixel - nearGuides[i].pixel] : []);
  const offset = snapped ? median(offsets) : 0;
  const coherent = snapped && offsets.every((o) => Math.abs(o - offset) <= 0.85);
  const commaGrouping = lane.filter((t) => /[1-9]\d{0,2}(,\d{3})+(?:\.\d+)?$/.test(t.text)).length >= 2;
  const candidates = lane.map((t, i) => ({
    ...t,
    value: commaGrouping && /^-?[1-9]\d{0,2}\.\d{3}$/.test(t.text) ? Number(t.text.replace(".", "")) : t.value,
    pixel: (snapped ? nearGuides[i]?.pixel : void 0) ?? t.pixel - (coherent ? offset : 0)
  }));
  const span = candidates.at(-1).pixel - candidates[0].pixel;
  if (span < extent * 0.19) return "insufficient-value-ticks";
  const limit = Math.max(snapped ? 1.25 : 1.6, span * (snapped ? 3e-3 : 5e-3));
  let best = [];
  let bestError = Infinity;
  for (const [i, first] of candidates.entries()) for (const last of candidates.slice(i + 1)) {
    if (last.pixel - first.pixel < span * 0.42 || last.value === first.value) continue;
    const slope = (last.value - first.value) / (last.pixel - first.pixel);
    const intercept = first.value - slope * first.pixel;
    const residual2 = (t) => Math.abs((t.value - intercept) / slope - t.pixel);
    const inliers = candidates.filter((t) => residual2(t) <= limit);
    const error = inliers.reduce((sum, t) => sum + residual2(t), 0);
    if (inliers.length > best.length || inliers.length === best.length && error < bestError) {
      best = inliers;
      bestError = error;
    }
  }
  const omitted = candidates.filter((t) => !best.includes(t));
  if (best.length < 3 || best.length < Math.ceil(lane.length * 0.78) || omitted.some((t) => t.word.conf >= 60) || best.some((t, i) => i > 0 && t.value === best[i - 1].value)) return "nonlinear-value-axis";
  const { a, b } = regression(best);
  const fitSpan = best.at(-1).pixel - best[0].pixel;
  const min = Math.min(horizontal ? bounds.x0 : bounds.y0, best[0].pixel);
  const max = Math.max(horizontal ? bounds.x1 : bounds.y1, best.at(-1).pixel);
  if (!Number.isFinite(a) || !a || fitSpan < (max - min) * 0.59) return "uncertain-calibration";
  const residual = Math.max(...best.map((t) => Math.abs((t.value - b) / a - t.pixel)));
  const registered = best.filter((t) => nearGuides[lane.findIndex((o) => o.word === t.word)]).length;
  const extrapolation = (max - min - fitSpan) / fitSpan;
  const uncertainty = (residual + (snapped && registered === best.length ? 0.55 : coherent ? 0.75 : 0.95)) * (1 + extrapolation);
  if (uncertainty > (max - min) * MATCH_FRACTION) return "uncertain-calibration";
  return {
    value: {
      a,
      b,
      uncertainty,
      percent: best.every((t) => t.percent),
      ticks: best.map(({ pixel, value, text }) => ({ pixel, value, text })),
      ...omitted.length ? { excludedTicks: omitted.map(({ pixel, value, text }) => ({ pixel, value, text, reason: "low-confidence-ocr" })) } : {}
    },
    range: [min, max]
  };
}

// src/core/geometry.ts
function sameShade(rgb, at, r, g, b) {
  return Math.abs(rgb[at] - r) <= 12 && Math.abs(rgb[at + 1] - g) <= 12 && Math.abs(rgb[at + 2] - b) <= 12;
}
function guides(width, height, rgb, background, alongX2) {
  const length = alongX2 ? width : height;
  const count = alongX2 ? height : width;
  const probe = Math.max(3, Math.round(count * 6e-3));
  const stride = alongX2 ? 3 : width * 3;
  const across = alongX2 ? width * 3 : 3;
  const offset = across * probe;
  const lines = [];
  for (let cross = 0; cross < count; cross++) {
    const bins = /* @__PURE__ */ new Map();
    for (let i = 0, p = cross * across; i < length; i++, p += stride) {
      const r = rgb[p];
      const g = rgb[p + 1];
      const b = rgb[p + 2];
      if (Math.max(r, g, b) - Math.min(r, g, b) > 32 || Math.max(Math.abs(r - background[0]), Math.abs(g - background[1]), Math.abs(b - background[2])) < 7) continue;
      const key = Math.round(r / 8) * 1089 + Math.round(g / 8) * 33 + Math.round(b / 8);
      const isolated = Number(!(cross >= probe && sameShade(rgb, p - offset, r, g, b)) && !(cross + probe < count && sameShade(rgb, p + offset, r, g, b)));
      const bin = bins.get(key);
      if (bin) {
        bin.end = i;
        bin.hits++;
        bin.isolated += isolated;
        if (isolated) {
          bin.isolatedStart = Math.min(bin.isolatedStart, i);
          bin.isolatedEnd = i;
        }
      } else bins.set(key, {
        start: i,
        end: i,
        hits: 1,
        isolated,
        isolatedStart: isolated ? i : Infinity,
        isolatedEnd: isolated ? i : -Infinity,
        color: [r, g, b]
      });
    }
    const wins = [...bins.values()].filter((b) => b.end - b.start >= length * 0.46 && (b.hits >= length * 0.31 || b.isolated >= length * 0.24) && b.isolated >= length * 0.065 && b.isolatedEnd - b.isolatedStart >= length * 0.43).sort((a, b) => b.isolated - a.isolated || b.hits - a.hits);
    if (!wins.length) continue;
    const { start, end, color } = wins[0];
    lines.push({ pixel: cross, from: cross, to: cross, start, end, color });
  }
  const merged = [];
  for (const line of lines) {
    const prev = merged.at(-1);
    if (prev && line.from === prev.to + 1 && distance(line.color, prev.color) <= 28 && Math.abs(line.start - prev.start) < length * 0.08 && Math.abs(line.end - prev.end) < length * 0.08) {
      if (distance(line.color, background) > distance(prev.color, background)) prev.color = line.color;
      prev.to = line.to;
      prev.pixel = (prev.from + prev.to) / 2;
      prev.start = Math.min(prev.start, line.start);
      prev.end = Math.max(prev.end, line.end);
    } else merged.push(line);
  }
  return merged.filter((g) => g.to - g.from + 1 <= Math.max(3, count * 9e-3));
}
function geometry(raster, words) {
  const { width, height, data } = raster;
  const background = backgroundColor(raster);
  const rgb = new Uint8Array(width * height * 3);
  const mask = new Uint8Array(width * height);
  for (let p = 0, i = 0, j = 0; p < mask.length; p++, i += 4, j += 3) {
    const alpha = data[i + 3] / 255;
    const r = 255 + alpha * (data[i] - 255);
    const g = 255 + alpha * (data[i + 1] - 255);
    const b = 255 + alpha * (data[i + 2] - 255);
    rgb[j] = r;
    rgb[j + 1] = g;
    rgb[j + 2] = b;
    const delta = Math.max(Math.abs(r - background[0]), Math.abs(g - background[1]), Math.abs(b - background[2]));
    const spread = Math.max(r, g, b) - Math.min(r, g, b);
    if (delta >= 23 && spread >= 27) mask[p] = 2;
    else if (delta >= 43) mask[p] = 1;
  }
  const yGuides = guides(width, height, rgb, background, true);
  const xGuides = guides(width, height, rgb, background, false);
  for (const [axis, found] of [[true, yGuides], [false, xGuides]]) {
    for (const [index, guide] of found.entries()) {
      const adjacent = [found[index - 1], found[index + 1]].filter((g) => g && Math.max(g.from, guide.from) - Math.min(g.to, guide.to) === 1 && Math.min(g.end, guide.end) - Math.max(g.start, guide.start) >= (guide.end - guide.start) * 0.75);
      for (let cross = guide.from; cross <= guide.to; cross++) {
        for (let n = guide.start; n <= guide.end; n++) {
          const p = axis ? cross * width + n : n * width + cross;
          if (mask[p] !== 1) continue;
          const i = p * 3;
          const sample = [rgb[i], rgb[i + 1], rgb[i + 2]];
          if (distance(sample, guide.color) <= 22 || adjacent.some((g) => n >= g.start && n <= g.end && distance(sample, g.color) <= 22)) mask[p] = 0;
        }
      }
    }
  }
  for (const w of words) {
    for (let y = Math.max(0, Math.floor(w.y0) - 1); y < Math.min(height, Math.ceil(w.y1) + 1); y++) {
      for (let x = Math.max(0, Math.floor(w.x0) - 1); x < Math.min(width, Math.ceil(w.x1) + 1); x++) {
        const p = y * width + x;
        if (mask[p] === 1) mask[p] = 0;
      }
    }
  }
  const components = [];
  for (let p = 0; p < mask.length; p++) {
    if (!mask[p]) continue;
    const x = p % width;
    const y = Math.floor(p / width);
    const pixels = [p];
    const component = { x0: x, x1: x, y0: y, y1: y, pixels };
    const mode = mask[p];
    mask[p] = 0;
    for (const q of pixels) {
      const x2 = q % width;
      const y2 = Math.floor(q / width);
      component.x0 = Math.min(component.x0, x2);
      component.x1 = Math.max(component.x1, x2);
      component.y0 = Math.min(component.y0, y2);
      component.y1 = Math.max(component.y1, y2);
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        const next = q + dy * width + dx;
        if (x2 + dx < 0 || x2 + dx >= width || mask[next] !== mode) continue;
        if (Math.max(
          Math.abs(rgb[3 * q] - rgb[3 * next]),
          Math.abs(rgb[3 * q + 1] - rgb[3 * next + 1]),
          Math.abs(rgb[3 * q + 2] - rgb[3 * next + 2])
        ) > (mode === 1 ? 115 : 65)) continue;
        mask[next] = 0;
        pixels.push(next);
      }
    }
    if (pixels.length >= 10) components.push(component);
  }
  return { components, xGuides, yGuides };
}
function componentBounds(components) {
  return {
    x0: Math.min(...components.map((c) => c.x0)),
    x1: Math.max(...components.map((c) => c.x1)),
    y0: Math.min(...components.map((c) => c.y0)),
    y1: Math.max(...components.map((c) => c.y1))
  };
}
function isBar(c, raster) {
  const w = c.x1 - c.x0 + 1;
  const h = c.y1 - c.y0 + 1;
  if (w < Math.max(4, raster.width * 0.012) || h < Math.max(4, raster.height * 0.014)) return false;
  if (c.pixels.length >= w * h * 0.76) return true;
  const edges = [/* @__PURE__ */ new Set(), /* @__PURE__ */ new Set(), /* @__PURE__ */ new Set(), /* @__PURE__ */ new Set()];
  for (const p of c.pixels) {
    const x = p % raster.width;
    const y = Math.floor(p / raster.width);
    if (x <= c.x0 + 2) edges[0].add(y);
    if (x >= c.x1 - 2) edges[1].add(y);
    if (y <= c.y0 + 2) edges[2].add(x);
    if (y >= c.y1 - 2) edges[3].add(x);
  }
  return edges.every((edge, i) => edge.size >= (i < 2 ? h : w) * 0.78);
}
function barOrigin(bars, horizontal) {
  const ends = bars.map((c) => horizontal ? [c.x0 - 0.5, c.x1 + 0.5] : [c.y0 - 0.5, c.y1 + 0.5]);
  const span = Math.max(...ends.flat()) - Math.min(...ends.flat());
  const slack = Math.max(1.5, span * 6e-3);
  const best = ends[0].flatMap((p) => {
    const hits = ends.map((e) => Math.abs(e[0] - p) < Math.abs(e[1] - p) ? e[0] : e[1]);
    if (hits.some((q) => Math.abs(q - p) > slack)) return [];
    return [median(hits)];
  });
  return best.length === 1 ? best[0] : null;
}

// src/core/layout.ts
function unevenCategories(categories) {
  const gaps = categories.slice(1).map((c, i) => c.pixel - categories[i].pixel);
  const pitch = median(gaps);
  return gaps.some((gap, i) => Math.abs(gap - pitch) > Math.max(2, (categories[i].uncertainty ?? 0.5) + (categories[i + 1].uncertainty ?? 0.5)));
}
function refused(reason) {
  return { status: "refused", reason };
}
function bottomBand(words, bounds) {
  const possible = words.filter((w) => w.text.trim() && outside(w, bounds, "bottom") && wordCenter(w, true) >= bounds.x0 - (w.x1 - w.x0) && wordCenter(w, true) <= bounds.x1 + (w.x1 - w.x0));
  const bands = possible.map((w) => {
    const height = w.y1 - w.y0;
    return possible.filter((v) => Math.abs(wordCenter(w, false) - wordCenter(v, false)) <= Math.max(height, v.y1 - v.y0) * 0.46);
  });
  return bands.filter((band) => band.length >= 2).sort((a, b) => a[0].y0 - b[0].y0)[0] ?? [];
}
function barCategories(bars, horizontal, words, bounds) {
  const centers = bars.map((b) => wordCenter(b, !horizontal)).sort((a, b) => a - b);
  const pitches = centers.slice(1).map((p, i) => p - centers[i]);
  const pitch = median(pitches);
  const uneven = pitches.some((p) => p <= pitch * 0.41 || p >= pitch * 1.7);
  const band = horizontal ? words.filter((w) => w.text.trim() && outside(w, bounds, "left")) : bottomBand(words, bounds);
  const maxGap = horizontal ? pitch * 0.61 : Infinity;
  if (!band.length) return null;
  const slots = centers.map((pixel) => ({ pixel, words: [] }));
  if (!uneven && band.some((w) => {
    const p = wordCenter(w, !horizontal);
    return [centers[0] - pitch, centers.at(-1) + pitch].some((edge) => Math.abs(edge - p) < pitch * 0.17) && (horizontal ? centers.some((center) => band.some((v) => Math.abs(wordCenter(v, false) - center) < pitch * 0.19 && Math.abs(v.x1 - w.x1) < Math.max(4, (w.y1 - w.y0) * 0.58))) : w.x1 - w.x0 < pitch * 0.8);
  })) return null;
  for (const w of band) {
    const p = wordCenter(w, !horizontal);
    const slot = slots.reduce((best, candidate) => Math.abs(candidate.pixel - p) < Math.abs(best.pixel - p) ? candidate : best);
    const index = slots.indexOf(slot);
    const space = Math.min(pitches[index - 1] ?? Infinity, pitches[index] ?? Infinity);
    if (Math.abs(slot.pixel - p) <= Math.min(space * 0.46, pitch * (horizontal ? 0.27 : 0.48))) slot.words.push(w);
  }
  const labelled = slots.filter((s) => s.words.length).length;
  if (labelled < (uneven ? slots.length : Math.max(2, Math.ceil(slots.length * 0.65)))) return null;
  return slots.map(({ pixel, words: words2 }) => {
    if (!words2.length) return { pixel, label: null };
    const parts = words2.sort((a, b) => a.x0 - b.x0);
    const split = parts.findIndex((w, i) => i > 0 && w.x0 - parts[i - 1].x1 > Math.min(maxGap, (w.y1 - w.y0) * 1.15));
    const box = unionWords(split < 0 ? parts : parts.slice(0, split));
    return Math.abs(wordCenter(box, !horizontal) - pixel) <= pitch * 0.28 ? { pixel, label: box.text } : { pixel, label: null };
  });
}
function lineCategories(raster, words, bounds, guides2, axis) {
  const band = bottomBand(words, bounds).sort((a, b) => a.x0 - b.x0);
  const grouped = [];
  for (const word of band) {
    const prev = grouped.at(-1);
    if (prev && word.x0 - prev.at(-1).x1 < (word.y1 - word.y0) * 0.9) prev.push(word);
    else grouped.push([word]);
  }
  const labels = grouped.map((group) => unionWords(group));
  const positions = labels.map((word) => wordCenter(word, true));
  if (positions.length < 2) return null;
  const span = bounds.x1 - bounds.x0;
  const edge = Math.max(5, span * 0.025);
  const near = positions.filter((p) => p >= bounds.x0 - edge && p <= bounds.x1 + edge);
  if (near.length !== positions.length) return null;
  let samples = [];
  let error = Infinity;
  for (let count = Math.max(2, near.length); count <= Math.min(35, Math.floor(near.length * 1.65)); count++) {
    const pitch2 = span / (count - 1);
    const indices = near.map((p) => Math.round((p - bounds.x0) / pitch2));
    if (indices.some((i) => i < 0 || i >= count) || new Set(indices).size !== near.length) continue;
    const offsets = near.map((p, i) => p - indices[i] * pitch2);
    const center = median(offsets);
    const deviations = offsets.map((p) => Math.abs(p - center));
    const score = median(deviations) + Math.max(...deviations) * 0.4 + (count - near.length) * 0.55;
    if (Math.max(...deviations) > Math.min(edge, pitch2 * 0.19) || score >= error) continue;
    const mx = indices.reduce((s, n) => s + n, 0) / indices.length;
    const my = near.reduce((s, n) => s + n, 0) / near.length;
    const fittedPitch = near.reduce((s, p, i) => s + (p - my) * (indices[i] - mx), 0) / indices.reduce((s, n) => s + (n - mx) ** 2, 0);
    const start = my - fittedPitch * mx;
    if (Math.abs(start - bounds.x0) > edge || Math.abs(start + fittedPitch * (count - 1) - bounds.x1) > edge) continue;
    samples = Array.from({ length: count }, (_, i) => start + fittedPitch * i);
    error = score;
  }
  if (!samples.length) {
    if (labels.length < 3 || !unevenCategories(positions.map((pixel) => ({ pixel, label: null })))) return null;
    const background = luminance(backgroundColor(raster));
    const registered = labels.map((label, i) => {
      const p = positions[i];
      const near2 = Math.min(4, (label.x1 - label.x0) * 0.24);
      const hits = [];
      for (let x = Math.ceil(p - near2); x <= Math.floor(p + near2); x++) {
        let depth = 0;
        for (let y = Math.round(axis) + 1; y < Math.min(label.y0, axis + 8); y++) {
          if (Math.abs(luminance(colorAt(raster, x, y)) - background) < 48) break;
          depth++;
        }
        if (depth >= 2) hits.push(x);
      }
      return hits.length && hits.at(-1) - hits[0] <= 3 ? { pixel: median(hits), label: label.text, uncertainty: 0.5 } : null;
    });
    return registered.every((c) => c !== null) ? registered : null;
  }
  const pitch = (samples.at(-1) - samples[0]) / (samples.length - 1);
  return samples.map((sample) => {
    const i = positions.findIndex((p) => Math.abs(p - sample) <= pitch * 0.19);
    const actual = positions[i];
    const close = guides2.filter((g) => Math.abs(g.pixel - sample) <= Math.min(4, pitch * 0.11));
    const position2 = close.length === 1 ? close[0].pixel : sample;
    return {
      pixel: position2,
      label: i < 0 ? null : labels[i].text,
      uncertainty: close.length === 1 ? 0.5 : Math.max(0.7, i < 0 ? 0 : Math.abs(position2 - actual) * 0.5)
    };
  });
}
function significant(c, raster) {
  return c.x1 - c.x0 >= 3 && c.y1 - c.y0 >= 3 && c.pixels.length >= Math.max(18, raster.width * raster.height * 14e-5) && (c.x1 - c.x0 >= raster.width * 0.043 || c.y1 - c.y0 >= raster.height * 0.048);
}
function withinFringe(c, bar) {
  return c.x0 >= bar.x0 - 2 && c.x1 <= bar.x1 + 2 && c.y0 >= bar.y0 - 2 && c.y1 <= bar.y1 + 2 && (c.x0 <= bar.x0 + 2 || c.x1 >= bar.x1 - 2 || c.y0 <= bar.y0 + 2 || c.y1 >= bar.y1 - 2) && c.pixels.length < bar.pixels.length * 0.32;
}
function touchesBarEnd(component, bar, horizontal) {
  const across = horizontal ? ["y0", "y1"] : ["x0", "x1"];
  const along = horizontal ? ["x0", "x1"] : ["y0", "y1"];
  const barWidth = bar[across[1]] - bar[across[0]] + 1;
  const overlap = Math.min(component[across[1]], bar[across[1]]) - Math.max(component[across[0]], bar[across[0]]) + 1;
  if (overlap < barWidth * 0.55 || component.pixels.length < overlap * 1.7) return false;
  const [start, end] = along;
  return component[end] >= bar[start] - 2 && component[end] <= bar[start] + 2 && component[start] < bar[start] - 2 || component[start] >= bar[end] - 2 && component[start] <= bar[end] + 2 && component[end] > bar[end] + 2;
}
function barEdgeInk(component, bars, raster, horizontal, origin) {
  const atOrigin = Math.max(4, (horizontal ? raster.width : raster.height) * 0.012);
  return component.pixels.every((p) => {
    const x = p % raster.width;
    const y = Math.floor(p / raster.width);
    if (Math.abs((horizontal ? x : y) - origin) <= atOrigin) return true;
    return bars.some((b) => x >= b.x0 - 2 && x <= b.x1 + 2 && y >= b.y0 - 2 && y <= b.y1 + 2 && Math.min(x - b.x0, b.x1 - x, y - b.y0, b.y1 - y) <= 2);
  });
}
function barsIn(drawing, raster) {
  const candidates = drawing.components.filter((c) => significant(c, raster) && isBar(c, raster));
  return candidates.filter((c) => !candidates.some((other) => c !== other && withinFringe(c, other)));
}
function inferLayout(raster, input, frame) {
  const words = validWords(raster, input);
  const textMasks = words.map(({ x0, x1, y0: y02, y1: y12 }) => ({ x0, x1, y0: y02, y1: y12 }));
  const drawing = geometry(raster, textMasks);
  function guides2(horizontal) {
    const detected = horizontal ? drawing.xGuides : drawing.yGuides;
    const ticks = frame?.ticks[horizontal ? "bottom" : "left"] ?? [];
    if (ticks.length < 3) return detected;
    return [
      ...ticks.map((pixel) => ({ pixel, registered: true })),
      ...detected.filter((g) => !ticks.some((t) => Math.abs(t - g.pixel) <= 2.5))
    ];
  }
  const bars = barsIn(drawing, raster);
  const other = drawing.components.filter((c) => significant(c, raster) && !bars.includes(c) && !bars.some((b) => withinFringe(c, b)) && !drawing.xGuides.some((g) => c.x1 - c.x0 < raster.width * 0.026 && c.x0 <= g.pixel + 2 && c.x1 >= g.pixel - 2 && (c.x1 - c.x0) / (c.y1 - c.y0) < 0.08));
  if (bars.length >= 2) {
    const bounds2 = componentBounds(bars);
    const orientations = [true, false].filter((horizontal) => barOrigin(bars, horizontal) !== null);
    if (!orientations.length) return refused("stacked-or-multiple-series");
    const layouts = orientations.map((horizontal) => {
      const cleaned = separateLeftTicks(raster, words, bounds2, drawing);
      const scale2 = findScale(raster, cleaned, bounds2, horizontal, guides2(horizontal));
      const origin = barOrigin(bars, horizontal);
      const longOther = other.some((c) => (c.x1 - c.x0 >= raster.width * 0.18 || c.y1 - c.y0 >= raster.height * 0.22) && !barEdgeInk(c, bars, raster, horizontal, origin));
      const touching = drawing.components.some((c) => !bars.includes(c) && bars.some((bar) => touchesBarEnd(c, bar, horizontal)) && !barEdgeInk(c, bars, raster, horizontal, origin));
      if (longOther || touching) return { scale: "stacked-or-multiple-series", categories: null, axes: null };
      const categories2 = barCategories(bars, horizontal, cleaned, bounds2);
      if (typeof scale2 === "string" || !categories2) return { scale: scale2, categories: categories2, axes: null };
      const [min, max] = scale2.range;
      const plot = horizontal ? { ...bounds2, x0: min, x1: max } : { ...bounds2, y0: min, y1: max };
      const axes = {
        status: "ok",
        kind: horizontal ? "hbar" : "vbar",
        plot,
        value: scale2.value,
        categories: categories2,
        baseline: origin,
        textMasks,
        unevenCategories: unevenCategories(categories2)
      };
      return { scale: scale2, categories: categories2, axes };
    });
    const valid = layouts.flatMap((l) => l.axes ? [l.axes] : []);
    if (valid.length === 1) return { axes: valid[0], ink: { width: raster.width, height: raster.height, components: bars } };
    if (valid.length > 1) return refused("unsupported-mark-layout");
    const diagnostics = layouts.find((l) => l.categories) ?? layouts[0];
    return refused(typeof diagnostics.scale === "string" ? diagnostics.scale : "category-count-mismatch");
  }
  const traces = other.filter((c) => c.x1 - c.x0 >= raster.width * 0.34);
  if (traces.length !== 1 || bars.length) {
    return refused(traces.length > 1 || bars.length ? "stacked-or-multiple-series" : "unsupported-mark-layout");
  }
  const line = traces[0];
  if (line.x0 === 0 || line.x1 === raster.width - 1 || line.y0 === 0 || line.y1 === raster.height - 1) {
    return refused("clipped-mark");
  }
  const bounds = componentBounds([line]);
  const density = line.pixels.length / ((line.x1 - line.x0 + 1) * (line.y1 - line.y0 + 1));
  if (density >= 0.38 && line.y1 - line.y0 > 8) return refused("unsupported-mark-layout");
  if (other.some((c) => c !== line && c.x0 < line.x1 && c.x1 > line.x0 && c.y0 <= line.y1 + 3 && c.y1 >= line.y0 - 3)) return refused("stacked-or-multiple-series");
  const scale = findScale(raster, separateLeftTicks(raster, words, bounds, drawing), bounds, false, guides2(false));
  if (typeof scale === "string") return refused(scale);
  const [y0, y1] = scale.range;
  const categories = lineCategories(raster, words, bounds, drawing.xGuides, y1);
  if (!categories) return refused("no-category-ticks");
  return {
    axes: {
      status: "ok",
      kind: "line",
      plot: { ...bounds, y0, y1 },
      value: scale.value,
      categories,
      baseline: null,
      textMasks,
      unevenCategories: unevenCategories(categories)
    },
    ink: { width: raster.width, height: raster.height, components: [line] }
  };
}

// src/core/category-text.ts
function glyphs(raster, box, background) {
  const columns = [];
  for (let x = Math.max(0, Math.floor(box.x0)); x < Math.min(raster.width, Math.ceil(box.x1)); x++) {
    const ys = [];
    for (let y = Math.max(0, Math.floor(box.y0)); y < Math.min(raster.height, Math.ceil(box.y1)); y++) {
      if (Math.abs(luminance(colorAt(raster, x, y)) - background) >= 75) ys.push(y);
    }
    columns.push(ys);
  }
  const result = [];
  for (let i = 0; i < columns.length; i++) {
    if (!columns[i].length) continue;
    const start = i;
    while (i + 1 < columns.length && columns[i + 1].length) i++;
    const group = columns.slice(start, i + 1);
    const y0 = Math.min(...group.flat());
    const y1 = Math.max(...group.flat());
    const rows = Array.from({ length: y1 - y0 + 1 }, (_, y) => group.flatMap((col, x) => col.includes(y + y0) ? [x] : []));
    result.push({ width: group.length, rows });
  }
  return result;
}
function upright({ width, rows }) {
  return rows.length >= 5 && width <= Math.max(2, rows.length * 0.26) && rows.every((row) => row.length > 0);
}
function chevron({ width, rows }) {
  if (rows.length < 6 || width < rows.length * 0.45 || width > rows.length * 1.25) return false;
  const span = (row) => row.length ? row.at(-1) - row[0] + 1 : 0;
  const middle = Math.round(rows.length * 0.35);
  const lower = Math.round(rows.length * 0.72);
  const nearTop = median(rows.slice(0, middle).map(span));
  const nearBottom = median(rows.slice(lower).map(span));
  return nearTop >= width * 0.72 && nearBottom <= nearTop * 0.57 && span(rows[middle]) > span(rows[lower]) && rows.slice(0, middle).some((row) => span(row) > row.length + 1);
}
function addCategoryReadings(raster, words, axes) {
  const labels = axes.categories.map((c) => labelKey(c.label ?? ""));
  const letters = labels.filter((s) => /^[a-z]$/.test(s)).length;
  const numbers = labels.filter((s) => /^\d+$/.test(s)).length;
  const roman = new Set(labels.filter((s) => /^(?:iv|vi{0,3}|ix|xi{0,3})$/.test(s))).size >= 2;
  const horizontal = axes.kind === "hbar";
  const side = horizontal ? "left" : "bottom";
  const band = words.filter((w) => outside(w, axes.plot, side));
  const sources = axes.categories.map((c, i) => band.find((w) => labelKey(w.text) === labels[i] && Math.abs(wordCenter(w, !horizontal) - c.pixel) <= Math.max(4, (w.y1 - w.y0) * 0.8)));
  const known = sources.filter((source) => source !== void 0);
  const background = luminance(backgroundColor(raster));
  for (const [i, category] of axes.categories.entries()) {
    const source = sources[i];
    const key = labels[i];
    const alternatives = [...source?.alternatives ?? []];
    if (source?.numericText && numbers >= Math.max(3, labels.length * 0.65) && !/^\d+$/.test(key) && /^\d+$/.test(source.numericText) && (source.numericConfidence ?? 0) >= Math.max(88, source.conf + 5)) {
      alternatives.push(source.numericText);
    }
    const singleLetter = letters >= 2 && /^(?:\||([a-z])\1)$/.test(key);
    if (source && /^\S{1,6}$/.test(key) && (roman || singleLetter)) {
      const shapes = glyphs(raster, source, background);
      if (roman) {
        const reading = shapes.map((g) => upright(g) ? "I" : chevron(g) ? "V" : "?").join("");
        if (/^(?:I{1,3}|IV|VI{0,3})$/.test(reading)) alternatives.push(reading);
      }
      if (singleLetter && shapes.length === 1) {
        if (/^([a-z])\1$/.test(key) && shapes[0].width >= shapes[0].rows.length * 0.43 && shapes[0].width <= shapes[0].rows.length * 0.92) alternatives.push(key[0]);
        if (key === "|" && upright(shapes[0])) alternatives.push("I");
      }
    }
    if (roman && !horizontal && !category.label && known.length >= 3) {
      const y0 = median(known.map((w) => w.y0));
      const y1 = median(known.map((w) => w.y1));
      const pad = Math.max(3, (y1 - y0) * 0.53);
      const shapes = glyphs(raster, { x0: category.pixel - pad, x1: category.pixel + pad, y0, y1 }, background);
      if (shapes.length === 1 && upright(shapes[0]) && shapes[0].rows.length >= (y1 - y0) * 0.8) {
        alternatives.push("I");
      }
    }
    const distinct = [...new Set(alternatives.filter((label) => labelKey(label) && labelKey(label) !== key))];
    if (distinct.length) category.labelAlternatives = distinct;
  }
}

// src/core/axes.ts
function alongX(side) {
  return side === "top" || side === "bottom";
}
function sideWords(raster, frame, words, side) {
  const { plot } = frame;
  const horizontal = alongX(side);
  const extent = horizontal ? raster.height : raster.width;
  return words.filter((w) => {
    if (!w.text.trim() || !Number.isFinite(w.conf) || w.conf < 0 || ![w.x0, w.x1, w.y0, w.y1].every(Number.isFinite) || w.x0 < 0 || w.y0 < 0 || w.x1 > raster.width || w.y1 > raster.height || w.x1 <= w.x0 || w.y1 <= w.y0) return false;
    const position2 = horizontal ? (w.x0 + w.x1) / 2 : (w.y0 + w.y1) / 2;
    const start = horizontal ? plot.x0 : plot.y0;
    const end = horizontal ? plot.x1 : plot.y1;
    if (position2 < start - 3 || position2 > end + 3) return false;
    const gap = side === "left" ? plot.x0 - w.x1 : side === "right" ? w.x0 - plot.x1 : side === "top" ? plot.y0 - w.y1 : w.y0 - plot.y1;
    return gap >= 1 && gap <= extent * 0.075;
  });
}
function positionedLabels(raster, frame, words, side, category = false) {
  let candidates = sideWords(raster, frame, words, side);
  const horizontal = alongX(side);
  const center = (w) => horizontal ? (w.x0 + w.x1) / 2 : (w.y0 + w.y1) / 2;
  if (horizontal && candidates.length) {
    const gap = (w) => side === "bottom" ? w.y0 - frame.plot.y1 : frame.plot.y0 - w.y1;
    const near = Math.min(...candidates.map(gap));
    const height = median(candidates.map((w) => w.y1 - w.y0));
    candidates = candidates.filter((w) => gap(w) <= near + Math.max(3, height * 0.63));
  }
  const ticks = frame.ticks[side];
  if (!ticks.length) {
    return candidates.map((w) => ({ pixel: center(w), text: w.text.trim() })).sort((a, b) => a.pixel - b.pixel);
  }
  if (category && ticks.length >= 4) {
    const start = horizontal ? frame.plot.x0 : frame.plot.y0;
    const end = horizontal ? frame.plot.x1 : frame.plot.y1;
    const pitch = (ticks.at(-1) - ticks[0]) / (ticks.length - 1);
    const edgeTolerance = Math.max(3, (end - start) * 4e-3);
    if (Math.abs(ticks[0] - start) <= edgeTolerance && Math.abs(ticks.at(-1) - end) <= edgeTolerance && ticks.every((p, i) => i === 0 || Math.abs(p - ticks[i - 1] - pitch) <= edgeTolerance)) {
      const groups2 = ticks.slice(1).map(() => []);
      for (const word of candidates) {
        const i = Math.floor((center(word) - ticks[0]) / pitch);
        if (groups2[i] && Math.abs(center(word) - (ticks[i] + ticks[i + 1]) / 2) <= pitch * 0.36) {
          groups2[i].push(word);
        }
      }
      if (groups2.every((group) => group.length) && groups2.flat().length === candidates.length) {
        return groups2.map((group, i) => ({
          pixel: (ticks[i] + ticks[i + 1]) / 2,
          text: group.sort((a, b) => a.x0 - b.x0).map((word) => word.text.trim()).join(" ")
        }));
      }
    }
  }
  const groups = ticks.map(() => []);
  for (const w of candidates) {
    const position2 = center(w);
    let closest = 0;
    for (let i = 1; i < ticks.length; i++) {
      if (Math.abs(ticks[i] - position2) < Math.abs(ticks[closest] - position2)) closest = i;
    }
    const gap = Math.min(
      ticks[closest] - (ticks[closest - 1] ?? -Infinity),
      (ticks[closest + 1] ?? Infinity) - ticks[closest]
    );
    const maxDrift = (horizontal ? raster.width : raster.height) * (horizontal ? 0.04 : 0.023);
    if (Math.abs(ticks[closest] - position2) <= Math.min(gap * 0.48, maxDrift)) groups[closest].push(w);
  }
  return ticks.map((pixel, i) => ({
    pixel,
    text: groups[i].sort((a, b) => a.x0 - b.x0).map((w) => w.text.trim()).join(" ") || null
  }));
}
function fit(labels, span, registered) {
  const parsed = labels.map((l) => l.text === null ? null : parseTick(l.text));
  const ticks = labels.flatMap(({ pixel, text }, i) => text !== null && parsed[i] ? [{ pixel, value: parsed[i].value, text }] : []);
  if (ticks.length < 3) return refuse("insufficient-value-ticks");
  if (parsed.some((t) => t === null) || new Set(parsed.map((t) => t?.percent)).size !== 1 || new Set(ticks.map((t) => t.value)).size !== ticks.length) return refuse("nonlinear-value-axis");
  const { a, b } = regression(ticks);
  if (!Number.isFinite(a) || a === 0 || ticks.at(-1).pixel - ticks[0].pixel < span * 0.24) {
    return refuse("nonlinear-value-axis");
  }
  const residual = Math.max(...ticks.map((t) => Math.abs((t.value - b) / a - t.pixel)));
  const limit = registered ? Math.max(0.85, span * 18e-4) : Math.max(1.6, span * 4e-3);
  if (residual > limit) return refuse("nonlinear-value-axis");
  const uncertainty = residual + (registered ? 0.45 : 0.95);
  if (uncertainty > span * MATCH_FRACTION) return refuse("uncertain-calibration");
  return { a, b, ticks, uncertainty, percent: parsed[0]?.percent };
}
function barBaseline(rectangles, frame, horizontal) {
  const pairs = rectangles.map((c) => horizontal ? [c.x0 - 0.5, c.x1 + 0.5] : [c.y0 - 0.5, c.y1 + 0.5]);
  const candidates = pairs.flat();
  const span = horizontal ? frame.plot.x1 - frame.plot.x0 : frame.plot.y1 - frame.plot.y0;
  const allowance = Math.max(2, span * 5e-3);
  const ranked = candidates.map((pixel) => ({
    pixel,
    errors: pairs.map((pair) => Math.min(...pair.map((p) => Math.abs(p - pixel))))
  })).filter((c) => c.errors.every((e) => e <= allowance)).sort((a, b) => a.errors.reduce((s, e) => s + e, 0) - b.errors.reduce((s, e) => s + e, 0));
  if (!ranked.length) return null;
  const origin = ranked[0].pixel;
  if (ranked.some((c) => Math.abs(c.pixel - origin) > allowance)) {
    const edge = horizontal ? frame.plot.x0 : frame.plot.y1;
    const anchored = ranked.find((c) => Math.abs(c.pixel - edge) <= allowance);
    return anchored?.pixel ?? null;
  }
  return origin;
}
function barsAtCategories(rectangles, categories, frame, horizontal) {
  const plotSpan = horizontal ? frame.plot.y1 - frame.plot.y0 : frame.plot.x1 - frame.plot.x0;
  const used = /* @__PURE__ */ new Set();
  for (const c of rectangles) {
    const p = horizontal ? (c.y0 + c.y1) / 2 : (c.x0 + c.x1) / 2;
    const errors = categories.map((t) => Math.abs(p - t.pixel));
    const index = errors.indexOf(Math.min(...errors));
    if (index < 0 || errors[index] > Math.max(1.6, plotSpan * 0.011) || used.has(index)) return false;
    used.add(index);
  }
  return true;
}
function refuse(reason) {
  return { status: "refused", reason };
}
function croppedCategories(raster, words, axes) {
  return words.some((w) => axes.kind === "hbar" ? w.x0 === 0 && w.x1 <= axes.plot.x0 && w.y0 >= axes.plot.y0 && w.y1 <= axes.plot.y1 : w.y1 === raster.height && w.y0 >= axes.plot.y1 && w.x0 >= axes.plot.x0 && w.x1 <= axes.plot.x1);
}
function analyzeRaster(raster, words) {
  if (!validRaster(raster)) return refuse("no-plot-frame");
  const valid = validWords(raster, words);
  if (!valid.length) return refuse("no-readable-text");
  if (valid.some((w) => /\b(?:log(?:arithmic)?[ -]+(?:scale|axis))\b/i.test(w.text))) return refuse("logarithmic-axis");
  const frame = findFrame(raster);
  let registered;
  if (frame && frame.ticks.left.length >= 2 && frame.ticks.bottom.length >= 2) {
    const ink = plotInk(raster, frame);
    const refined = valid.some((w) => w.registered) ? valid.filter((w) => w.registered) : valid;
    const axes = analyzeAxes(raster, refined, frame, ink);
    if (axes.status === "ok" && croppedCategories(raster, valid, axes)) return refuse("no-category-ticks");
    if (axes.status === "ok" && axes.categories.every((c) => c.label !== null)) {
      addCategoryReadings(raster, valid, axes);
      return { axes, ink };
    }
    if (axes.status === "refused") {
      if (axes.reason === "multiple-value-axes" || axes.reason === "clipped-mark") return axes;
      registered = axes;
    }
  }
  const layout = inferLayout(raster, valid, frame);
  if ("axes" in layout) {
    if (croppedCategories(raster, valid, layout.axes)) return refuse("no-category-ticks");
    addCategoryReadings(raster, valid, layout.axes);
    return layout;
  }
  if (registered && (layout.reason === "unsupported-mark-layout" || layout.reason === "stacked-or-multiple-series")) {
    return registered;
  }
  return layout;
}
function analyzeAxes(raster, words, frame, ink) {
  const { plot } = frame;
  if (words.some((w) => /\b(?:log(?:arithmic)?[ -]+(?:scale|axis))\b/i.test(w.text))) {
    return refuse("logarithmic-axis");
  }
  for (const side2 of ["right", "top"]) {
    const secondary = positionedLabels(raster, frame, words, side2);
    if (frame.ticks[side2].length >= 2 && secondary.filter((l) => l.text && parseTick(l.text)).length >= 2) {
      return refuse("multiple-value-axes");
    }
  }
  const verticalCategories = positionedLabels(raster, frame, words, "bottom", true).map((l) => ({ pixel: l.pixel, label: l.text }));
  const horizontalCategories = positionedLabels(raster, frame, words, "left", true).map((l) => ({ pixel: l.pixel, label: l.text }));
  const rectangles = ink.components.filter((c) => rectangular(c, plot));
  const largeOther = ink.components.filter((c) => substantial(c, plot) && !rectangles.includes(c) && !rectangles.some((rectangle) => barFringe(c, rectangle, raster, frame)));
  let kind;
  let baseline = null;
  if (rectangles.length) {
    if (largeOther.length) return refuse("stacked-or-multiple-series");
    const x = barBaseline(rectangles, frame, true);
    const y = barBaseline(rectangles, frame, false);
    const isH2 = x !== null && barsAtCategories(rectangles, horizontalCategories, frame, true);
    const isV = y !== null && barsAtCategories(rectangles, verticalCategories, frame, false);
    if (isH2 === isV) return refuse("stacked-or-multiple-series");
    kind = isH2 ? "hbar" : "vbar";
    baseline = isH2 ? x : y;
  } else {
    if (largeOther.length !== 1) return refuse(largeOther.length ? "stacked-or-multiple-series" : "unsupported-mark-layout");
    const line = largeOther[0];
    if (line.x1 - line.x0 < (plot.x1 - plot.x0) * 0.35) return refuse("unsupported-mark-layout");
    if (plot.x0 === 0 && line.x0 <= 1 || plot.x1 === raster.width - 1 && line.x1 >= raster.width - 2 || plot.y0 === 0 && line.y0 <= 1 || plot.y1 === raster.height - 1 && line.y1 >= raster.height - 2) {
      return refuse("clipped-mark");
    }
    kind = "line";
  }
  const isH = kind === "hbar";
  const side = isH ? "bottom" : "left";
  const span = isH ? plot.x1 - plot.x0 : plot.y1 - plot.y0;
  const value = fit(positionedLabels(raster, frame, words, side), span, frame.ticks[side].length >= 3);
  if ("status" in value) return value;
  const categories = isH ? horizontalCategories : verticalCategories;
  if (!categories.some((c) => c.label !== null)) return refuse("no-category-ticks");
  return { status: "ok", plot, kind, value, categories, baseline, unevenCategories: unevenCategories(categories) };
}

// src/core/measure.ts
function barEnd(component, width, horizontal, baseline) {
  const crossMin = horizontal ? component.y0 : component.x0;
  const crossMax = horizontal ? component.y1 : component.x1;
  const alongMin = horizontal ? component.x0 : component.y0;
  const alongMax = horizontal ? component.x1 : component.y1;
  const nearMin = Math.abs(alongMin - baseline) < Math.abs(alongMax - baseline);
  const middle = (crossMin + crossMax) / 2;
  const radius = Math.max(1, (crossMax - crossMin) * 0.23);
  const ends = /* @__PURE__ */ new Map();
  for (const p of component.pixels) {
    const x = p % width;
    const y = Math.floor(p / width);
    const cross = horizontal ? y : x;
    if (Math.abs(cross - middle) > radius) continue;
    const along = horizontal ? x : y;
    const previous = ends.get(cross) ?? along;
    ends.set(cross, nearMin ? Math.max(previous, along) : Math.min(previous, along));
  }
  return ends.size ? median([...ends.values()]) + (nearMin ? 0.5 : -0.5) : null;
}
function linePositions(line, width, plotHeight) {
  const columns = /* @__PURE__ */ new Map();
  for (const p of line.pixels) {
    const x = p % width;
    const y = Math.floor(p / width);
    const ys = columns.get(x) ?? [];
    ys.push(y);
    columns.set(x, ys);
  }
  const heights = /* @__PURE__ */ new Map();
  const gaps = /* @__PURE__ */ new Map();
  for (const [x, ys] of columns) {
    ys.sort((a, b) => a - b);
    const breaks = ys.flatMap((y, i) => i > 0 && y - ys[i - 1] > 2 ? [i] : []);
    if (breaks.length === 1) gaps.set(x, [ys[breaks[0] - 1] + 1, ys[breaks[0]] - 1]);
    heights.set(x, breaks.length ? null : (ys[0] + ys[ys.length - 1]) / 2);
  }
  const limit = Math.max(4, Math.round(plotHeight * 0.021));
  for (const x of [...gaps.keys()].sort((a, b) => a - b)) {
    if (gaps.has(x - 1)) continue;
    const opening = [];
    let end = x;
    for (let gap = gaps.get(end); gap; gap = gaps.get(++end)) opening.push(gap);
    const left = heights.get(x - 1);
    const right = heights.get(end);
    if (typeof left !== "number" || typeof right !== "number" || opening.length > limit) continue;
    if (opening.length === 1) {
      const close = (left + right) / 2;
      const [lo, hi] = opening[0];
      if (Math.abs(left - right) <= 2 && hi - lo < limit && close >= lo - 1 && close <= hi + 1) {
        heights.set(x, close);
      }
      continue;
    }
    const top = Math.min(...opening.map(([lo]) => lo));
    const bottom = Math.max(...opening.map(([, hi]) => hi));
    const height = bottom - top + 1;
    if (height > limit || height < opening.length * 0.6 || height > opening.length * 1.5 || left < top - 1 || left > bottom + 1 || right < top - 1 || right > bottom + 1 || !opening.every(([lo, hi], i) => i === 0 || lo <= opening[i - 1][1] && hi >= opening[i - 1][0])) continue;
    for (let column = x; column < end; column++) heights.set(column, (top + bottom) / 2);
  }
  return heights;
}
function measureInk(axes, ink) {
  const horizontal = axes.kind === "hbar";
  const bar = axes.kind !== "line";
  const span = horizontal ? axes.plot.y1 - axes.plot.y0 : axes.plot.x1 - axes.plot.x0;
  const relevant = axes.textMasks ? ink.components : bar ? ink.components.filter((c) => rectangular(c, axes.plot)) : ink.components.filter((c) => substantial(c, axes.plot));
  const heights = !bar && relevant.length === 1 ? linePositions(relevant[0], ink.width, axes.plot.y1 - axes.plot.y0) : null;
  const frame = ink.frame?.plot;
  const clippedColumns = /* @__PURE__ */ new Set();
  if (heights && frame) for (const p of relevant[0].pixels) {
    const y = Math.floor(p / ink.width);
    if (y === frame.y0 + 1 || y === frame.y1 - 1) clippedColumns.add(p % ink.width);
  }
  return axes.categories.map((category) => {
    let p = null;
    let ambiguous = false;
    let locationError = 0.5;
    if (bar && axes.baseline !== null) {
      const candidates = relevant.filter((c) => {
        const center = horizontal ? (c.y0 + c.y1) / 2 : (c.x0 + c.x1) / 2;
        return Math.abs(category.pixel - center) <= Math.max(1.6, span * 0.011);
      });
      if (candidates.length === 1) {
        const c = candidates[0];
        p = barEnd(c, ink.width, horizontal, axes.baseline);
        if (c.x0 === 0 || c.y0 === 0 || c.x1 === ink.width - 1 || c.y1 === ink.height - 1 || frame && (frame.x0 === 0 && c.x0 === 1 || frame.y0 === 0 && c.y0 === 1 || frame.x1 === ink.width - 1 && c.x1 === ink.width - 2 || frame.y1 === ink.height - 1 && c.y1 === ink.height - 2) || frame && p !== null && (horizontal ? p <= frame.x0 + 0.5 || p >= frame.x1 - 0.5 : p <= frame.y0 + 0.5 || p >= frame.y1 - 0.5)) {
          return { category, point: null, value: null, reason: "clipped-mark" };
        }
      }
      ambiguous = candidates.length > 1;
    } else if (heights) {
      const x = Math.max(axes.plot.x0, Math.min(axes.plot.x1, category.pixel));
      if (clippedColumns.has(Math.floor(x)) || clippedColumns.has(Math.ceil(x))) {
        return { category, point: null, value: null, reason: "clipped-mark" };
      }
      const a = heights.get(Math.floor(x));
      const b = heights.get(Math.ceil(x));
      if (typeof a === "number" && typeof b === "number") {
        p = a + (b - a) * (x - Math.floor(x));
      } else if (typeof a === "number" || typeof b === "number") {
        if (a !== null && b !== null) p = a ?? b ?? null;
      }
      ambiguous = a === null || b === null;
      const before = heights.get(Math.floor(x) - 2);
      const after = heights.get(Math.ceil(x) + 2);
      if (typeof before === "number" && typeof after === "number") {
        const slope = Math.abs(after - before) / (Math.ceil(x) - Math.floor(x) + 4);
        locationError += slope * (category.uncertainty ?? 0);
      }
    }
    if (p === null) return noMark(category, ambiguous);
    const point = horizontal ? { x: p, y: category.pixel } : { x: category.pixel, y: p };
    const uncertainty = Math.hypot(axes.value.uncertainty ?? 0, locationError);
    const valueSpan = horizontal ? axes.plot.x1 - axes.plot.x0 : axes.plot.y1 - axes.plot.y0;
    if (uncertainty > MATCH_FRACTION * valueSpan) {
      return { category, point: null, value: null, reason: "uncertain-mark", uncertainty };
    }
    return { category, point, value: axes.value.a * p + axes.value.b, uncertainty };
  });
}
function noMark(category, ambiguous = false) {
  return { category, point: null, value: null, reason: ambiguous ? "ambiguous-mark" : "mark-not-visible" };
}

// src/core/check.ts
function emptyRow(row, index, reason) {
  return {
    index,
    row,
    status: "unreadable",
    reason,
    measuredLabel: null,
    measuredValue: null,
    claimedPoint: null,
    measuredPoint: null
  };
}
function refused2(claim, reason) {
  return {
    status: "refused",
    reason,
    axes: null,
    missing: [],
    rows: claim.rows.map((row, index) => emptyRow(row, index, reason))
  };
}
function position(row, mark, axes, divisor) {
  row.measuredPoint = mark.point;
  row.measuredValue = mark.value;
  row.measuredLabel = mark.category.label;
  if (!Number.isFinite(row.row.value)) return;
  const projected = (row.row.value / divisor - axes.value.b) / axes.value.a;
  if (!Number.isFinite(projected)) return;
  row.claimedPoint = axes.kind === "hbar" ? { x: projected, y: mark.category.pixel } : { x: mark.category.pixel, y: projected };
}
function prepareCheck(raster, words) {
  const analysis = analyzeRaster(raster, words);
  if (!("axes" in analysis)) return (claim) => refused2(claim, analysis.reason);
  const { axes, ink } = analysis;
  const marks = measureInk(axes, ink);
  if (marks.length && marks.every((mark) => mark.reason === "uncertain-mark")) {
    return (claim) => refused2(claim, "uncertain-marks");
  }
  if (marks.length && marks.every((mark) => mark.reason === "clipped-mark")) {
    return (claim) => refused2(claim, "clipped-mark");
  }
  return (claim) => {
    const ax = structuredClone(axes);
    const ms = structuredClone(marks);
    if (!listedBottomUp(claim, ax, ms)) return compare(claim, ax, ms);
    const result = compare({ ...claim, rows: [...claim.rows].reverse() }, ax, ms);
    result.rows = result.rows.reverse().map((row, index) => ({ ...row, index }));
    return result;
  };
}
function listedBottomUp(claim, axes, marks) {
  if (axes.kind !== "hbar") return false;
  const markLabels = marks.map((m) => labelKey(m.category.label ?? ""));
  const found = claim.rows.map((r) => labelKey(r.label)).filter(Boolean).map((label) => markLabels.indexOf(label)).filter((i) => i >= 0);
  return found.length >= 2 && found.every((place, i) => i === 0 || place < found[i - 1]);
}
function percentDivisor(claim, marks, labels, complete, tolerance) {
  const aligned = complete && labels.every((i, index) => i < 0 || i === index);
  let fractions = 0;
  let percentages = 0;
  let unsupported = 0;
  for (const [i, row] of claim.rows.entries()) {
    const position2 = aligned ? i : complete && labels[i] !== i ? -1 : labels[i];
    const value = marks[position2]?.value;
    if (value == null || !Number.isFinite(row.value)) {
      if (row.value !== 0) unsupported++;
      continue;
    }
    const native = Math.abs(value - row.value) <= tolerance;
    const scaled = Math.abs(value - row.value / 100) <= tolerance;
    if (native && !scaled) fractions++;
    if (scaled && !native) percentages++;
    if (!native && !scaled) unsupported++;
  }
  if (fractions && percentages) return null;
  return percentages >= 2 && unsupported === 0 ? 100 : 1;
}
function compare(claim, axes, marks) {
  const markLabels = marks.map((m) => labelKey(m.category.label ?? ""));
  const claimLabels = claim.rows.map((r) => labelKey(r.label));
  const labels = claimLabels.map((label) => {
    if (!label) return -1;
    const i = markLabels.indexOf(label);
    return i === markLabels.lastIndexOf(label) && claimLabels.indexOf(label) === claimLabels.lastIndexOf(label) ? i : -1;
  });
  const observed = labels.filter((i) => i >= 0);
  const complete = claim.rows.length === marks.length;
  if (complete && observed.length >= 2 && marks.some((m) => m.category.labelAlternatives?.length) && labels.every((i, index) => i < 0 || i === index)) {
    const alternatives = marks.map((m) => m.category.labelAlternatives?.map(labelKey) ?? []);
    for (const [index, key] of claimLabels.entries()) {
      if (labels[index] < 0 && key && !markLabels.includes(key) && claimLabels.indexOf(key) === claimLabels.lastIndexOf(key) && alternatives[index].includes(key) && alternatives.filter((list) => list.includes(key)).length === 1) {
        labels[index] = index;
      }
    }
  }
  const located = labels.filter((i) => i >= 0);
  const ordered = [...located].sort((a, b) => a - b);
  const used = new Set(located);
  const horizontal = axes.kind === "hbar";
  const span = horizontal ? axes.plot.x1 - axes.plot.x0 : axes.plot.y1 - axes.plot.y0;
  const tolerance = MATCH_FRACTION * span;
  const divisor = axes.value.percent ? percentDivisor(claim, marks, labels, complete, tolerance * Math.abs(axes.value.a)) : 1;
  let recognized = 0;
  const rows = claim.rows.map((row, index) => {
    const i = labels[index];
    const key = claimLabels[index];
    if (i < 0) {
      if (key && (markLabels.includes(key) || claimLabels.indexOf(key) !== claimLabels.lastIndexOf(key))) {
        return emptyRow(row, index, "ambiguous-label");
      }
      const next = labels.slice(index + 1).find((n) => n >= 0) ?? marks.length;
      const previous = recognized ? located[recognized - 1] : -1;
      const result2 = emptyRow(row, index, "unknown-label");
      const bounded = next - previous === 2 && (index === 0 || labels[index - 1] >= 0) && (index === labels.length - 1 || labels[index + 1] >= 0);
      const slot = complete ? index : bounded ? previous + 1 : -1;
      if (slot >= 0 && marks[slot].category.label) {
        used.add(slot);
        position(result2, marks[slot], axes, divisor ?? 1);
        result2.status = "label-differs";
        result2.reason = "label-at-different-position";
      }
      return result2;
    }
    const order = recognized++;
    const outOfPosition = complete ? i !== index : located.slice(0, order).some((j) => j > i) || located.slice(order + 1).some((j) => j < i);
    const mark = marks[complete ? index : outOfPosition ? ordered[order] : i];
    const result = emptyRow(row, index, void 0);
    position(result, mark, axes, divisor ?? 1);
    if (!outOfPosition && key !== markLabels[i]) {
      result.measuredLabel = mark.category.labelAlternatives?.find((label) => labelKey(label) === key) ?? null;
    }
    if (outOfPosition) {
      result.reason = "label-at-different-position";
      result.status = "label-differs";
    } else if (!result.claimedPoint) {
      result.reason = "invalid-value";
    } else if (!mark.point) {
      result.reason = mark.reason;
    } else if (divisor === null) {
      result.reason = "mixed-percent-units";
    } else {
      const error = horizontal ? Math.abs(result.claimedPoint.x - mark.point.x) : Math.abs(result.claimedPoint.y - mark.point.y);
      result.status = error <= tolerance ? "match" : "differs";
      if (result.status === "differs") result.reason = "value-outside-tolerance";
    }
    return result;
  });
  return { status: "ok", axes, rows, missing: marks.filter((m, i) => m.point && !used.has(i)) };
}

// src/reader/table.ts
var number = /^(?:[-+]?(?:\d{1,3}(?:,\d{3})+|\d+)(?:\.\d+)?%?|[-+]?\.\d+%?)$/u;
function parseTable(text) {
  const table = { title: null, header: null, rows: [], unparsed: [] };
  for (const raw of text.trim().split(/<0x0A>|\r?\n/u)) {
    const line = raw.trim();
    if (!line) continue;
    if (line.toLowerCase().startsWith("title |")) {
      table.title = line.slice(line.indexOf("|") + 1).trim();
      continue;
    }
    const cells = line.split("|").map((cell) => cell.trim());
    if (cells[0] === "" && cells.length > 2) cells.shift();
    if (cells.at(-1) === "" && cells.length > 2) cells.pop();
    if (table.header === null) {
      table.header = line;
      continue;
    }
    const [label, written] = cells;
    const digits = written?.replaceAll("\u2212", "-") ?? "";
    if (cells.length !== 2 || !label || !number.test(digits)) {
      table.unparsed.push(line);
      continue;
    }
    const value = Number(digits.replace(/%$/u, "").replaceAll(",", ""));
    table.rows.push({ label, value: digits.endsWith("%") ? value / 100 : value });
  }
  return table;
}

// src/engine/engine.ts
function abortable(task, signal) {
  return new Promise((resolve, reject) => {
    const abort = () => reject(signal.reason);
    signal.addEventListener("abort", abort, { once: true });
    if (signal.aborted) abort();
    void task.then(resolve, reject).finally(() => signal.removeEventListener("abort", abort));
  });
}
function createEngine(deps, initialBackend) {
  let ocr;
  let loaded;
  let preferred = initialBackend;
  let active;
  let closing;
  async function run(image, signal, { onEvent, beforeModel }) {
    let callbackFailed = false;
    const notify = (event) => {
      signal.throwIfAborted();
      try {
        onEvent?.(event);
      } catch (error) {
        callbackFailed = true;
        throw error;
      }
      signal.throwIfAborted();
    };
    notify({ type: "stage", stage: "ocr" });
    const raster = await abortable(deps.raster(image), signal);
    signal.throwIfAborted();
    ocr ??= deps.ocr().catch((error) => {
      ocr = void 0;
      throw error;
    });
    const words = await abortable(ocr.then((worker) => {
      signal.throwIfAborted();
      return worker.read(raster);
    }), signal);
    notify({ type: "stage", stage: "preflight" });
    const check2 = prepareCheck(raster, words);
    const preflight = check2({ rows: [] });
    if (preflight.status === "refused") {
      return { status: "refused", backend: null, check: { ...preflight, status: "refused" } };
    }
    let weights;
    for (; ; ) {
      const backend = preferred;
      if (!loaded && !weights) {
        if (beforeModel) {
          const stored = await abortable(deps.stored(), signal);
          await abortable(beforeModel(signal, stored), signal);
        }
        notify({ type: "stage", stage: "model" });
        weights = await abortable(deps.weights(notify, signal), signal);
        signal.throwIfAborted();
      }
      let reading;
      const lines = [];
      let sent = 0;
      const rows = (table2) => {
        for (; sent < table2.rows.length; sent++) {
          notify({ type: "row", index: sent, row: { ...table2.rows[sent] } });
        }
      };
      try {
        loaded ??= await deps.reader(backend, weights, signal);
        notify({ type: "backend", backend, threads: loaded.threads });
        reading = await loaded.read(raster, (line) => {
          lines.push(line);
          rows(parseTable(lines.join("\n")));
        }, signal);
      } catch (error) {
        loaded?.close();
        loaded = void 0;
        signal.throwIfAborted();
        if (backend === "wasm" || callbackFailed) throw error;
        preferred = "wasm";
        notify({ type: "fallback", reason: error instanceof Error ? error.message : String(error) });
        continue;
      }
      const table = parseTable(reading.table);
      rows(table);
      notify({ type: "stage", stage: "check" });
      return {
        status: "ok",
        backend,
        threads: loaded.threads,
        check: check2({ title: table.title ?? void 0, rows: table.rows }),
        table,
        rawTable: reading.table,
        complete: reading.complete
      };
    }
  }
  return {
    read(image, options = {}) {
      if (closing) return Promise.reject(new Error("The chart engine is closed"));
      if (active) return Promise.reject(new Error("The chart engine is already reading"));
      const controller = new AbortController();
      const { signal } = options;
      const combined = signal ? AbortSignal.any([signal, controller.signal]) : controller.signal;
      const result = Promise.resolve().then(() => run(image, combined, options)).finally(() => {
        active = void 0;
      });
      active = { controller, result };
      return result;
    },
    cancel() {
      active?.controller.abort();
    },
    close() {
      if (!closing) {
        active?.controller.abort();
        closing = (async () => {
          await active?.result.catch(() => {
          });
          loaded?.close();
          loaded = void 0;
          const worker = await ocr?.catch(() => void 0);
          ocr = void 0;
          await worker?.close();
        })();
      }
      return closing;
    }
  };
}

// src/engine/weights.ts
var int4Weights = {
  encoder: {
    file: "encoder.onnx",
    bytes: 87729820,
    sha256: "3693a12440e7130c0cd8372e1be58f71d5f9b327914fd8b5c388ed8caff06041"
  },
  decoder: {
    file: "decoder.onnx",
    bytes: 240825948,
    sha256: "064c3388a4a9cfad12f81c08d189d02aba22e1fa52bdb09fabb61fefc0aab831"
  }
};
var weightCacheName = "chart-engine-deplot-int4-v1";
var IntegrityError = class extends Error {
};
async function verifiedBytes(response, weight, signal, progress) {
  if (!response.body) throw new IntegrityError(`${weight.file}: empty body`);
  const stream = response.body.getReader();
  const stop = () => {
    void stream.cancel(signal.reason).catch(() => {
    });
  };
  signal.addEventListener("abort", stop, { once: true });
  let ended = false;
  try {
    signal.throwIfAborted();
    const output = new Uint8Array(weight.bytes);
    let received = 0;
    for (; ; ) {
      const { done, value } = await stream.read();
      signal.throwIfAborted();
      if (done) {
        ended = true;
        break;
      }
      if (received + value.length > weight.bytes) throw new IntegrityError(`${weight.file}: too many bytes`);
      output.set(value, received);
      received += value.length;
      progress?.(received);
    }
    if (received !== weight.bytes) throw new IntegrityError(`${weight.file}: incorrect byte count`);
    const digest = new Uint8Array(await crypto.subtle.digest("SHA-256", output));
    signal.throwIfAborted();
    const hex = Array.from(digest, (byte) => byte.toString(16).padStart(2, "0")).join("");
    if (hex !== weight.sha256) throw new IntegrityError(`${weight.file}: incorrect SHA-256`);
    return output;
  } finally {
    if (!ended) await stream.cancel().catch(() => {
    });
    stream.releaseLock();
    signal.removeEventListener("abort", stop);
  }
}
async function fetchParts(url, weight, partBytes, signal, fetchAsset) {
  const count = Math.ceil(weight.bytes / partBytes);
  const get = async (index2) => {
    const response = await fetchAsset(
      `${url}.${String(index2).padStart(3, "0")}`,
      { mode: "cors", credentials: "omit", cache: "no-store", signal }
    );
    if (!response.ok || !response.body) throw new Error(`${weight.file} part ${index2}: HTTP ${response.status}`);
    return response.body.getReader();
  };
  let reader = await get(0);
  let index = 0;
  return new Response(new ReadableStream({
    async pull(controller) {
      for (; ; ) {
        const { done, value } = await reader.read();
        if (!done) {
          controller.enqueue(value);
          return;
        }
        if (++index === count) {
          controller.close();
          return;
        }
        reader = await get(index);
      }
    },
    cancel: (reason) => reader.cancel(reason)
  }));
}
async function weightsStored(urls, storage = globalThis.caches) {
  try {
    const cache = await storage?.open(weightCacheName);
    if (!cache) return false;
    return (await Promise.all(urls.map((url) => cache.match(url)))).every(Boolean);
  } catch {
    return false;
  }
}
async function loadWeight(url, weight, signal, progress, storage = globalThis.caches, fetchAsset = globalThis.fetch, partBytes) {
  const cache = await storage?.open(weightCacheName).catch(() => void 0);
  const cached = await cache?.match(url).catch(() => void 0);
  signal.throwIfAborted();
  if (cached) {
    try {
      return await verifiedBytes(cached, weight, signal);
    } catch {
      signal.throwIfAborted();
      await cache?.delete(url).catch(() => {
      });
    }
  }
  const attempts = cached ? 1 : 2;
  for (let attempt = 1; attempt <= attempts; attempt++) {
    signal.throwIfAborted();
    progress(0, attempt);
    const response = partBytes ? await fetchParts(url, weight, partBytes, signal, fetchAsset) : await fetchAsset(url, { mode: "cors", credentials: "omit", cache: "no-store", signal });
    if (!response.ok) throw new Error(`${weight.file}: HTTP ${response.status}`);
    let bytes;
    try {
      bytes = await verifiedBytes(response, weight, signal, (received) => progress(received, attempt));
    } catch (error) {
      if (error instanceof IntegrityError && attempt < attempts) continue;
      throw error;
    }
    await cache?.put(url, new Response(bytes)).catch(() => {
    });
    signal.throwIfAborted();
    return bytes;
  }
  throw new Error(`${weight.file}: download failed`);
}

// src/engine/index.ts
async function decodeRaster(blob) {
  const [first, second] = new Uint8Array(await blob.slice(0, 2).arrayBuffer());
  if (first === 255 && second === 216) {
    const { decode } = await Promise.resolve().then(() => __toESM(require_jpeg_js(), 1));
    const { width, height, data } = decode(await blob.arrayBuffer(), { useTArray: true });
    return { width, height, data: new Uint8ClampedArray(data.buffer, data.byteOffset, data.byteLength) };
  }
  const image = await createImageBitmap(blob, { imageOrientation: "none", colorSpaceConversion: "none" });
  try {
    const context = new OffscreenCanvas(image.width, image.height).getContext("2d", { willReadFrequently: true });
    if (!context) throw new Error("A 2D canvas is required");
    context.drawImage(image, 0, 0);
    return context.getImageData(0, 0, image.width, image.height);
  } finally {
    image.close();
  }
}
function directory(value, relativeTo) {
  const url = new URL(value, relativeTo);
  if (!url.pathname.endsWith("/")) url.pathname += "/";
  return url;
}
function createChartEngine(options = {}) {
  const assets = directory(options.assetsBaseUrl ?? "/", document.baseURI);
  const models = directory(options.modelsBaseUrl ?? "models/int4/", assets);
  const asset = (path) => new URL(path, assets).href;
  const threads = options.threads ?? Math.min(4, navigator.hardwareConcurrency || 1);
  if (!Number.isSafeInteger(threads) || threads < 1) throw new RangeError("threads must be a positive integer");
  return createEngine({
    raster: decodeRaster,
    ocr: () => createChartOcr({
      workerPath: asset("tess/worker.min.js"),
      corePath: asset("tess/tesseract-core-lstm.wasm.js"),
      wasmPath: asset("tess/tesseract-core-lstm.wasm"),
      langPath: asset("tess/lang/"),
      workerBlobURL: false,
      cacheMethod: "none"
    }),
    stored: () => weightsStored(Object.values(int4Weights).map((weight) => new URL(weight.file, models).href)),
    async weights(notify, signal) {
      const load = (weight) => loadWeight(
        new URL(weight.file, models).href,
        weight,
        signal,
        (received, attempt) => notify({ type: "download", file: weight.file, received, total: weight.bytes, attempt }),
        void 0,
        void 0,
        options.modelPartBytes
      );
      const encoder = await load(int4Weights.encoder);
      const decoder = await load(int4Weights.decoder);
      return { encoder, decoder };
    },
    reader: (backend, weights, signal) => openReader(backend, weights, assets.href, threads, signal)
  }, options.backend === "wasm" ? "wasm" : "webgpu");
}
export {
  createChartEngine
};
