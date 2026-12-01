# Repository contribution rules

- **Perplexity:** research, investigate references, and create new modules/features. Push those module changes directly to `main`.
- **ChatGPT:** run tests, investigate and fix defects, and integrate modules. Submit changes as a Pull Request; merge only after required checks pass.
- Every individual repository file must remain **10 KB or less (10,240 bytes)**. Split files by responsibility instead of exceeding this limit.
- The app must make **no external-site/network requests** at runtime. Keep dependencies local; CI may download tools to run tests.
- Preserve backward compatibility with existing saved games. When changing the save format, migrate old saves safely and never discard fields that can be retained.
- Validate changes with the automated checks, including the mobile Playwright smoke test, before merging.
