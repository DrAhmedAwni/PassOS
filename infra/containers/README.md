# Container build definitions

API, workers, and web images use Node 24.18.0 build stages. Web runtime uses an unprivileged Nginx
image. The scanner image validates JavaScript/TypeScript build inputs only; signed Android artifacts
require the approved Java/Android build image, keystore process, and device matrix in the scanner
implementation phase.

Base images move from version tags to reviewed immutable digests before release.
