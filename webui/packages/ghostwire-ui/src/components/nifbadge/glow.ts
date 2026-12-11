// (c) Siemens AG 2026
//
// SPDX-License-Identifier: MIT

/**
 * Returns the box shadow letting a network interface badge glow in the
 * specified color, like glowing wires do.
 *
 * @param color glow color.
 */
export const nifGlow = (color: string) => `0 0 3px 1px ${color}`
