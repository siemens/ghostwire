// (c) Siemens AG 2026
//
// SPDX-License-Identifier: MIT

/** capture link sizes. */
export type CaptureSize = 'small' | 'medium'

// As the shark fin icon takes on the font size, the size of a capture link
// follows from its font size, its padding, and its border.
export const captureSizes = {
    small: { fontSize: '0.8125rem', padding: '3px' },
    medium: { fontSize: '0.875rem', padding: '5px' },
}
export const captureBorderWidth = '1px'

/**
 * Returns the outer width and height of capture links of the specified size,
 * so that other controls can take the place of capture links without changing
 * the layout.
 *
 * @param size capture link size.
 */
export const captureLinkExtent = (size: CaptureSize) =>
    `calc(${captureSizes[size].fontSize} + 2 * ${captureSizes[size].padding} + 2 * ${captureBorderWidth})`
