// (c) Siemens AG 2024, 2026
//
// SPDX-License-Identifier: MIT

import React, { useEffect, useRef, useState } from 'react'

import {
    IxButton,
    IxModal,
    IxModalContent,
    IxModalFooter,
    IxModalHeader,
} from '@siemens/ix-react'
import { iconCopy, iconSingleCheck } from '@siemens/ix-icons/icons'

import { type NetworkInterface } from '../../models/gw'
import { nifIcon } from '../nificon/nificons'
import { NifInfoModalContext } from './context'
import { NifInfo } from './NifInfo'
import { nifInfoText } from './nifinfotext'

// How long the copy button confirms a successful copy.
const copiedDuration = 2000


export interface NifInfoModalProviderProps {
    children: React.ReactNode
}

/**
 * `NifInfoModalProvider` provides a Siemens iX modal showing (driver)
 * information about a network interface. Descendants open the modal using the
 * setter returned by `useNifInfoModal()` to set the network interface to show.
 * The modal additionally offers to copy the information to the clipboard, where
 * available.
 */
export const NifInfoModalProvider = ({ children }: NifInfoModalProviderProps) => {
    const modalRef = useRef<HTMLIxModalElement>(null)
    const [nif, setNif] = useState<NetworkInterface>()
    const [copied, setCopied] = useState(false)

    // Setting a network interface shows the modal; closing or dismissing the
    // modal then resets the network interface.
    useEffect(() => {
        if (nif) {
            void modalRef.current?.showModal()
        }
    }, [nif])

    useEffect(() => {
        if (!copied) {
            return
        }
        const timer = setTimeout(() => setCopied(false), copiedDuration)
        return () => clearTimeout(timer)
    }, [copied])

    const handleCopy = () => {
        if (nif) {
            navigator.clipboard.writeText(nifInfoText(nif))
                .then(() => setCopied(true))
                .catch(() => setCopied(false))
        }
    }

    const handleClosed = () => {
        setNif(undefined)
        setCopied(false)
    }

    return (
        <NifInfoModalContext.Provider value={setNif}>
            {children}
            <IxModal
                ref={modalRef}
                size="840"
                closeOnBackdropClick
                onDialogClose={handleClosed}
                onDialogDismiss={handleClosed}
            >
                {nif && <>
                    <IxModalHeader icon={nifIcon(nif, true).url}>
                        Network Interface Information
                    </IxModalHeader>
                    <IxModalContent>
                        <NifInfo nif={nif} />
                    </IxModalContent>
                    <IxModalFooter>
                        {/* the clipboard API is only available in secure contexts. */}
                        {navigator.clipboard && <IxButton
                            variant="secondary"
                            icon={copied ? iconSingleCheck : iconCopy}
                            onClick={handleCopy}
                        >
                            {copied ? 'Copied' : 'Copy'}
                        </IxButton>}
                        <IxButton auto-focus onClick={() => void modalRef.current?.closeModal('close')}>
                            Close
                        </IxButton>
                    </IxModalFooter>
                </>}
            </IxModal>
        </NifInfoModalContext.Provider>
    )
}

export default NifInfoModalProvider
