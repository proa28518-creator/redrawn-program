#!/bin/sh
# Remotion browser launcher for this VM: the Hatch Chromium refuses to start
# without its WebGL domain policy switches. The policy file is the system's
# own all-origins contract; its SHA-256 must match the file exactly.
exec /opt/meta-chromium/chrome \
  --disable-features=LocalNetworkAccessChecks \
  --hatch-webgl-allowed-domains-file=/var/lib/hatch-browser/rootfs-base/usr/share/hatch/chromium/webgl-allowed-domains.txt \
  --hatch-webgl-allowed-domains-sha256=8097045f0459c96c4cdc76e3a1af4e0f43f640b4b59c43d6db35e3641c0264c6 \
  "$@"
