// (c) Siemens AG 2026
//
// SPDX-License-Identifier: MIT

import { showToast } from '@siemens/ix-react'

/** kinds of notifications, determining their icons and status colors. */
export type NotificationType = 'information' | 'success' | 'warning' | 'error'

export interface NotifyOptions {
    /** kind of notification; defaults to `information`. */
    type?: NotificationType
    /**
     * if true, don't show the message again as long as it is still shown,
     * such as for errors that might occur repeatedly in quick succession.
     */
    preventDuplicate?: boolean
    /**
     * time in milliseconds after which the notification closes itself;
     * defaults to the Siemens iX toast default of 5s.
     */
    autoCloseDelay?: number
}

// At most this many notifications are shown at the same time; showing yet
// another notification closes the oldest shown notification.
const maxShown = 3

interface ShownNotification {
    message: string
    toast: ReturnType<typeof showToast>
}

const shown: ShownNotification[] = []

const forget = (notification: ShownNotification) => {
    const idx = shown.indexOf(notification)
    if (idx >= 0) {
        shown.splice(idx, 1)
    }
}

/**
 * Notifies the user with the specified message, showing it as a Siemens iX
 * toast. Unlike rendered components, notifications can be posted from
 * anywhere, such as from event handlers, as the iX toasts don't need any
 * provider component.
 *
 * @param message message to show.
 * @param options optional kind of notification, et cetera.
 */
export const notify = (message: string, { type = 'information', preventDuplicate, autoCloseDelay }: NotifyOptions = {}) => {
    if (preventDuplicate && shown.some(notification => notification.message === message)) {
        return
    }
    const notification: ShownNotification = {
        message,
        toast: showToast({ message, type, autoCloseDelay }),
    }
    shown.push(notification)
    void notification.toast.then(toast => toast.onClose.once(() => forget(notification)))
    while (shown.length > maxShown) {
        const oldest = shown.shift()!
        void oldest.toast.then(toast => toast.close())
    }
}
