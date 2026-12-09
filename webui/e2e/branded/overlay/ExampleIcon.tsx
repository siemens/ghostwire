// (c) Siemens AG 2026
//
// SPDX-License-Identifier: MIT

import { SvgIcon, type SvgIconProps } from 'ghostwire-ui'

/** the brand icon of the example overlay. */
export const ExampleIcon = (props: SvgIconProps) =>
    <SvgIcon {...props}><path data-testid="example-brand-icon" d="M12 2 2 22h20z" /></SvgIcon>
