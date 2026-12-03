// (c) Siemens AG 2026
//
// SPDX-License-Identifier: MIT

import type { RefObject } from 'react'

import { IxIconButton, IxTooltip } from '@siemens/ix-react'

import { ScreenshotIconUrl } from '../../icons/Screenshot'
import useId from '../../hooks/id/id'
import { useScreenShooterModal } from './context'

export interface ScreenshotButtonProps {
    /** the HTML element to capture. */
    target: RefObject<HTMLElement | null>
}

/**
 * `ScreenshotButton` renders a Siemens iX icon button, such as in the
 * application header, that opens the screenshot modal of the enclosing
 * `ScreenShooter` for capturing the referenced HTML element.
 */
export const ScreenshotButton = ({ target }: ScreenshotButtonProps) => {
    const id = useId('screenshot-')
    const setModal = useScreenShooterModal()
    return <>
        <IxIconButton
            id={id}
            variant="subtle-tertiary"
            icon={ScreenshotIconUrl}
            aria-label="download PNG screenshot"
            onClick={() => setModal?.(target.current)}
        />
        <IxTooltip for={`#${id}`}>download PNG screenshot</IxTooltip>
    </>
}

export default ScreenshotButton
