// (c) Siemens AG 2026
//
// SPDX-License-Identifier: MIT

import React, { useEffect, useRef } from 'react'

import { type FallbackProps } from 'react-error-boundary'

import { styled } from '@mui/material'
import {
    IxButton,
    IxMessageBar,
    IxModal,
    IxModalContent,
    IxModalFooter,
    IxModalHeader,
} from '@siemens/ix-react'
import { iconError } from '@siemens/ix-icons/icons'

import { errorMessage, reloadPage } from '../../utils/errors'


export interface ErrorNoticeProps {
    /** short description of what failed. */
    title: React.ReactNode
    /** the thrown value, if any; its message is shown below the title. */
    error?: unknown
    /** if set, shows a "Retry" button calling this handler. */
    onRetry?: () => void
    /** if true, shows a "Reload page" button. */
    reload?: boolean
    /** CSS class name(s). */
    className?: string
    /** optional margin around the notice, in theme spacing units. */
    margin?: number
}

// Lays out the message text and its actions inside the message bar, following
// the iX message bar with actions example.
const Notice = styled('div', {
    shouldForwardProp: (prop) => prop !== 'margin',
})<{ margin?: number }>(({ theme, margin }) => ({
    ...(margin !== undefined && { margin: theme.spacing(margin) }),
    '& > ix-message-bar': {
        display: 'block',
    },
    '& .notice': {
        display: 'flex',
        flexWrap: 'wrap',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: theme.spacing(1),
    },
    '& .text': {
        flex: '1 1 20em',
        overflowWrap: 'anywhere',
    },
    '& .title': {
        fontWeight: theme.typography.fontWeightBold,
    },
    '& .actions': {
        display: 'flex',
        flexShrink: 0,
        gap: theme.spacing(1),
    },
}))

/**
 * `ErrorNotice` renders an inline Siemens iX error message bar, for instance
 * as the fallback of an error boundary. It optionally offers to retry
 * (rendering) and/or to reload the whole page.
 */
export const ErrorNotice = ({ title, error, onRetry, reload, className, margin }: ErrorNoticeProps) => (
    <Notice className={className} margin={margin}>
        <IxMessageBar type="error" persistent>
            <div className="notice">
                <div className="text">
                    <div className="title">{title}</div>
                    {error !== undefined && <div>{errorMessage(error)}</div>}
                </div>
                {(onRetry || reload) && <div className="actions">
                    {onRetry && <IxButton variant={reload ? 'secondary' : 'primary'} onClick={onRetry}>
                        Retry
                    </IxButton>}
                    {reload && <IxButton onClick={reloadPage}>Reload page</IxButton>}
                </div>}
            </div>
        </IxMessageBar>
    </Notice>
)

const AppFallback = styled('div')(({ theme }) => ({
    padding: theme.spacing(2),
}))

/**
 * `AppErrorFallback` is the last-resort error boundary fallback for the whole
 * application, offering only to reload the page.
 */
export const AppErrorFallback = ({ error }: FallbackProps) => (
    <AppFallback>
        <ErrorNotice title="The user interface ran into a problem" error={error} reload />
    </AppFallback>
)

/**
 * `LoadErrorFallback` is an error boundary fallback for lazily loaded
 * content: it shows an inline error notice and additionally pops up a Siemens
 * iX error message modal offering to retry or to reload the page. A retry
 * might succeed after a temporary loss of connection, but after a service
 * update only reloading the page fetches the now current web UI resources.
 */
export const LoadErrorFallback = ({ error, resetErrorBoundary }: FallbackProps) => {
    const modalRef = useRef<HTMLIxModalElement>(null)

    useEffect(() => {
        void modalRef.current?.showModal()
    }, [])

    return <>
        <ErrorNotice
            margin={2}
            title="This content couldn't be loaded"
            error={error}
            onRetry={resetErrorBoundary}
            reload
        />
        {/* modeled after the iX error message modal, but with two actions
            besides closing it. */}
        <IxModal ref={modalRef}>
            <IxModalHeader icon={iconError} iconColor="--si-sys-color-border-danger">
                Content couldn't be loaded
            </IxModalHeader>
            <IxModalContent>
                Either the connection to the service has been interrupted or the
                service has been updated in the meantime. Reloading the page
                fetches the most recent version of the user interface.
            </IxModalContent>
            <IxModalFooter>
                <IxButton variant="secondary" onClick={() => resetErrorBoundary()}>
                    Retry
                </IxButton>
                <IxButton auto-focus onClick={reloadPage}>
                    Reload page
                </IxButton>
            </IxModalFooter>
        </IxModal>
    </>
}
