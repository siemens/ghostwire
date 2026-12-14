// (c) Siemens AG 2024, 2026
//
// SPDX-License-Identifier: MIT

import styled from '@emotion/styled'
import { IxIconToggleButton } from '@siemens/ix-react'

import { CaptureCheckIconUrl } from '../../icons/CaptureCheck'
import { CaptureCheckBlankIconUrl } from '../../icons/CaptureCheckBlank'
import { type NetworkInterface, isOperational } from '../../models/gw'
import { captureLinkExtent } from '../targetcapture'


// The checkbox takes the place of a capture link when selecting multiple
// network interfaces for capture, so it must be exactly as large as a capture
// link in order to not change the layout. Styles from outside the shadow DOM
// take precedence over the iX icon button's own host sizes.
const CheckButton = styled(IxIconToggleButton)(() => {
    const extent = captureLinkExtent('medium')
    return {
        width: extent,
        height: extent,
        minWidth: extent,
        minHeight: extent,
    }
})


export interface NifCheckboxProps {
    className?: string
    nif: NetworkInterface
    checked?: boolean
    /**
     * called with the new checked state when the user checks or unchecks the
     * checkbox. As the Siemens iX toggle button emits its new pressed state
     * instead of a React change event, this callback gets passed the checked
     * state only.
     */
    onChange: (checked: boolean) => void
}

/**
 * `NifCheckbox` renders a checkbox for selecting individual network interfaces
 * for capture, displaying a shark fin instead of a check mark when selected.
 * If the specified network interface isn't operational, then the checkbox
 * cannot be selected.
 *
 * As the Siemens iX checkbox always shows a check mark, this "checkbox" is a
 * Siemens iX icon toggle button instead, showing a blank box or a box with
 * a shark fin. For assistive technologies it thus is a toggle button that is
 * either pressed or not pressed, with an accessible name telling the network
 * interface.
 */
export const NifCheckbox = ({ className, nif, checked, onChange }: NifCheckboxProps) => {
    return <CheckButton
        className={className}
        variant="subtle-tertiary"
        oval
        size="16"
        icon={checked ? CaptureCheckIconUrl : CaptureCheckBlankIconUrl}
        aria-label={`capture from ${nif.name}`}
        disabled={!isOperational(nif)}
        pressed={!!checked}
        onPressedChange={(event) => onChange(event.detail)}
    />
}
