# Changelog

## [1.2.0](https://github.com/BeyteFlow/errlens/compare/errlens-v1.1.1...errlens-v1.2.0) (2026-12-30)


### Features

* add 50 more error entries (158 total) ([cff972a](https://github.com/BeyteFlow/errlens/commit/cff972a26c37b1996b11018d13a6087f1531df07))
* add color themes, verbose mode, and CLI polish (closes [#54](https://github.com/BeyteFlow/errlens/issues/54)) ([67afae1](https://github.com/BeyteFlow/errlens/commit/67afae1214c217dc439f7be61a4cd057d9d9996c))
* CLI Polish - Color Themes, Verbose Mode, and Terminal UX ([20b801f](https://github.com/BeyteFlow/errlens/commit/20b801fd375a2015b3ea137f4366db063a56386e))
* expand error database (72 -&gt; 158 entries) and whitespace-insensitive matching ([b5895fa](https://github.com/BeyteFlow/errlens/commit/b5895fa028451d27f3ad88d4d92dfb2c001815e1))
* expand error database and make matching whitespace-insensitive (closes [#49](https://github.com/BeyteFlow/errlens/issues/49)) ([5452179](https://github.com/BeyteFlow/errlens/commit/5452179206927e629d04ee994bc6d9cf60e43a4d))
* migrate project to TypeScript and add CLI integration tests ([1984b03](https://github.com/BeyteFlow/errlens/commit/1984b03a75dc53047b0108c3c3021e1c17826e89))
* migrate to TypeScript and add CLI integration tests ([24eecbc](https://github.com/BeyteFlow/errlens/commit/24eecbc0356dffbc21239ee85476cb826bae4fa6))
* parse stack traces and display file/line context (closes [#81](https://github.com/BeyteFlow/errlens/issues/81)) ([055a1bf](https://github.com/BeyteFlow/errlens/commit/055a1bf7abf436f022474b862fef003212a0bab7))
* parse stack traces and show file/line context (closes [#81](https://github.com/BeyteFlow/errlens/issues/81)) ([b7124fd](https://github.com/BeyteFlow/errlens/commit/b7124fd2bbeea65e6415f11b0a16bf623146c183))
* TypeScript error pattern support (closes [#84](https://github.com/BeyteFlow/errlens/issues/84)) ([4465ede](https://github.com/BeyteFlow/errlens/commit/4465edee745ab19647df095cd85c016616cb956f))
* TypeScript error patterns + fix regex-like substrings ([5ebb77a](https://github.com/BeyteFlow/errlens/commit/5ebb77a26c0ac7ca807916c6fd0d477d82f949d4))


### Bug Fixes

* address CodeRabbit review (async iterable wording, Unicode-aware match regex) ([3ef6e52](https://github.com/BeyteFlow/errlens/commit/3ef6e5278294171e50f003bee588e42d5240d230))
* address CodeRabbit review on stack context safety ([8b67f0d](https://github.com/BeyteFlow/errlens/commit/8b67f0da5fc42013b4c5706c51c43ab57e4f3b31))
* address CodeRabbit review on TS support ([fc2a5ba](https://github.com/BeyteFlow/errlens/commit/fc2a5bacb28f547309eef9fc92f5a146474b2904))
* apply theme colors to fallback output, fix err.stack normalization, remove broken link ([97edee9](https://github.com/BeyteFlow/errlens/commit/97edee91a8960726b4faf0e09d26d36e02eec26c))
* bump version to 1.0.7 and fix package.json errors per npm pkg fix ([037b27a](https://github.com/BeyteFlow/errlens/commit/037b27a3efff07d3d01dbf947c854415ac3f390c))
* bump version to 1.0.7 and resolve npm publish warnings ([cddeb10](https://github.com/BeyteFlow/errlens/commit/cddeb109bac51e6c132508feeeb87e4051272f77))
* CodeRabbit review - JSON schema, parseAsync, safe normalizer, README ([c20a041](https://github.com/BeyteFlow/errlens/commit/c20a04161f66f9a2c6c4cba5253b914af7d5121d))
* Copilot review - distinguish MATCH from KEY, harden resolveTheme ([e6ad0ae](https://github.com/BeyteFlow/errlens/commit/e6ad0ae53080668f67b0ba724f94eab4d8eed914))
* downgrade chalk and boxen to CJS-compatible versions ([ce78135](https://github.com/BeyteFlow/errlens/commit/ce78135d9d921492938a734b9b2b44d4e4d37903))
* downgrade chalk and boxen to CommonJS-compatible versions ([bedb902](https://github.com/BeyteFlow/errlens/commit/bedb902bb40ae8683f3e38ccf90ea70dde7487a7))
* harden release publishing and add retry path ([639f105](https://github.com/BeyteFlow/errlens/commit/639f1050c8f747fc7c26254c7067542771a62092))
* improve chalk import ([38979ed](https://github.com/BeyteFlow/errlens/commit/38979ed848cc7ca63e5445234039119c1f5059ab))
* parse stack frames without polynomial regex (CodeQL js/polynomial-redos) ([3accee7](https://github.com/BeyteFlow/errlens/commit/3accee7db9397e737d6a69c23ad5b897f4e639ea))
* preserve UTF-8 across child stderr chunks ([a93d5c2](https://github.com/BeyteFlow/errlens/commit/a93d5c284fe04b7ddc260b4bb62a8bcef8572b24))
* preserve UTF-8 stack paths across stderr chunks ([c7d2496](https://github.com/BeyteFlow/errlens/commit/c7d2496437af389c2d13a26af16892fc9172d92a))
* show the error location when preloaded ([47e86c6](https://github.com/BeyteFlow/errlens/commit/47e86c666081c9f90c4dd1851934c6d2cc40299f))
* show the error location when preloaded ([7a1f6b5](https://github.com/BeyteFlow/errlens/commit/7a1f6b59eee22a103a9988665042291913a86907))
* validate retry releases and preserve npm dist tags ([c0100d6](https://github.com/BeyteFlow/errlens/commit/c0100d60061e1191bdfd5f48f1cfc7c7405cdfc2))
