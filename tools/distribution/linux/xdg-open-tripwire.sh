#!/bin/sh
# Test-only stand-in for /usr/bin/xdg-open (Story v2.2/004, SC-006): records that it was run, and with what. It opens nothing.
printf '%s\n' "$#" "$1" >> /tmp/xdg-open-ran
