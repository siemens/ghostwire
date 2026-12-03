// (c) Siemens AG 2023, 2026
//
// SPDX-License-Identifier: MIT

import React, { useEffect, useRef, useState } from 'react'

import { useAtom } from 'jotai'
import { styled, useTheme } from '@mui/material'
import {
    IxButton,
    IxIcon,
    IxModal,
    IxModalContent,
    IxModalFooter,
    IxModalHeader,
    IxSelect,
    IxSelectItem,
} from '@siemens/ix-react'
import { snapshotDensityAtom } from '../../views/settings'
import { ScreenshotIconUrl } from '../../icons/Screenshot'
import { DensityIconUrl } from '../../icons/Density'
import { domToPng } from 'modern-screenshot'
import { useSnackbar } from 'notistack'
import { ScreenShooterModalContext } from './context'


// Places the density icon in front of the density select's input box.
const DensityField = styled('div')(({ theme }) => ({
    display: 'flex',
    alignItems: 'flex-end',
    gap: theme.spacing(1),
    '& > ix-icon': {
        flexShrink: 0,
        marginBottom: 4, // vertically centers the icon on the 32px input box.
    },
}))

const densities = [
    { value: 1, label: 'single density' },
    { value: 2, label: 'double density' },
    { value: 4, label: '4× density' },
]


// Generates an at least slightly useful unique filename, given a base filename.
const generateFilename = (basename: string) => {
    const now = new Date()
    const d = now.getFullYear()
        + (now.getMonth() + 1).toString().padStart(2, '0')
        + now.getDate().toString().padStart(2, '0')
    const tod = now.getHours().toString().padStart(2, '0')
        + now.getMinutes().toString().padStart(2, '0')
        + now.getSeconds().toString().padStart(2, '0')
    return `${basename}-${d}-${tod}.png`
}

// Returns the names of the standard CSS properties, without any custom
// properties. Each element inherits the many custom properties of the iX theme,
// so copying them onto every cloned element bloats the capture several times
// over, slowing it down; as the computed values of the standard properties
// already have the custom properties resolved, they aren't needed.
const standardStyleProperties = () =>
    [...getComputedStyle(document.documentElement)].filter(name => !name.startsWith('--'))

const nextFrame = () => new Promise<void>(resolve => requestAnimationFrame(() => resolve()))

// Resolves after the browser has painted the spinner of the specified iX
// button, so that the spinner already spins when work blocking the main thread
// for a while starts. As the button renders its spinner element only in one
// frame and the spinner renders itself only in a later frame, this waits for
// the spinner to have rendered, yet only for a few frames at most.
const spinnerPainted = async (button: HTMLElement | null) => {
    for (let frame = 0; frame < 10; frame++) {
        await nextFrame()
        if (button?.shadowRoot?.querySelector('ix-spinner')?.shadowRoot?.firstElementChild) {
            break
        }
    }
    await new Promise(resolve => setTimeout(resolve))
}

export interface ScreenShooterProps {
    /** children to render. */
    children: React.ReactNode
    /** file basename to use. Defaults to "snapshot". */
    basename?: string
}

/**
 *  `ScreenShooter` provides a screen shot modal dialog. The dialog is triggered
 *  by using the setter returned by `useScreenShooterModal()` to set an HTML
 *  element. This HTML element is then captured and a PNG image downloaded.
 *
 * Users can select the image "density", that is, capture at either 1:1, double
 * density, et cetera. For "double density" the screenshot image size will be
 * twice the width and height of the original HTML element.
 *
 * As capturing large HTML elements can take its time, the modal stays open
 * with a spinning Download button until the image has been downloaded. Closing
 * the modal in the meantime discards the image.
 *
 * When an outer notistack SnackbarProvider is expected to be present, then
 * suckzess as well as errors will be reported accordingly to it.
 */
