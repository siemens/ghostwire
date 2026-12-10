// (c) Siemens AG 2023, 2026
//
// SPDX-License-Identifier: MIT

import type { JSX } from 'react'

import { Tooltip } from '../components/tooltip'

/**
 * Wrap a component (JSX element) into a tooltip depending on whether the
 * `enableTooltip` parameter is true or not. The component stays the same
 * either way, so that toggling the tooltip doesn't recreate the component.
 *
 * @param node node to show a tooltip for if `enableTooltip` is `true`; it
 * must pass on its properties to its DOM element.
 * @param tooltip text of tooltip.
 * @param enableTooltip if true, node will be wrapped in tooltip.
 */
export const TooltipWrapper = (node: JSX.Element, tooltip: JSX.Element, enableTooltip: boolean): JSX.Element => {
    return <Tooltip title={enableTooltip ? tooltip : undefined}>{node}</Tooltip>
}
