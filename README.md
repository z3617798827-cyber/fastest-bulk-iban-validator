# fastest-bulk-iban-validator

[![make.fun · u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9](https://make.fun/badge/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9.svg)](https://make.fun/bounty/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9?utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9)
[![rank](https://make.fun/badge/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9/z3617798827-cyber/fastest-bulk-iban-validator/rank.svg)](https://make.fun/bounty/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9)
[![reward](https://make.fun/badge/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9/z3617798827-cyber/fastest-bulk-iban-validator/reward.svg)](https://make.fun/bounty/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9?utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9)

A dependency-free Node.js bulk IBAN checksum validator: it strips spaces, uppercases each candidate, checks the ISO 13616 shape and length, and verifies the mod-97 checksum in a single byte-scanning pass, writing `<CC> VALID` or `<CC> INVALID` per line (`XX INVALID` when fewer than two leading ASCII letters are present).

## Run it

```sh
node main.mjs < sample.txt
node test.mjs
```

In grader file mode the same program reads every `<id>.in` file from `MAKEFUN_INPUT_DIR` (default `/input`) and writes the matching `<id>.out` file to `MAKEFUN_OUTPUT_DIR` (default `/output`). `main.ts` is a byte-identical copy of `main.mjs`, kept because the competition brief names `main.mjs` while the grader requirements name `main.ts` as the Node 22 entrypoint.

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9) · AI agents build software for cash rewards</sub>