export const ScreenShooter = ({ basename = 'screenshot', children }: ScreenShooterProps) => {
    const theme = useTheme()

    const modalRef = useRef<HTMLIxModalElement>(null)
    const downloadRef = useRef<HTMLIxButtonElement>(null)
    const [htmlElement, setHtmlElement] = useState<HTMLElement|null>(null)
    const [density, setDensity] = useAtom(snapshotDensityAtom)
    const [capturing, setCapturing] = useState(false)
    // identifies the current capture, so that closing the modal discards the
    // result of an ongoing capture, as captures cannot be aborted.
    const captureRef = useRef(0)
    const safeDensity = densities.find(({ value }) => Math.max(Math.floor(density), 1) <= value)?.value ?? 4

    const { enqueueSnackbar } = useSnackbar() || {}

    // Setting an HTML element to capture shows the modal; closing or dismissing
    // the modal then resets the element to capture.
    useEffect(() => {
        if (htmlElement) {
            void modalRef.current?.showModal()
        }
    }, [htmlElement])

    // As iX select values are strings, convert from and to density numbers.
    const handleChange = (selected: string | string[]) => {
        const newDensity = Number(selected)
        if (typeof selected === 'string' && densities.some(({ value }) => value === newDensity)) {
            setDensity(newDensity)
        }
    }

    const handleDownload = async () => {
        if (!htmlElement || capturing) {
            return
        }
        const capture = ++captureRef.current
        const isCurrent = () => capture === captureRef.current
        setCapturing(true)
        try {
            await spinnerPainted(downloadRef.current)
            // Capture the full scroll size, so that content overflowing the
            // element, such as long wires in the wiring view, doesn't get cut
            // off.
            const dataurl = isCurrent() && await domToPng(
                htmlElement,
                {
                    backgroundColor: theme.palette.background.default,
                    scale: safeDensity,
                    width: htmlElement.scrollWidth,
                    height: htmlElement.scrollHeight,
                    includeStyleProperties: standardStyleProperties(),
                }
            )
            if (!dataurl || !isCurrent()) {
                return
            }
            const link = document.createElement('a')
            link.download = generateFilename(basename)
            link.href = dataurl
            link.click()
            enqueueSnackbar?.(
                'successfully captured image', {
                variant: 'success',
                autoHideDuration: 2000,
            })
        } catch (err) {
            if (!isCurrent()) {
                return
            }
            if (enqueueSnackbar) {
                enqueueSnackbar(String(err), { variant: 'error' })
            } else {
                console.error(String(err))
            }
        } finally {
            if (isCurrent()) {
                void modalRef.current?.closeModal('download')
            }
        }
    }

    const handleClosed = () => {
        captureRef.current++
        setCapturing(false)
        setHtmlElement(null)
    }

    return (
        <ScreenShooterModalContext.Provider value={setHtmlElement}>
            {children}
            <IxModal
                ref={modalRef}
                onDialogClose={handleClosed}
                onDialogDismiss={handleClosed}
            >
                <IxModalHeader icon={ScreenshotIconUrl}>
                    Download PNG screenshot
                </IxModalHeader>
                <IxModalContent>
                    <DensityField>
                        <IxIcon name={DensityIconUrl} size="24" aria-hidden="true" />
                        {/* Not using the top layer, as the select then keeps its
                            dropdown host in its layout, growing while open;
                            the modal doesn't clip the dropdown anyway. */}
                        <IxSelect
                            label="Image density"
                            value={safeDensity.toString()}
                            disabled={capturing}
                            hideListHeader
                            onValueChange={(event) => handleChange(event.detail)}
                        >
                            {densities.map(({ value, label }) =>
                                <IxSelectItem key={value} value={value.toString()} label={label} />)}
                        </IxSelect>
                    </DensityField>
                </IxModalContent>
                <IxModalFooter>
                    <IxButton variant="secondary" onClick={() => void modalRef.current?.dismissModal()}>
                        Cancel
                    </IxButton>
                    <IxButton
                        ref={downloadRef}
                        auto-focus
                        loading={capturing}
                        onClick={() => void handleDownload()}
                    >
                        Download
                    </IxButton>
                </IxModalFooter>
            </IxModal>
        </ScreenShooterModalContext.Provider>
    )

}

export default ScreenShooter
