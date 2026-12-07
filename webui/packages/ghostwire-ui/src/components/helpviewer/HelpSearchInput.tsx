// (c) Siemens AG 2026
//
// SPDX-License-Identifier: MIT

import React, { useMemo } from 'react'

import { IxIcon, IxIconButton, IxInput } from '@siemens/ix-react'
import { iconClear, iconSearch } from '@siemens/ix-icons/icons'

import { noSpellcheckRef } from '../../utils'

export interface HelpSearchInputProps {
    /** search query. */
    value: string
    /** called with the changed search query. */
    onChange: (query: string) => void
    /** optional callback when the Enter key is pressed. */
    onEnter?: () => void
    /**
     * optional React reference that gets set to the iX input element. As the
     * iX input doesn't delegate its focus to its native input element, focus
     * it using its `focusInput()` method instead of `focus()`.
     */
    inputRef?: React.Ref<HTMLIxInputElement>
}

/**
 * `HelpSearchInput` renders a Siemens iX input for searching the help, with a
 * button for clearing the search query. The placeholder also serves as the
 * accessible name of the input, as the iX input doesn't pass on an
 * `aria-label` to its native input element.
 */
export const HelpSearchInput = ({ value, onChange, onEnter, inputRef }: HelpSearchInputProps) => {
    const ref = useMemo(() => noSpellcheckRef(inputRef), [inputRef])
    return <IxInput
        ref={ref}
        placeholder="search help"
        value={value}
        style={{ width: '100%' }}
        onValueChange={(event) => onChange(event.detail)}
        onKeyDown={(event) => {
            if (event.key === 'Enter' && onEnter) {
                onEnter()
            } else if (event.key === 'Escape' && value) {
                event.stopPropagation()
                onChange('')
            }
        }}
    >
        <IxIcon slot="start" name={iconSearch} size="16" aria-hidden="true" />
        <IxIconButton
            slot="end"
            variant="subtle-tertiary"
            size="16"
            icon={iconClear}
            aria-label="clear search"
            style={{ visibility: value ? 'visible' : 'hidden' }}
            onClick={() => onChange('')}
        />
    </IxInput>
}

export default HelpSearchInput
